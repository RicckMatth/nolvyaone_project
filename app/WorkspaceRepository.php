<?php
declare(strict_types=1);

final class WorkspaceRepository
{
    public static function firstWorkspaceIdForUser(int $userId): int
    {
        $stmt = Database::connection()->prepare(
            'SELECT w.id
             FROM workspaces w
             INNER JOIN workspace_members wm ON wm.workspace_id = w.id
             WHERE wm.user_id = :user_id AND w.deleted_at IS NULL
             ORDER BY w.id ASC LIMIT 1'
        );
        $stmt->execute([':user_id' => $userId]);
        $id = $stmt->fetchColumn();
        if (!$id) {
            throw new RuntimeException('Usuário sem workspace disponível.');
        }
        return (int)$id;
    }

    public static function currentWorkspace(int $userId): array
    {
        $workspaceId = (int)($_SESSION['workspace_id'] ?? 0);
        if ($workspaceId <= 0) {
            $workspaceId = self::firstWorkspaceIdForUser($userId);
            $_SESSION['workspace_id'] = $workspaceId;
        }

        $stmt = Database::connection()->prepare(
            'SELECT w.id, w.public_id, w.name, w.locale, w.timezone, wm.role
             FROM workspaces w
             INNER JOIN workspace_members wm ON wm.workspace_id = w.id
             WHERE w.id = :workspace_id AND wm.user_id = :user_id AND w.deleted_at IS NULL
             LIMIT 1'
        );
        $stmt->execute([':workspace_id' => $workspaceId, ':user_id' => $userId]);
        $workspace = $stmt->fetch();
        if (!$workspace) {
            unset($_SESSION['workspace_id']);
            throw new WorkspaceAccessDeniedException('Workspace não autorizado.');
        }
        return $workspace;
    }

    public static function state(int $workspaceId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT version, payload, updated_at FROM workspace_states WHERE workspace_id = :workspace_id LIMIT 1'
        );
        $stmt->execute([':workspace_id' => $workspaceId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Estado do workspace não encontrado.');
        }
        $payload = $row['payload'] !== null && $row['payload'] !== '' ? json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR) : null;
        return [
            'version' => (int)$row['version'],
            'state' => $payload,
            'updated_at' => $row['updated_at'],
        ];
    }

    public static function onboarding(int $workspaceId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT onboarding_complete, onboarding_data FROM workspace_preferences WHERE workspace_id = :workspace_id LIMIT 1'
        );
        $stmt->execute([':workspace_id' => $workspaceId]);
        $row = $stmt->fetch();
        if (!$row) {
            return ['complete' => false];
        }
        $data = $row['onboarding_data'] ? json_decode($row['onboarding_data'], true) : [];
        return array_merge(is_array($data) ? $data : [], ['complete' => (bool)$row['onboarding_complete']]);
    }

    public static function saveOnboarding(int $workspaceId, bool $complete, array $data): void
    {
        $stmt = Database::connection()->prepare(
            'UPDATE workspace_preferences
             SET onboarding_complete = :complete, onboarding_data = :data, updated_at = CURRENT_TIMESTAMP
             WHERE workspace_id = :workspace_id'
        );
        $stmt->execute([
            ':complete' => $complete ? 1 : 0,
            ':data' => json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            ':workspace_id' => $workspaceId,
        ]);
    }

    public static function saveState(int $workspaceId, int $userId, array $state, int $expectedVersion): int
    {
        WorkspaceValidator::validate($state);
        $json = json_encode($state, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $maxBytes = (int)(Env::get('MAX_WORKSPACE_BYTES', '8388608') ?: 8388608);
        if (strlen($json) > $maxBytes) {
            throw new LengthException('Workspace excede o tamanho máximo configurado.');
        }

        return Database::transaction(function (PDO $pdo) use ($workspaceId, $userId, $json, $expectedVersion, $state): int {
            $newVersion = $expectedVersion + 1;

            $update = $pdo->prepare(
                'UPDATE workspace_states
                 SET version = :new_version, payload = :payload, updated_by = :updated_by, updated_at = CURRENT_TIMESTAMP
                 WHERE workspace_id = :workspace_id AND version = :expected_version'
            );
            $update->execute([
                ':new_version' => $newVersion,
                ':payload' => $json,
                ':updated_by' => $userId,
                ':workspace_id' => $workspaceId,
                ':expected_version' => $expectedVersion,
            ]);

            if ($update->rowCount() === 0) {
                $stmt = $pdo->prepare('SELECT version FROM workspace_states WHERE workspace_id = :workspace_id');
                $stmt->execute([':workspace_id' => $workspaceId]);
                $current = $stmt->fetchColumn();
                if ($current === false) {
                    throw new RuntimeException('WORKSPACE_STATE_NOT_FOUND');
                }
                throw new WorkspaceVersionConflictException((int)$current);
            }

            DomainProjectionRepository::sync($pdo, $workspaceId, $state, $newVersion);

            if ($newVersion === 1 || $newVersion % 25 === 0) {
                $snap = $pdo->prepare(
                    'INSERT INTO workspace_server_snapshots (workspace_id, state_version, payload, created_at)
                     VALUES (:workspace_id, :state_version, :payload, CURRENT_TIMESTAMP)'
                );
                $snap->execute([
                    ':workspace_id' => $workspaceId,
                    ':state_version' => $newVersion,
                    ':payload' => $json,
                ]);
            }

            return $newVersion;
        });
    }
    public static function tutorialPreferences(int $workspaceId, int $userId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT page_key, dismissed, completed_at, updated_at
             FROM user_tutorial_preferences
             WHERE workspace_id = :workspace_id AND user_id = :user_id'
        );
        $stmt->execute([':workspace_id' => $workspaceId, ':user_id' => $userId]);
        $out = [];
        foreach ($stmt->fetchAll() as $row) {
            $out[(string)$row['page_key']] = [
                'dismissed' => (bool)$row['dismissed'],
                'completedAt' => $row['completed_at'],
                'updatedAt' => $row['updated_at'],
            ];
        }
        return $out;
    }

    public static function saveTutorialPreference(int $workspaceId, int $userId, string $pageKey, bool $dismissed, bool $completed = false): void
    {
        if (!preg_match('/^[a-z0-9._-]{1,80}$/', $pageKey)) {
            throw new InvalidArgumentException('Página de tutorial inválida.');
        }
        $stmt = Database::connection()->prepare(
            'INSERT INTO user_tutorial_preferences
                (user_id, workspace_id, page_key, dismissed, completed_at, updated_at)
             VALUES
                (:user_id, :workspace_id, :page_key, :dismissed, :completed_at, CURRENT_TIMESTAMP)
             ON DUPLICATE KEY UPDATE
                dismissed = VALUES(dismissed),
                completed_at = CASE WHEN VALUES(completed_at) IS NOT NULL THEN VALUES(completed_at) ELSE completed_at END,
                updated_at = CURRENT_TIMESTAMP'
        );
        $stmt->execute([
            ':user_id' => $userId,
            ':workspace_id' => $workspaceId,
            ':page_key' => $pageKey,
            ':dismissed' => $dismissed ? 1 : 0,
            ':completed_at' => $completed ? gmdate('Y-m-d H:i:s') : null,
        ]);
    }

}

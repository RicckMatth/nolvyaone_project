<?php
declare(strict_types=1);

final class WorkspaceSnapshotService
{
    public static function recent(int $workspaceId, int $limit = 20): array
    {
        $limit = max(1, min(50, $limit));
        $query = Database::connection()->prepare(
            'SELECT id, state_version, created_at FROM workspace_server_snapshots
             WHERE workspace_id = :workspace_id ORDER BY id DESC LIMIT ' . $limit
        );
        $query->execute([':workspace_id' => $workspaceId]);
        return $query->fetchAll();
    }

    public static function restore(int $workspaceId, int $userId, int $snapshotId, int $expectedVersion): int
    {
        if ($snapshotId <= 0 || $expectedVersion < 0 || $expectedVersion >= 4294967295) {
            throw new InvalidArgumentException('Identificador ou versao invalida.');
        }
        return Database::transaction(static function (PDO $pdo) use ($workspaceId, $userId, $snapshotId, $expectedVersion): int {
            $query = $pdo->prepare('SELECT version, payload FROM workspace_states WHERE workspace_id = :id FOR UPDATE');
            $query->execute([':id' => $workspaceId]);
            $current = $query->fetch();
            if (!$current) throw new RuntimeException('WORKSPACE_STATE_NOT_FOUND');
            $version = (int)$current['version'];
            if ($version !== $expectedVersion) throw new WorkspaceVersionConflictException($version);

            $query = $pdo->prepare('SELECT payload FROM workspace_server_snapshots
                WHERE workspace_id = :workspace_id AND id = :snapshot_id LIMIT 1');
            $query->execute([':workspace_id' => $workspaceId, ':snapshot_id' => $snapshotId]);
            $payload = $query->fetchColumn();
            if (!is_string($payload)) throw new InvalidArgumentException('Ponto de recuperacao nao encontrado.');

            $state = json_decode($payload, true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($state)) throw new InvalidArgumentException('Ponto de recuperacao invalido.');
            WorkspaceValidator::validate($state);
            $maxBytes = (int)(Env::get('MAX_WORKSPACE_BYTES', '8388608') ?: 8388608);
            if (strlen($payload) > $maxBytes) throw new LengthException('Snapshot excede o limite do workspace.');

            if ($current['payload'] !== null && $current['payload'] !== '') {
                $backup = $pdo->prepare('INSERT IGNORE INTO workspace_server_snapshots
                    (workspace_id, state_version, payload, created_at)
                    VALUES (:workspace_id, :state_version, :payload, CURRENT_TIMESTAMP)');
                $backup->execute([
                    ':workspace_id' => $workspaceId,
                    ':state_version' => $version,
                    ':payload' => $current['payload'],
                ]);
            }

            $newVersion = $version + 1;
            $update = $pdo->prepare('UPDATE workspace_states
                SET version = :new_version, payload = :payload, updated_by = :updated_by,
                    updated_at = CURRENT_TIMESTAMP
                WHERE workspace_id = :workspace_id AND version = :expected_version');
            $update->execute([
                ':new_version' => $newVersion,
                ':payload' => $payload,
                ':updated_by' => $userId,
                ':workspace_id' => $workspaceId,
                ':expected_version' => $version,
            ]);
            if ($update->rowCount() !== 1) throw new WorkspaceVersionConflictException($version);
            DomainProjectionRepository::sync($pdo, $workspaceId, $state, $newVersion);
            return $newVersion;
        });
    }

    public static function capture(int $workspaceId, int $expectedVersion): array
    {
        return Database::transaction(static function (PDO $pdo) use ($workspaceId, $expectedVersion): array {
            $select = $pdo->prepare('SELECT version, payload FROM workspace_states WHERE workspace_id = :id FOR UPDATE');
            $select->execute([':id' => $workspaceId]);
            $state = $select->fetch();
            if (!$state) {
                throw new RuntimeException('WORKSPACE_STATE_NOT_FOUND');
            }
            $version = (int)$state['version'];
            if ($version !== $expectedVersion) {
                throw new WorkspaceVersionConflictException($version);
            }
            if ($state['payload'] === null || $state['payload'] === '') {
                return ['version' => $version, 'snapshotCreated' => false, 'empty' => true];
            }
            $insert = $pdo->prepare('INSERT IGNORE INTO workspace_server_snapshots
                (workspace_id, state_version, payload, created_at)
                VALUES (:workspace_id, :state_version, :payload, CURRENT_TIMESTAMP)');
            $insert->execute([
                ':workspace_id' => $workspaceId,
                ':state_version' => $version,
                ':payload' => $state['payload'],
            ]);
            return ['version' => $version, 'snapshotCreated' => $insert->rowCount() === 1, 'empty' => false];
        });
    }
}

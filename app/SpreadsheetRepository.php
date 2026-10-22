<?php
declare(strict_types=1);

/**
 * Isolated spreadsheet aggregate. Never mutates workspace_states or its schema v3.
 * All writes use a workspace-scoped compare-and-swap with an immutable revision.
 */
final class SpreadsheetRepository
{
    public static function validateTitle(mixed $value): string
    {
        if (!is_string($value) || trim($value) === '' || mb_strlen(trim($value), 'UTF-8') > 160) {
            throw new InvalidArgumentException('Nome da planilha deve possuir de 1 a 160 caracteres.');
        }
        return trim($value);
    }

    public static function validateData(mixed $data): array
    {
        if (!is_array($data) || !isset($data['sheets']) || !is_array($data['sheets'])
            || count($data['sheets']) < 1 || count($data['sheets']) > 10) {
            throw new InvalidArgumentException('Estrutura de folhas inválida (1 a 10 folhas).');
        }
        $result = ['sheets' => []];
        $ids = [];
        $totalCells = 0;
        foreach ($data['sheets'] as $sheet) {
            if (!is_array($sheet) || !is_string($sheet['id'] ?? null)
                || !preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $sheet['id'])
                || isset($ids[$sheet['id']])
                || !is_string($sheet['name'] ?? null)
                || trim($sheet['name']) === ''
                || mb_strlen($sheet['name'], 'UTF-8') > 64
                || !is_array($sheet['cells'] ?? null)) {
                throw new InvalidArgumentException('Folha inválida ou identificador repetido.');
            }
            $ids[$sheet['id']] = true;
            $cells = [];
            foreach ($sheet['cells'] as $address => $value) {
                if (!is_string($address) || !preg_match('/^[A-Z]{1,2}[1-9][0-9]{0,3}$/', $address)
                    || !is_string($value) || mb_strlen($value, 'UTF-8') > 1000) {
                    throw new InvalidArgumentException('Célula ou valor inválido.');
                }
                if (++$totalCells > 5000) {
                    throw new LengthException('Limite de 5000 células preenchidas por planilha excedido.');
                }
                $cells[$address] = $value;
            }
            $result['sheets'][] = [
                'id' => $sheet['id'],
                'name' => trim($sheet['name']),
                'cells' => $cells,
            ];
        }
        if (strlen(json_encode($result, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)) > 2 * 1024 * 1024) {
            throw new LengthException('Planilha excede o limite de 2 MB.');
        }
        return $result;
    }

    public static function validateProject(int $workspaceId, mixed $projectId): ?string
    {
        if ($projectId === null || $projectId === '') return null;
        if (!is_string($projectId) || strlen($projectId) > 128) {
            throw new InvalidArgumentException('Referência de projeto inválida.');
        }
        $state = WorkspaceRepository::state($workspaceId)['state'];
        foreach (($state['projects'] ?? []) as $project) {
            if (($project['id'] ?? null) === $projectId && ($project['type'] ?? null) === 'project') {
                return $projectId;
            }
        }
        throw new InvalidArgumentException('Projeto não encontrado neste workspace.');
    }

    public static function list(int $workspaceId): array
    {
        $stmt = Database::connection()->prepare(
            'SELECT public_id AS id, title, project_id AS projectId, version, favorite, archived,
                    created_at AS createdAt, updated_at AS updatedAt
             FROM workspace_spreadsheets
             WHERE workspace_id = :workspace_id AND deleted_at IS NULL
             ORDER BY updated_at DESC, id DESC LIMIT 300'
        );
        $stmt->execute([':workspace_id' => $workspaceId]);
        return $stmt->fetchAll();
    }

    public static function find(int $workspaceId, string $id): ?array
    {
        $stmt = Database::connection()->prepare(
            'SELECT public_id AS id, title, project_id AS projectId, version, favorite, archived,
                    payload_json, created_at AS createdAt, updated_at AS updatedAt
             FROM workspace_spreadsheets
             WHERE workspace_id = :workspace_id AND public_id = :id AND deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([':workspace_id' => $workspaceId, ':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) return null;
        $row['data'] = json_decode($row['payload_json'], true, 512, JSON_THROW_ON_ERROR);
        unset($row['payload_json']);
        return $row;
    }

    public static function create(int $workspaceId, int $userId, mixed $title, mixed $projectId, mixed $data = null): array
    {
        $title = self::validateTitle($title);
        $projectId = self::validateProject($workspaceId, $projectId);
        $data = self::validateData($data ?? ['sheets' => [['id'=>'sheet1','name'=>'Folha 1','cells'=>[]]]]);
        $json = json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $id = bin2hex(random_bytes(16));
        $stmt = Database::connection()->prepare(
            'INSERT INTO workspace_spreadsheets
                (workspace_id, public_id, title, project_id, payload_json, version, created_by, updated_by,
                 favorite, archived, created_at, updated_at)
             VALUES (:workspace_id, :id, :title, :project_id, :payload, 1, :user_id, :modified_by,
                     0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)'
        );
        $stmt->execute([
            ':workspace_id'=>$workspaceId, ':id'=>$id, ':title'=>$title,
            ':project_id'=>$projectId, ':payload'=>$json, ':user_id'=>$userId, ':modified_by'=>$userId,
        ]);
        return self::find($workspaceId, $id) ?? throw new RuntimeException('Falha ao criar planilha.');
    }

    public static function save(
        int $workspaceId, int $userId, string $id, int $expectedVersion, mixed $title,
        mixed $projectId, mixed $data, bool $favorite = false, bool $archived = false
    ): array {
        if ($expectedVersion < 1 || $expectedVersion >= 4294967295) {
            throw new InvalidArgumentException('Versão de planilha inválida.');
        }
        $title = self::validateTitle($title);
        $projectId = self::validateProject($workspaceId, $projectId);
        $json = json_encode(self::validateData($data), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        return Database::transaction(static function (PDO $pdo) use (
            $workspaceId, $userId, $id, $expectedVersion, $title, $projectId, $json, $favorite, $archived
        ): array {
            $select = $pdo->prepare(
                'SELECT id, title, project_id, payload_json, favorite, archived, version
                 FROM workspace_spreadsheets WHERE workspace_id = :workspace_id AND public_id = :id
                   AND deleted_at IS NULL FOR UPDATE'
            );
            $select->execute([':workspace_id'=>$workspaceId, ':id'=>$id]);
            $current = $select->fetch();
            if (!$current) throw new InvalidArgumentException('Planilha não encontrada.');
            if ((int)$current['version'] !== $expectedVersion) {
                throw new WorkspaceVersionConflictException((int)$current['version']);
            }
            $revision = $pdo->prepare(
                'INSERT INTO workspace_spreadsheet_revisions
                   (spreadsheet_id, version, title, project_id, payload_json, favorite, archived, recorded_by, created_at)
                 VALUES (:id, :version, :title, :project, :payload, :favorite, :archived, :user, CURRENT_TIMESTAMP)'
            );
            $revision->execute([
                ':id'=>$current['id'], ':version'=>$expectedVersion, ':title'=>$current['title'],
                ':project'=>$current['project_id'], ':payload'=>$current['payload_json'],
                ':favorite'=>$current['favorite'], ':archived'=>$current['archived'], ':user'=>$userId,
            ]);
            $update = $pdo->prepare(
                'UPDATE workspace_spreadsheets SET title=:title, project_id=:project, payload_json=:payload,
                 favorite=:favorite, archived=:archived, version=:next, updated_by=:user,
                 updated_at=CURRENT_TIMESTAMP
                 WHERE id=:id AND workspace_id=:workspace_id AND version=:expected AND deleted_at IS NULL'
            );
            $update->execute([
                ':title'=>$title, ':project'=>$projectId, ':payload'=>$json,
                ':favorite'=>$favorite ? 1 : 0, ':archived'=>$archived ? 1 : 0,
                ':next'=>$expectedVersion + 1, ':user'=>$userId, ':id'=>$current['id'],
                ':workspace_id'=>$workspaceId, ':expected'=>$expectedVersion,
            ]);
            if ($update->rowCount() !== 1) throw new WorkspaceVersionConflictException($expectedVersion);
            return ['id'=>$id, 'version'=>$expectedVersion+1, 'savedAt'=>gmdate('c')];
        });
    }

    public static function softDelete(int $workspaceId, int $userId, string $id, int $expectedVersion): array
    {
        return Database::transaction(static function (PDO $pdo) use ($workspaceId, $userId, $id, $expectedVersion): array {
            $select = $pdo->prepare(
                'SELECT id, title, project_id, payload_json, favorite, archived, version
                 FROM workspace_spreadsheets WHERE workspace_id=:ws AND public_id=:id
                   AND deleted_at IS NULL FOR UPDATE'
            );
            $select->execute([':ws'=>$workspaceId, ':id'=>$id]);
            $current = $select->fetch();
            if (!$current) throw new InvalidArgumentException('Planilha não encontrada.');
            if ((int)$current['version'] !== $expectedVersion) {
                throw new WorkspaceVersionConflictException((int)$current['version']);
            }
            $revision = $pdo->prepare(
                'INSERT INTO workspace_spreadsheet_revisions
                 (spreadsheet_id, version, title, project_id, payload_json, favorite, archived, recorded_by, created_at)
                 VALUES (:id,:v,:title,:project,:payload,:favorite,:archived,:user,CURRENT_TIMESTAMP)'
            );
            $revision->execute([
                ':id'=>$current['id'], ':v'=>$expectedVersion, ':title'=>$current['title'],
                ':project'=>$current['project_id'], ':payload'=>$current['payload_json'],
                ':favorite'=>$current['favorite'], ':archived'=>$current['archived'], ':user'=>$userId,
            ]);
            $update = $pdo->prepare(
                'UPDATE workspace_spreadsheets SET version=version+1, deleted_at=CURRENT_TIMESTAMP,
                 updated_by=:user, updated_at=CURRENT_TIMESTAMP
                 WHERE id=:id AND workspace_id=:ws AND version=:version AND deleted_at IS NULL'
            );
            $update->execute([':user'=>$userId, ':id'=>$current['id'], ':ws'=>$workspaceId, ':version'=>$expectedVersion]);
            if ($update->rowCount() !== 1) throw new WorkspaceVersionConflictException($expectedVersion);
            return ['id'=>$id, 'deleted'=>true];
        });
    }
}

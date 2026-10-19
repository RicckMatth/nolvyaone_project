<?php
declare(strict_types=1);

final class WorkspaceSnapshotService
{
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

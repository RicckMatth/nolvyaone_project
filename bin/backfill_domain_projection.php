<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/bootstrap.php';

$apply = in_array('--apply', $argv, true);

echo "Starting Transactional Domain Projection Backfill...\n";
if (!$apply) {
    echo "Mode: DRY RUN (add --apply to execute writes)\n";
} else {
    echo "Mode: APPLY\n";
}

$pdo = Database::connection();
$stmt = $pdo->query("SELECT workspace_id FROM workspace_states ORDER BY workspace_id ASC");
$workspaces = $stmt->fetchAll(PDO::FETCH_COLUMN);

$stats = [
    'processed' => 0,
    'projected' => 0,
    'up_to_date' => 0,
    'skipped_null' => 0,
    'skipped_non_canonical' => 0,
    'failed' => 0,
];

foreach ($workspaces as $workspaceId) {
    $workspaceId = (int)$workspaceId;
    $stats['processed']++;

    try {
        if ($apply) {
            Database::transaction(function(PDO $conn) use ($workspaceId, &$stats) {
                // Lock the row
                $stmtLock = $conn->prepare("SELECT version, payload FROM workspace_states WHERE workspace_id = ? FOR UPDATE");
                $stmtLock->execute([$workspaceId]);
                $row = $stmtLock->fetch(PDO::FETCH_ASSOC);

                if (!$row) {
                    $stats['failed']++;
                    return;
                }

                if ($row['payload'] === null) {
                    $stats['skipped_null']++;
                    echo "workspace $workspaceId: SKIPPED_NULL\n";
                    return;
                }

                $version = (int)$row['version'];
                
                // Check if up to date
                $stmtCheck = $conn->prepare("SELECT state_version FROM workspace_domain_projection WHERE workspace_id = ?");
                $stmtCheck->execute([$workspaceId]);
                $projVersion = $stmtCheck->fetchColumn();

                if ($projVersion !== false && (int)$projVersion === $version) {
                    $stats['up_to_date']++;
                    echo "workspace $workspaceId: UP_TO_DATE v$version\n";
                    return;
                }

                $state = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
                
                try {
                    WorkspaceValidator::validate($state);
                } catch (Throwable $e) {
                    $stats['skipped_non_canonical']++;
                    echo "workspace $workspaceId: SKIPPED_NON_CANONICAL (" . get_class($e) . ")\n";
                    return;
                }

                DomainProjectionRepository::sync($conn, $workspaceId, $state, $version);
                
                $stats['projected']++;
                $entitiesCount = count(DomainProjectionMapper::entities($state));
                $relsCount = count(DomainProjectionMapper::relationships($state));
                echo "workspace $workspaceId: PROJECTED v$version entities=$entitiesCount relationships=$relsCount\n";
            });
        } else {
            // Dry run
            $stmtRow = $pdo->prepare("SELECT version, payload FROM workspace_states WHERE workspace_id = ?");
            $stmtRow->execute([$workspaceId]);
            $row = $stmtRow->fetch(PDO::FETCH_ASSOC);

            if (!$row) {
                $stats['failed']++;
                continue;
            }

            if ($row['payload'] === null) {
                $stats['skipped_null']++;
                echo "workspace $workspaceId: SKIPPED_NULL\n";
                continue;
            }
            
            $version = (int)$row['version'];
            
            $stmtCheck = $pdo->prepare("SELECT state_version FROM workspace_domain_projection WHERE workspace_id = ?");
            $stmtCheck->execute([$workspaceId]);
            $projVersion = $stmtCheck->fetchColumn();

            if ($projVersion !== false && (int)$projVersion === $version) {
                $stats['up_to_date']++;
                echo "workspace $workspaceId: UP_TO_DATE v$version\n";
                continue;
            }

            $state = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
            try {
                WorkspaceValidator::validate($state);
            } catch (Throwable $e) {
                $stats['skipped_non_canonical']++;
                echo "workspace $workspaceId: SKIPPED_NON_CANONICAL (" . get_class($e) . ")\n";
                continue;
            }

            $stats['projected']++;
            $entitiesCount = count(DomainProjectionMapper::entities($state));
            $relsCount = count(DomainProjectionMapper::relationships($state));
            echo "workspace $workspaceId: [DRY RUN] PROJECTED v$version entities=$entitiesCount relationships=$relsCount\n";
        }
    } catch (Throwable $e) {
        $stats['failed']++;
        echo "workspace $workspaceId: FAILED (" . get_class($e) . " - " . $e->getMessage() . ")\n";
    }
}

echo "\n--- Backfill Complete ---\n";
echo "Processed:             {$stats['processed']}\n";
echo "Projected:             {$stats['projected']}\n";
echo "Up to date:            {$stats['up_to_date']}\n";
echo "Skipped (Null):        {$stats['skipped_null']}\n";
echo "Skipped (Non-Canon):   {$stats['skipped_non_canonical']}\n";
echo "Failed:                {$stats['failed']}\n";

if ($stats['failed'] > 0) {
    exit(1);
}
exit(0);

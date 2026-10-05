<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    echo "CLI ONLY\n";
    exit(1);
}

$root = dirname(__DIR__);
require_once $root . '/app/Env.php';
Env::load($root . '/.env');
require_once $root . '/app/Database.php';
require_once $root . '/app/WorkspaceValidator.php';
require_once $root . '/app/DomainProjectionMapper.php';
require_once $root . '/app/DomainProjectionRepository.php';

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
    'would_project' => 0,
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
            $result = Database::transaction(function(PDO $conn) use ($workspaceId) {
                // Lock the row
                $stmtLock = $conn->prepare("SELECT version, payload FROM workspace_states WHERE workspace_id = ? FOR UPDATE");
                $stmtLock->execute([$workspaceId]);
                $row = $stmtLock->fetch(PDO::FETCH_ASSOC);

                if (!$row) {
                    return ['status' => 'failed', 'reason' => 'Row not found'];
                }

                if ($row['payload'] === null) {
                    return ['status' => 'skipped_null'];
                }

                $version = (int)$row['version'];
                
                // Check if up to date
                $stmtCheck = $conn->prepare("SELECT state_version FROM workspace_domain_projection WHERE workspace_id = ?");
                $stmtCheck->execute([$workspaceId]);
                $projVersion = $stmtCheck->fetchColumn();

                if ($projVersion !== false && (int)$projVersion === $version) {
                    return ['status' => 'up_to_date', 'version' => $version];
                }

                $state = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
                
                try {
                    WorkspaceValidator::validate($state);
                } catch (WorkspaceValidationException $e) {
                    return ['status' => 'skipped_non_canonical', 'error' => get_class($e)];
                }

                DomainProjectionRepository::sync($conn, $workspaceId, $state, $version);
                
                $entitiesCount = count(DomainProjectionMapper::entities($state));
                $relsCount = count(DomainProjectionMapper::relationships($state));
                
                return [
                    'status' => 'projected',
                    'version' => $version,
                    'entities' => $entitiesCount,
                    'relationships' => $relsCount
                ];
            });

            if ($result['status'] === 'skipped_null') {
                $stats['skipped_null']++;
                echo "workspace $workspaceId: SKIPPED_NULL\n";
            } elseif ($result['status'] === 'up_to_date') {
                $stats['up_to_date']++;
                echo "workspace $workspaceId: UP_TO_DATE v{$result['version']}\n";
            } elseif ($result['status'] === 'skipped_non_canonical') {
                $stats['skipped_non_canonical']++;
                echo "workspace $workspaceId: SKIPPED_NON_CANONICAL ({$result['error']})\n";
            } elseif ($result['status'] === 'projected') {
                $stats['projected']++;
                echo "workspace $workspaceId: PROJECTED v{$result['version']} entities={$result['entities']} relationships={$result['relationships']}\n";
            } else {
                $stats['failed']++;
                echo "workspace $workspaceId: FAILED (reason: {$result['reason']})\n";
            }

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
            } catch (WorkspaceValidationException $e) {
                $stats['skipped_non_canonical']++;
                echo "workspace $workspaceId: SKIPPED_NON_CANONICAL (" . get_class($e) . ")\n";
                continue;
            }

            $stats['would_project']++;
            $entitiesCount = count(DomainProjectionMapper::entities($state));
            $relsCount = count(DomainProjectionMapper::relationships($state));
            echo "workspace $workspaceId: WOULD_PROJECT v$version entities=$entitiesCount relationships=$relsCount\n";
        }
    } catch (Throwable $e) {
        $stats['failed']++;
        echo "workspace $workspaceId: FAILED (" . get_class($e) . ", code=" . $e->getCode() . ")\n";
    }
}

echo "\n--- Backfill Complete ---\n";
echo "Processed:             {$stats['processed']}\n";
if ($apply) {
    echo "Projected:             {$stats['projected']}\n";
} else {
    echo "Would Project:         {$stats['would_project']}\n";
}
echo "Up to date:            {$stats['up_to_date']}\n";
echo "Skipped (Null):        {$stats['skipped_null']}\n";
echo "Skipped (Non-Canon):   {$stats['skipped_non_canonical']}\n";
echo "Failed:                {$stats['failed']}\n";

if ($stats['failed'] > 0) {
    exit(1);
}
exit(0);

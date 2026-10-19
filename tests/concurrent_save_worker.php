<?php
declare(strict_types=1);
if (getenv('NOLVYA_TEST_DB') !== 'nolvya_ci_test' || getenv('APP_ENV') !== 'testing') exit(2);
require_once __DIR__ . '/../app/Env.php';
require_once __DIR__ . '/../app/Database.php';
require_once __DIR__ . '/../app/WorkspaceVersionConflictException.php';
require_once __DIR__ . '/../app/WorkspaceValidator.php';
require_once __DIR__ . '/../app/DomainProjectionRepository.php';
require_once __DIR__ . '/../app/WorkspaceRepository.php';
$who = $argv[1] ?? '';
$runDir = $argv[2] ?? '';
if (!in_array($who, ['A','B'], true) || !is_dir($runDir)) exit(2);
$state = WorkspaceRepository::state(1);
$version = $state['version'];
$data = $state['state'];
$data['user']['name'] = 'Concurrent ' . $who;
$data['projects'][] = [
    'id' => 'concurrent_project_' . $who,
    'type' => 'project',
    'name' => 'Winner project ' . $who,
    'tags' => [],
    'status' => 'active',
    'createdAt' => gmdate('c'),
    'updatedAt' => gmdate('c'),
];
// Both workers must have read the same version before either attempts to save.
file_put_contents($runDir . '/ready-' . $who, (string)$version);
$gate = $runDir . '/go';
$deadline = microtime(true) + 15;
while (!is_file($gate) && microtime(true) < $deadline) usleep(10000);
if (!is_file($gate)) exit(3);
try {
    WorkspaceRepository::saveState(1, 1, $data, $version);
    echo "SUCCESS:$who:$version\n";
} catch (WorkspaceVersionConflictException $e) {
    echo "CONFLICT:$who:" . $e->currentVersion() . "\n";
}

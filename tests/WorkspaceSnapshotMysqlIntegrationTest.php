<?php
declare(strict_types=1);

// Runs ONLY against a disposable CI database. Never use production credentials.
if (getenv('NOLVYA_TEST_DB') !== 'nolvya_ci_test' || getenv('APP_ENV') !== 'testing') {
    fwrite(STDERR, "Refusing to run outside the dedicated test database.\n");
    exit(1);
}
require_once __DIR__ . '/../app/Env.php';
require_once __DIR__ . '/../app/Database.php';
require_once __DIR__ . '/../app/WorkspaceVersionConflictException.php';
require_once __DIR__ . '/../app/WorkspaceValidator.php';
require_once __DIR__ . '/../app/DomainProjectionRepository.php';
require_once __DIR__ . '/../app/WorkspaceSnapshotService.php';

$pdo = Database::connection();
$dbName = (string)$pdo->query('SELECT DATABASE()')->fetchColumn();
if ($dbName !== 'nolvya_ci_test') throw new RuntimeException('Unexpected database.');
$pdo->exec('SET FOREIGN_KEY_CHECKS=0');
foreach (['workspace_server_snapshots', 'relationships', 'entities', 'workspace_states', 'workspace_members', 'workspaces', 'users'] as $table) {
    $pdo->exec('DELETE FROM `' . $table . '`');
}
$pdo->exec('SET FOREIGN_KEY_CHECKS=1');
$now = gmdate('Y-m-d H:i:s');
$pdo->prepare('INSERT INTO users (id,public_id,name,email,password_hash,created_at,updated_at) VALUES (1,?, ?, ?, ?, ?, ?)')->execute([str_repeat('a',32),'CI Tester','ci@example.invalid','not-a-real-hash',$now,$now]);
$pdo->prepare('INSERT INTO workspaces (id,public_id,owner_id,name,created_at,updated_at) VALUES (1,?,1,?,?,?)')->execute([str_repeat('b',32),'CI Workspace',$now,$now]);
$pdo->prepare("INSERT INTO workspace_members (workspace_id,user_id,role,created_at) VALUES (1,1,'owner',?)")->execute([$now]);
$state = [
    'schemaVersion'=>3,'user'=>['name'=>'CI Tester'],
    'settings'=>['collapsed'=>false,'reducedMotion'=>false,'theme'=>'Dark','accent'=>'Green','density'=>'Comfortable','language'=>'pt-BR','highContrast'=>false],
    'projects'=>[],'tasks'=>[],'goals'=>[],'files'=>[],'people'=>[],'decisions'=>[],'ideas'=>[],
    'organizations'=>[],'documents'=>[],'calendar'=>[],'constellations'=>[],'relationships'=>[],
    'events'=>[],'flows'=>[],'bills'=>[],'recentlyViewed'=>[],'insightRegistry'=>[],
    'history'=>['baselineAt'=>gmdate('c'),'baseline'=>array_fill_keys(['projects','tasks','goals','files','people','decisions','ideas','organizations','documents','calendar','constellations','relationships','flows'],[]),'changes'=>[]]
];
WorkspaceValidator::validate($state);
$payload = json_encode($state, JSON_THROW_ON_ERROR);
$pdo->prepare('INSERT INTO workspace_states (workspace_id,version,payload,updated_by,updated_at) VALUES (1,1,?,1,?)')->execute([$payload,$now]);
$first = WorkspaceSnapshotService::capture(1,1);
if ($first['snapshotCreated'] !== true) throw new RuntimeException('Initial snapshot not created.');
$second = WorkspaceSnapshotService::capture(1,1);
if ($second['snapshotCreated'] !== false) throw new RuntimeException('Duplicate snapshot inserted.');
$list = WorkspaceSnapshotService::recent(1);
if (count($list) !== 1) throw new RuntimeException('Snapshot listing incorrect.');
$id = (int)$list[0]['id'];
try {
    WorkspaceSnapshotService::restore(1,1,$id,0);
    throw new RuntimeException('Stale restore unexpectedly accepted.');
} catch (WorkspaceVersionConflictException $e) {
    if ($e->currentVersion() !== 1) throw $e;
}
$changed = $state;
$changed['user']['name'] = 'Modified';
$pdo->prepare('UPDATE workspace_states SET payload = ?, version = 2 WHERE workspace_id = 1')->execute([json_encode($changed, JSON_THROW_ON_ERROR)]);
$newVersion = WorkspaceSnapshotService::restore(1,1,$id,2);
if ($newVersion !== 3) throw new RuntimeException('Restore version mismatch.');
$row = $pdo->query('SELECT version,payload FROM workspace_states WHERE workspace_id=1')->fetch();
if ((int)$row['version'] !== 3 || json_decode($row['payload'],true)['user']['name'] !== 'CI Tester') {
    throw new RuntimeException('Restore payload mismatch.');
}
$backup = $pdo->query('SELECT COUNT(*) FROM workspace_server_snapshots WHERE workspace_id=1 AND state_version=2')->fetchColumn();
if ((int)$backup !== 1) throw new RuntimeException('Pre-restore backup missing.');

// An invalid snapshot must fail without changing state, version or projections.
$pdo->prepare('INSERT INTO workspace_server_snapshots (workspace_id,state_version,payload,created_at) VALUES (1,4,?,?)')
    ->execute(['{"schemaVersion":999}', $now]);
$badId = (int)$pdo->lastInsertId();
try {
    WorkspaceSnapshotService::restore(1, 1, $badId, 3);
    throw new RuntimeException('Invalid snapshot was accepted.');
} catch (WorkspaceValidationException $expected) {
    // Expected rejection; transaction must be rolled back.
}
$afterInvalid = $pdo->query('SELECT version,payload FROM workspace_states WHERE workspace_id=1')->fetch();
if ((int)$afterInvalid['version'] !== 3 || $afterInvalid['payload'] !== $payload) {
    throw new RuntimeException('Invalid restore mutated workspace.');
}
// Snapshot IDs are workspace-scoped, even if the ID exists globally.
$pdo->prepare('INSERT INTO workspaces (id,public_id,owner_id,name,created_at,updated_at) VALUES (2,?,1,?,?,?)')
    ->execute([str_repeat('c',32),'Other CI Workspace',$now,$now]);
$pdo->prepare('INSERT INTO workspace_states (workspace_id,version,payload,updated_by,updated_at) VALUES (2,1,?,1,?)')
    ->execute([$payload,$now]);
try {
    WorkspaceSnapshotService::restore(2, 1, $id, 1);
    throw new RuntimeException('Cross-workspace snapshot was accepted.');
} catch (InvalidArgumentException $expected) {
    // Expected: the snapshot belongs to workspace 1.
}
$other = $pdo->query('SELECT version,payload FROM workspace_states WHERE workspace_id=2')->fetch();
if ((int)$other['version'] !== 1 || $other['payload'] !== $payload) {
    throw new RuntimeException('Cross-workspace restore mutated data.');
}

// A second user can read the workspace but must not restore its snapshots.
$pdo->prepare('INSERT INTO users (id,public_id,name,email,password_hash,created_at,updated_at) VALUES (2,?,?,?,?,?,?)')
    ->execute([str_repeat('d',32),'CI Viewer','viewer@example.invalid','not-a-real-hash',$now,$now]);
$pdo->prepare("INSERT INTO workspace_members (workspace_id,user_id,role,created_at) VALUES (1,2,'viewer',?)")
    ->execute([$now]);

// Two clients starting at version 3: only the first save may commit.
require_once __DIR__ . '/../app/WorkspaceRepository.php';
$clientA = $state;
$clientA['user']['name'] = 'Client A';
$clientB = $state;
$clientB['user']['name'] = 'Client B';
$versionA = WorkspaceRepository::saveState(1, 1, $clientA, 3);
if ($versionA !== 4) throw new RuntimeException('First client save did not advance version.');
try {
    WorkspaceRepository::saveState(1, 1, $clientB, 3);
    throw new RuntimeException('Stale client overwrote newer state.');
} catch (WorkspaceVersionConflictException $expected) {
    if ($expected->currentVersion() !== 4) throw $expected;
}
$afterSaveConflict = WorkspaceRepository::state(1);
if ($afterSaveConflict['version'] !== 4 || $afterSaveConflict['state']['user']['name'] !== 'Client A') {
    throw new RuntimeException('Save conflict did not preserve winning payload.');
}
try {
    WorkspaceSnapshotService::restore(1, 1, $id, 3);
    throw new RuntimeException('Stale restore overwrote newer save.');
} catch (WorkspaceVersionConflictException $expected) {
    if ($expected->currentVersion() !== 4) throw $expected;
}
echo "PASS: stale save and restore reject overwrite and preserve newer payload\n";

echo "PASS: invalid snapshot rollback and cross-workspace isolation\n";
echo "PASS: snapshot capture, idempotency, listing, conflict, restore and backup on isolated MySQL\n";

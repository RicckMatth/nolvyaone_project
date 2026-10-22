<?php
declare(strict_types=1);
// This test MUST NOT be used outside the disposable CI database.
if (getenv('NOLVYA_TEST_DB') !== 'nolvya_ci_test' || getenv('APP_ENV') !== 'testing') {
    fwrite(STDERR, "Refusing spreadsheet integration test outside CI database.\n");
    exit(1);
}
require_once __DIR__ . '/../app/Env.php';
require_once __DIR__ . '/../app/Database.php';
require_once __DIR__ . '/../app/WorkspaceVersionConflictException.php';
require_once __DIR__ . '/../app/WorkspaceRepository.php';
require_once __DIR__ . '/../app/SpreadsheetRepository.php';

function verify(bool $assertion, string $message): void {
    if (!$assertion) throw new RuntimeException($message);
}
$pdo = Database::connection();
verify($pdo->query('SELECT DATABASE()')->fetchColumn() === 'nolvya_ci_test', 'Wrong test database');
$now = gmdate('Y-m-d H:i:s');
$pdo->prepare('INSERT INTO users (id, public_id, name, email, password_hash, created_at, updated_at)
 VALUES (994, ?, ?, ?, ?, ?, ?)')->execute([str_repeat('c', 32), 'Spreadsheet Test', 'sheet-test@example.invalid', 'not-a-hash', $now, $now]);
$pdo->prepare('INSERT INTO workspaces (id, public_id, owner_id, name, created_at, updated_at)
 VALUES (994, ?, 994, ?, ?, ?)')->execute([str_repeat('d', 32), 'Spreadsheet CI', $now, $now]);
$pdo->prepare('INSERT INTO workspace_members (workspace_id, user_id, role, created_at)
 VALUES (994, 994, ?, ?)')->execute(['owner', $now]);
$pdo->prepare('INSERT INTO workspace_states (workspace_id, version, payload, updated_by, updated_at)
 VALUES (994, 1, ?, 994, ?)')->execute([
    json_encode(['projects'=>[['id'=>'project-test','type'=>'project','name'=>'Test']]], JSON_THROW_ON_ERROR), $now
]);

$initial = SpreadsheetRepository::create(994, 994, 'Planilha do projeto', 'project-test');
verify($initial['version'] === 1 && count($initial['data']['sheets']) === 1, 'New workbook invalid');
verify(count(SpreadsheetRepository::list(994)) === 1, 'List failed');
verify(SpreadsheetRepository::find(1, $initial['id']) === null, 'Cross-workspace access leaked data');
$data = ['sheets'=>[['id'=>'sheet1','name'=>'Dados','cells'=>['A1'=>'42', 'B1'=>'=SUM(A1,8)']]]];
$saved = SpreadsheetRepository::save(994, 994, $initial['id'], 1, 'Relatório', 'project-test', $data, true, false);
verify($saved['version'] === 2, 'Version not incremented');
$reloaded = SpreadsheetRepository::find(994, $initial['id']);
verify($reloaded['title'] === 'Relatório' && $reloaded['data']['sheets'][0]['cells']['A1'] === '42', 'Data not persisted');
verify(count(SpreadsheetRepository::list(994)) === 1, 'List changed unexpectedly');
verify((int)$pdo->query('SELECT COUNT(*) FROM workspace_spreadsheet_revisions WHERE version=1')->fetchColumn() >= 1, 'Revision missing');
try {
    SpreadsheetRepository::save(994, 994, $initial['id'], 1, 'Stale overwrite', null, $data);
    throw new RuntimeException('Stale save succeeded');
} catch (WorkspaceVersionConflictException $e) {
    verify($e->currentVersion() === 2, 'Wrong conflict version');
}
verify(SpreadsheetRepository::find(994, $initial['id'])['title'] === 'Relatório', 'Conflict overwritten data');
try {
    SpreadsheetRepository::create(994, 994, 'Orphan', 'other-workspace-project');
    throw new RuntimeException('Orphan project reference accepted');
} catch (InvalidArgumentException $e) {
    verify(str_contains($e->getMessage(), 'Projeto'), 'Wrong project error');
}
try {
    SpreadsheetRepository::validateData(['sheets'=>[['id'=>'one','name'=>'Sheet','cells'=>['A1'=>'valid', 'B1'=>['bad']]]]]);
    throw new RuntimeException('Invalid cell accepted');
} catch (InvalidArgumentException $e) { /* expected */ }
SpreadsheetRepository::softDelete(994, 994, $initial['id'], 2);
verify(SpreadsheetRepository::find(994, $initial['id']) === null, 'Soft delete not enforced');
verify((int)$pdo->query('SELECT COUNT(*) FROM workspace_spreadsheets WHERE workspace_id=994')->fetchColumn() === 1,
    'Deleted workbook data was physically removed');
verify((int)$pdo->query('SELECT COUNT(*) FROM workspace_spreadsheet_revisions')->fetchColumn() >= 2,
    'History lost on deletion');
echo "Spreadsheet integration tests passed.\n";

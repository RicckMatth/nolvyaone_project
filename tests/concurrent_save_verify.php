<?php
declare(strict_types=1);

// Verify the durable database outcome of the two-process race, not only stdout.
if (getenv('NOLVYA_TEST_DB') !== 'nolvya_ci_test' ||
    getenv('APP_ENV') !== 'testing' ||
    getenv('DB_DATABASE') !== 'nolvya_ci_test' ||
    !in_array(getenv('DB_HOST'), ['127.0.0.1', 'localhost'], true)) {
    fwrite(STDERR, "Refusing to inspect non-local CI database.\n");
    exit(2);
}
$winner = $argv[1] ?? '';
$before = $argv[2] ?? '';
if (!in_array($winner, ['A','B'], true) || !preg_match('/^[0-9]{1,9}$/', $before)) {
    throw new InvalidArgumentException('Winner and previous version required.');
}
require_once __DIR__ . '/../app/Env.php';
require_once __DIR__ . '/../app/Database.php';
$pdo = Database::connection();
if ((string)$pdo->query('SELECT DATABASE()')->fetchColumn() !== 'nolvya_ci_test') {
    throw new RuntimeException('Wrong database.');
}
$row = $pdo->query('SELECT version, payload, updated_by FROM workspace_states WHERE workspace_id=1')->fetch(PDO::FETCH_ASSOC);
if (!$row || (int)$row['version'] !== ((int)$before + 1) || (int)$row['updated_by'] !== 1) {
    throw new RuntimeException('Race outcome has unexpected version or author.');
}
$state = json_decode((string)$row['payload'], true, 512, JSON_THROW_ON_ERROR);
if (($state['user']['name'] ?? null) !== 'Concurrent ' . $winner) {
    throw new RuntimeException('Stored payload differs from the winning writer.');
}
$expectedEntityId = 'concurrent_project_' . $winner;
if (count($state['projects'] ?? []) !== 1 || ($state['projects'][0]['id'] ?? null) !== $expectedEntityId) {
    throw new RuntimeException('Losing writer project leaked into saved payload.');
}
$entity = $pdo->query('SELECT entity_id, entity_type, display_name, payload_json, payload_hash FROM entities WHERE workspace_id=1')->fetchAll(PDO::FETCH_ASSOC);
if (count($entity) !== 1 || $entity[0]['entity_id'] !== $expectedEntityId ||
    $entity[0]['entity_type'] !== 'project' || $entity[0]['display_name'] !== 'Winner project ' . $winner) {
    throw new RuntimeException('Winning project was not projected correctly.');
}
if (json_decode($entity[0]['payload_json'], true, 512, JSON_THROW_ON_ERROR) !== $state['projects'][0] ||
    hash('sha256', $entity[0]['payload_json']) !== $entity[0]['payload_hash']) {
    throw new RuntimeException('Projected payload or hash differs from committed state.');
}
$projection = $pdo->query('SELECT state_version, entity_count, relationship_count FROM workspace_domain_projection WHERE workspace_id=1')->fetch(PDO::FETCH_ASSOC);
if (!$projection || (int)$projection['state_version'] !== (int)$row['version']) {
    throw new RuntimeException('Domain projection version is inconsistent.');
}
$entityCount = (int)$pdo->query('SELECT COUNT(*) FROM entities WHERE workspace_id=1')->fetchColumn();
$relCount = (int)$pdo->query('SELECT COUNT(*) FROM relationships WHERE workspace_id=1')->fetchColumn();
if ((int)$projection['entity_count'] !== $entityCount || (int)$projection['relationship_count'] !== $relCount) {
    throw new RuntimeException('Domain projection counts are inconsistent.');
}
$other = $pdo->query('SELECT version, payload FROM workspace_states WHERE workspace_id=2')->fetch(PDO::FETCH_ASSOC);
if (!$other || (int)$other['version'] !== 1 || json_decode((string)$other['payload'], true, 512, JSON_THROW_ON_ERROR)['user']['name'] !== 'CI Tester') {
    throw new RuntimeException('Concurrent save changed another workspace.');
}
echo "PASS: committed winner, single version increment, matching projection and workspace isolation\n";

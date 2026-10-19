<?php
declare(strict_types=1);
if (getenv('NOLVYA_TEST_DB') !== 'nolvya_ci_test' || getenv('APP_ENV') !== 'testing' ||
    getenv('DB_DATABASE') !== 'nolvya_ci_test' || !in_array(getenv('DB_HOST'), ['127.0.0.1','localhost'], true)) exit(2);
$winner=$argv[1]??''; $version=$argv[2]??'';
if (!in_array($winner, ['A','R'], true) || !ctype_digit($version)) exit(2);
require_once __DIR__ . '/../app/Env.php';
require_once __DIR__ . '/../app/Database.php';
$pdo=Database::connection();
if ($pdo->query('SELECT DATABASE()')->fetchColumn() !== 'nolvya_ci_test') exit(2);
$row=$pdo->query('SELECT version,payload FROM workspace_states WHERE workspace_id=1')->fetch(PDO::FETCH_ASSOC);
if (!$row || (int)$row['version'] !== (int)$version+1) throw new RuntimeException('Version did not advance exactly once.');
$state=json_decode((string)$row['payload'],true,512,JSON_THROW_ON_ERROR);
$expectedName=$winner==='A'?'Concurrent A':'CI Tester';
if (($state['user']['name']??null)!==$expectedName) throw new RuntimeException('Race winner does not match committed payload.');
$entities=$pdo->query('SELECT entity_id,payload_json,payload_hash FROM entities WHERE workspace_id=1 ORDER BY entity_id')->fetchAll(PDO::FETCH_ASSOC);
$projects=$state['projects']??[];
if (count($entities)!==count($projects)) throw new RuntimeException('Project projection mismatch after race.');
$expectedIds=[];
foreach($projects as $project) $expectedIds[(string)$project['id']]=$project;
foreach($entities as $entity) {
    if (!isset($expectedIds[$entity['entity_id']])) throw new RuntimeException('Orphan or losing project projection.');
    if (json_decode($entity['payload_json'],true,512,JSON_THROW_ON_ERROR)!==$expectedIds[$entity['entity_id']] ||
        hash('sha256',$entity['payload_json'])!==$entity['payload_hash']) {
        throw new RuntimeException('Projection payload/hash mismatch after race.');
    }
}
$projection=$pdo->query('SELECT state_version,entity_count,relationship_count FROM workspace_domain_projection WHERE workspace_id=1')->fetch(PDO::FETCH_ASSOC);
if (!$projection || (int)$projection['state_version']!==(int)$row['version'] ||
    (int)$projection['entity_count']!==count($entities) ||
    (int)$projection['relationship_count']!==(int)$pdo->query('SELECT COUNT(*) FROM relationships WHERE workspace_id=1')->fetchColumn()) {
    throw new RuntimeException('Projection metadata mismatch after race.');
}
if ($winner==='R') {
    $q=$pdo->prepare('SELECT COUNT(*) FROM workspace_server_snapshots WHERE workspace_id=1 AND state_version=?');
    $q->execute([(int)$version]);
    if ((int)$q->fetchColumn()!==1) throw new RuntimeException('Restore did not back up overwritten state.');
}
echo "PASS: concurrent save/restore preserved winner, projections and restore backup\n";

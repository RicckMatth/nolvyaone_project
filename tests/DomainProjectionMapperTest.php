<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/DomainProjectionMapper.php';

$passCount = 0;
$failCount = 0;

function runTest(string $name, Closure $test): void {
    global $passCount, $failCount;
    try {
        $test();
        echo "PASS: $name\n";
        $passCount++;
    } catch (Throwable $e) {
        echo "FAIL: $name - " . $e->getMessage() . "\n";
        $failCount++;
    }
}

// 1. POSITION TEST & BASIC FLATTEN
runTest('position_and_flatten', function() {
    $state = [
        'tasks' => [
            ['id' => 't1', 'type' => 'task', 'name' => 'T1'],
            ['id' => 't2', 'type' => 'task', 'name' => 'T2']
        ]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if (count($entities) !== 2) throw new Exception("Expected 2 entities");
    if ($entities[0]['position'] !== 0) throw new Exception("Expected position 0");
    if ($entities[1]['position'] !== 1) throw new Exception("Expected position 1");
    if ($entities[0]['entity_id'] !== 't1') throw new Exception("Expected t1");
    if ($entities[0]['entity_type'] !== 'task') throw new Exception("Expected task");
});

// 2. DISPLAY NAME TEST
runTest('display_name', function() {
    $state = [
        'projects' => [['id' => 'p1', 'name' => 'My Project']],
        'documents' => [['id' => 'd1', 'title' => 'My Document']],
        'tasks' => [['id' => 't1']]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['display_name'] !== 'My Project') throw new Exception("Expected My Project");
    if ($entities[1]['display_name'] !== '') throw new Exception("Expected empty string");
    if ($entities[2]['display_name'] !== 'My Document') throw new Exception("Expected My Document");
});

// 3. ARCHIVED TEST
runTest('archived', function() {
    $state = [
        'files' => [
            ['id' => 'f1', 'archived' => true],
            ['id' => 'f2', 'archived' => false],
            ['id' => 'f3']
        ]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['archived'] !== 1) throw new Exception("Expected 1");
    if ($entities[1]['archived'] !== 0) throw new Exception("Expected 0");
    if ($entities[2]['archived'] !== 0) throw new Exception("Expected 0");
});

// 4. PAYLOAD TEST
runTest('payload_json', function() {
    $item = ['id' => 'p1', 'type' => 'person', 'name' => 'John', 'tags' => ['A', 'B']];
    $state = ['people' => [$item]];
    $entities = DomainProjectionMapper::entities($state);
    $decoded = json_decode($entities[0]['payload_json'], true);
    if ($decoded !== $item) throw new Exception("Payload mismatch");
});

// 5. HASH TEST
runTest('payload_hash', function() {
    $item1 = ['id' => 'p1', 'type' => 'person', 'name' => 'John'];
    $item2 = ['id' => 'p1', 'type' => 'person', 'name' => 'John'];
    $item3 = ['id' => 'p1', 'type' => 'person', 'name' => 'Jane'];
    
    $state = ['people' => [$item1, $item2, $item3]];
    $entities = DomainProjectionMapper::entities($state);
    
    if ($entities[0]['payload_hash'] !== $entities[1]['payload_hash']) throw new Exception("Hashes should match");
    if ($entities[0]['payload_hash'] === $entities[2]['payload_hash']) throw new Exception("Hashes should differ");
});

// 6. RELATIONSHIP TEST
runTest('relationships', function() {
    $state = [
        'relationships' => [
            ['id' => 'r1', 'source' => 's1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => '2026-10-03T02:00:00-03:00']
        ]
    ];
    $rels = DomainProjectionMapper::relationships($state);
    if (count($rels) !== 1) throw new Exception("Expected 1 rel");
    if ($rels[0]['relationship_id'] !== 'r1') throw new Exception("Expected r1");
    if ($rels[0]['source_entity_id'] !== 's1') throw new Exception("Expected s1");
    if ($rels[0]['target_entity_id'] !== 't1') throw new Exception("Expected t1");
    if ($rels[0]['relationship_type'] !== 'blocks') throw new Exception("Expected blocks");
    if ($rels[0]['position'] !== 0) throw new Exception("Expected 0");
    if ($rels[0]['created_at'] !== '2026-10-03 05:00:00.000') throw new Exception("Expected UTC datetime, got: " . $rels[0]['created_at']);
});

// 7. UTC TEST (Entity)
runTest('utc_conversion', function() {
    $state = [
        'decisions' => [
            ['id' => 'd1', 'createdAt' => '2026-10-03T02:00:00-03:00', 'updatedAt' => '2026-10-04T12:00:00Z']
        ]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['created_at'] !== '2026-10-03 05:00:00.000') throw new Exception("Expected 2026-10-03 05:00:00.000");
    if ($entities[0]['updated_at'] !== '2026-10-04 12:00:00.000') throw new Exception("Expected 2026-10-04 12:00:00.000");
});

// 8. ALL COLLECTIONS FLATTEN TEST
runTest('all_collections', function() {
    $state = [
        'projects' => [['id' => 'c1']],
        'tasks' => [['id' => 'c2']],
        'goals' => [['id' => 'c3']],
        'files' => [['id' => 'c4']],
        'people' => [['id' => 'c5']],
        'decisions' => [['id' => 'c6']],
        'ideas' => [['id' => 'c7']],
        'organizations' => [['id' => 'c8']],
        'documents' => [['id' => 'c9']],
        'calendar' => [['id' => 'c10']]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if (count($entities) !== 10) throw new Exception("Expected 10 entities");
    
    $types = array_column($entities, 'entity_type');
    sort($types);
    $expected = ['decision', 'document', 'event', 'file', 'goal', 'idea', 'organization', 'person', 'project', 'task'];
    if ($types !== $expected) throw new Exception("Types mismatch");
});

echo "\nTests Passed: $passCount\n";
echo "Tests Failed: $failCount\n";
if ($failCount > 0) exit(1);
exit(0);

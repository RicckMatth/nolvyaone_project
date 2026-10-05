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

// Helper para entity canônica mínima (agora com fields obrigatórios)
function createEntity(string $id, string $type, string $name = 'Test'): array {
    $e = [
        'id' => $id,
        'type' => $type,
        'name' => $name,
        'tags' => [],
        'status' => $type === 'task' ? 'Done' : 'active',
        'createdAt' => '2026-10-05T10:00:00Z',
        'updatedAt' => '2026-10-05T10:00:00Z'
    ];
    if ($type === 'goal') {
        $e['progress'] = 0;
    }
    return $e;
}

// 1. POSITION TEST & BASIC FLATTEN
runTest('position_and_flatten', function() {
    $state = [
        'tasks' => [
            createEntity('t1', 'task', 'T1'),
            createEntity('t2', 'task', 'T2')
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
    $p1 = createEntity('p1', 'project', 'My Project');
    $d1 = createEntity('d1', 'document');
    unset($d1['name']);
    $d1['title'] = 'My Document';
    $t1 = createEntity('t1', 'task');
    unset($t1['name']);
    
    $state = [
        'projects' => [$p1],
        'documents' => [$d1],
        'tasks' => [$t1]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['display_name'] !== 'My Project') throw new Exception("Expected My Project, got " . $entities[0]['display_name']);
    if ($entities[1]['display_name'] !== '') throw new Exception("Expected empty string");
    if ($entities[2]['display_name'] !== 'My Document') throw new Exception("Expected My Document");
});

// 3. ARCHIVED TEST
runTest('archived', function() {
    $f1 = createEntity('f1', 'file'); $f1['archived'] = true;
    $f2 = createEntity('f2', 'file'); $f2['archived'] = false;
    $f3 = createEntity('f3', 'file');
    
    $state = [
        'files' => [$f1, $f2, $f3]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['archived'] !== 1) throw new Exception("Expected 1");
    if ($entities[1]['archived'] !== 0) throw new Exception("Expected 0");
    if ($entities[2]['archived'] !== 0) throw new Exception("Expected 0");
});

// 4. PAYLOAD TEST
runTest('payload_json', function() {
    $item = createEntity('p1', 'person', 'John');
    $item['tags'] = ['A', 'B'];
    $state = ['people' => [$item]];
    $entities = DomainProjectionMapper::entities($state);
    $decoded = json_decode($entities[0]['payload_json'], true);
    if ($decoded !== $item) throw new Exception("Payload mismatch");
});

// 5. HASH TEST & DETERMINISM
runTest('payload_hash_and_determinism', function() {
    $item1 = createEntity('p1', 'person', 'John');
    $item2 = createEntity('p1', 'person', 'John');
    $item3 = createEntity('p1', 'person', 'Jane');
    
    $state1 = ['people' => [$item1]];
    $state2 = ['people' => [$item2]];
    $state3 = ['people' => [$item3]];
    
    $entities1 = DomainProjectionMapper::entities($state1);
    $entities2 = DomainProjectionMapper::entities($state2);
    $entities3 = DomainProjectionMapper::entities($state3);
    
    if ($entities1[0]['payload_hash'] !== $entities2[0]['payload_hash']) throw new Exception("Hashes should match for identical payloads");
    if ($entities1[0]['payload_hash'] === $entities3[0]['payload_hash']) throw new Exception("Hashes should differ for different payloads");
    
    if ($entities1 !== $entities2) throw new Exception("Mapper is not deterministic");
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

// 7. UTC TEST & BOUNDARIES
runTest('utc_conversion_and_boundaries', function() {
    $d1 = createEntity('d1', 'decision');
    $d1['createdAt'] = '2026-10-03T02:00:00-03:00';
    $d1['updatedAt'] = '2026-10-04T12:00:00Z';
    $state = [
        'decisions' => [$d1]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['created_at'] !== '2026-10-03 05:00:00.000') throw new Exception("Expected 2026-10-03 05:00:00.000");
    if ($entities[0]['updated_at'] !== '2026-10-04 12:00:00.000') throw new Exception("Expected 2026-10-04 12:00:00.000");
});

// 8. ALL COLLECTIONS FLATTEN TEST
runTest('all_collections', function() {
    $state = [
        'projects' => [createEntity('c1', 'project')],
        'tasks' => [createEntity('c2', 'task')],
        'goals' => [createEntity('c3', 'goal')],
        'files' => [createEntity('c4', 'file')],
        'people' => [createEntity('c5', 'person')],
        'decisions' => [createEntity('c6', 'decision')],
        'ideas' => [createEntity('c7', 'idea')],
        'organizations' => [createEntity('c8', 'organization')],
        'documents' => [createEntity('c9', 'document')],
        'calendar' => [createEntity('c10', 'event')]
    ];
    $entities = DomainProjectionMapper::entities($state);
    if (count($entities) !== 10) throw new Exception("Expected 10 entities");
    
    $types = array_column($entities, 'entity_type');
    sort($types);
    $expected = ['decision', 'document', 'event', 'file', 'goal', 'idea', 'organization', 'person', 'project', 'task'];
    if ($types !== $expected) throw new Exception("Types mismatch");
});

// 9. UNICODE ID
runTest('unicode_id', function() {
    $id = "áéíóú_🚀";
    $state = ['tasks' => [createEntity($id, 'task')]];
    $entities = DomainProjectionMapper::entities($state);
    if ($entities[0]['entity_id'] !== $id) throw new Exception("Unicode ID mismatch");
});

// 10. MISSING TIMESTAMP THROWS
runTest('missing_timestamp_throws', function() {
    $d1 = createEntity('d1', 'decision');
    unset($d1['createdAt']);
    $state = ['decisions' => [$d1]];
    
    $thrown = false;
    try {
        DomainProjectionMapper::entities($state);
    } catch (RuntimeException $e) {
        $thrown = true;
    }
    if (!$thrown) throw new Exception("Expected RuntimeException");
});

// 11. RELATIONSHIP MISSING CREATED AT THROWS
runTest('relationship_missing_created_at_throws', function() {
    $state = [
        'relationships' => [
            ['id' => 'r1', 'source' => 's1', 'target' => 't1', 'type' => 'blocks']
        ]
    ];
    
    $thrown = false;
    try {
        DomainProjectionMapper::relationships($state);
    } catch (RuntimeException $e) {
        $thrown = true;
    }
    if (!$thrown) throw new Exception("Expected RuntimeException");
});

// 12. INVALID TIMESTAMPS
$invalidTimestamps = [
    'not-a-date',
    'tomorrow',
    '2026-02-31T12:00:00Z',
    '2026-10-05 12:00:00',
    '2026-13-01T12:00:00Z',
    '2026-10-05T25:00:00Z',
    '2026-10-05T23:60:00Z',
    '2026-10-05T23:59:60Z'
];

foreach ($invalidTimestamps as $i => $ts) {
    runTest("invalid_timestamp_$i", function() use ($ts) {
        $d1 = createEntity('d1', 'decision');
        $d1['createdAt'] = $ts;
        $state = ['decisions' => [$d1]];
        $thrown = false;
        try {
            DomainProjectionMapper::entities($state);
        } catch (Throwable $e) {
            $thrown = true;
        }
        if (!$thrown) throw new Exception("Expected exception for $ts");
    });
}

// 13. VALID TIMESTAMPS
$validTimestamps = [
    '2026-10-05T12:00:00Z',
    '2026-10-05T12:00:00.123Z',
    '2026-10-05T12:00:00-03:00'
];

foreach ($validTimestamps as $i => $ts) {
    runTest("valid_timestamp_$i", function() use ($ts) {
        $d1 = createEntity('d1', 'decision');
        $d1['createdAt'] = $ts;
        $state = ['decisions' => [$d1]];
        $entities = DomainProjectionMapper::entities($state);
        if (count($entities) !== 1) throw new Exception("Failed mapping");
    });
}

// 14. RELATIONSHIP DUPLICATE ID THROWS
runTest('relationship_duplicate_id_throws', function() {
    $state = [
        'relationships' => [
            ['id' => 'same-id', 'source' => 's1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => '2026-10-03T02:00:00Z'],
            ['id' => 'same-id', 'source' => 't1', 'target' => 's1', 'type' => 'supports', 'createdAt' => '2026-10-03T02:00:00Z']
        ]
    ];
    $thrown = false;
    try {
        DomainProjectionMapper::relationships($state);
    } catch (RuntimeException $e) {
        $thrown = true;
    }
    if (!$thrown) throw new Exception("Expected RuntimeException for duplicate relationship ID");
});

echo "\nTests Completed: $passCount PASS, $failCount FAIL\n";
exit($failCount > 0 ? 1 : 0);

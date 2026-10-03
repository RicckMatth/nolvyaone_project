<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/WorkspaceValidator.php';

function buildValidState(): array {
    return [
        'schemaVersion' => 3,
        'user' => ['name' => 'Test User'],
        'settings' => ['theme' => 'dark'],
        'projects' => [],
        'tasks' => [],
        'goals' => [],
        'files' => [],
        'people' => [],
        'decisions' => [],
        'ideas' => [],
        'organizations' => [],
        'documents' => [],
        'calendar' => [],
        'constellations' => [],
        'relationships' => [],
        'events' => [],
        'flows' => [],
        'bills' => [],
        'recentlyViewed' => [],
        'insightRegistry' => [],
        'history' => [
            'baselineAt' => gmdate('c'),
            'baseline' => [],
            'changes' => []
        ]
    ];
}

$passCount = 0;
$failCount = 0;

function runTest(string $name, array $state, bool $expectException): void {
    global $passCount, $failCount;
    try {
        WorkspaceValidator::validate($state);
        if ($expectException) {
            echo "FAIL: $name - Expected exception but none was thrown.\n";
            $failCount++;
        } else {
            echo "PASS: $name\n";
            $passCount++;
        }
    } catch (WorkspaceValidationException $e) {
        if ($expectException) {
            echo "PASS: $name - Threw expected exception: " . $e->getMessage() . "\n";
            $passCount++;
        } else {
            echo "FAIL: $name - Unexpected exception: " . $e->getMessage() . "\n";
            $failCount++;
        }
    } catch (Throwable $e) {
        echo "FAIL: $name - Unexpected error: " . get_class($e) . " - " . $e->getMessage() . "\n";
        $failCount++;
    }
}

// TEST A: Valid schema 3
runTest('valid_schema3', buildValidState(), false);

// TEST B: Duplicate ID
$state = buildValidState();
$state['projects'][] = ['id' => 'dup_1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active'];
$state['tasks'][] = ['id' => 'dup_1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done'];
runTest('duplicate_id', $state, true);

// TEST C: Orphan Relationship
$state = buildValidState();
$state['relationships'][] = ['id' => 'r1', 'source' => 'non_existent_1', 'target' => 'non_existent_2', 'type' => 'depends_on'];
runTest('orphan_relationship', $state, true);

// TEST D: Invalid Task Project
$state = buildValidState();
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'project' => 'non_existent_project'];
runTest('invalid_task_project', $state, true);

// TEST E: Invalid Bill Currency
$state = buildValidState();
$state['bills'][] = ['id' => 'b1', 'type' => 'bill', 'name' => 'B1', 'tags' => [], 'status' => 'active', 'amount' => 10, 'currency' => 'BTC', 'recurrence' => 'none'];
runTest('invalid_bill_currency', $state, true);

// TEST F: Invalid History Sequence
$state = buildValidState();
$state['history']['changes'] = [
    ['sequence' => 1, 'entityId' => 'e1'],
    ['sequence' => 1, 'entityId' => 'e2']
];
runTest('invalid_history_sequence', $state, true);

echo "\nTests Completed: $passCount PASS, $failCount FAIL\n";
exit($failCount > 0 ? 1 : 0);

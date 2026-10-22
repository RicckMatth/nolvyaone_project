<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/WorkspaceValidator.php';

function buildValidState(): array {
    $domainKeys = ['projects', 'tasks', 'goals', 'files', 'people', 'decisions', 'ideas', 'organizations', 'documents', 'calendar', 'constellations', 'relationships', 'flows'];
    $baseline = [];
    foreach ($domainKeys as $dk) {
        $baseline[$dk] = [];
    }

    return [
        'schemaVersion' => 3,
        'user' => ['name' => 'Test User'],
        'settings' => ['collapsed' => false, 'reducedMotion' => false, 'theme' => 'Dark', 'accent' => 'Green', 'density' => 'Comfortable', 'language' => 'pt-BR', 'highContrast' => false],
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
            'baseline' => $baseline,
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

// TEST: valid canonical state
runTest('valid_schema3', buildValidState(), false);

// TEST: duplicate IDs
$state = buildValidState();
$state['projects'][] = ['id' => 'dup_1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 'dup_1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('duplicate_ids', $state, true);

// TEST: wrong collection type
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'task', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('wrong_collection_type', $state, true);

// TEST: invalid current schema
$state = buildValidState();
$state['schemaVersion'] = 4;
runTest('invalid_current_schema', $state, true);

// TEST: valid real UI bill
$state = buildValidState();
$state['bills'][] = [
    'id' => 'b1', 'title' => 'Netflix', 'amount' => 55.90, 'currency' => 'BRL', 'dueDate' => '2026-10-10', 
    'reminderDays' => 3, 'reminderTime' => '10:00', 'notify' => true, 'notes' => 'Subscription', 
    'recurrence' => 'monthly', 'paid' => false, 'paidAt' => null, 'createdAt' => gmdate('c'), 
    'updatedAt' => gmdate('c'), 'lastNotifiedDate' => null
];
runTest('valid_bill_from_ui', $state, false);

// TEST: invalid bill currency (fail test based on UI shape)
$state = buildValidState();
$state['bills'][] = [
    'id' => 'b1', 'title' => 'Netflix', 'amount' => 55.90, 'currency' => 'BTC', 'dueDate' => '2026-10-10', 
    'reminderDays' => 3, 'reminderTime' => '10:00', 'notify' => true, 'notes' => 'Subscription', 
    'recurrence' => 'monthly', 'paid' => false, 'paidAt' => null, 'createdAt' => gmdate('c'), 
    'updatedAt' => gmdate('c'), 'lastNotifiedDate' => null
];
runTest('invalid_bill_currency', $state, true);

// TEST: task project points to non-project
$state = buildValidState();
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c'), 'project' => 'non_existent'];
runTest('task_non_project', $state, true);

// TEST: task project points to person
$state = buildValidState();
$state['people'][] = ['id' => 'person_1', 'type' => 'person', 'name' => 'John', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c'), 'project' => 'person_1'];
runTest('task_project_to_person', $state, true);

// TEST: invalid relationship type
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'r1', 'source' => 'p1', 'target' => 't1', 'type' => 'invalid_type'];
runTest('invalid_relationship_type', $state, true);

// TEST: invalid event
$state = buildValidState();
$state['events'][] = ['id' => 'ev1', 'type' => 'user_login', 'description' => 'Login', 'importance' => 'invalid', 'timestamp' => gmdate('c')];
runTest('invalid_event', $state, true);

// TEST: invalid flow
$state = buildValidState();
$state['flows'][] = ['id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'invalid', 'enabled' => true];
runTest('invalid_flow', $state, true);

// TEST: missing history baseline
$state = buildValidState();
unset($state['history']['baseline']);
runTest('missing_history_baseline', $state, true);

// TEST: invalid baselineAt
$state = buildValidState();
$state['history']['baselineAt'] = 'not-a-date';
runTest('invalid_baselineAt', $state, true);

// TEST: sequence zero
$state = buildValidState();
$state['history']['changes'][] = ['sequence' => 0, 'eventType' => 'create', 'collection' => 'projects', 'entityId' => 'p1', 'after' => ['id' => 'p1']];
runTest('sequence_zero', $state, true);

// TEST: change without before/after
$state = buildValidState();
$state['history']['changes'][] = ['sequence' => 1, 'eventType' => 'delete', 'collection' => 'projects', 'entityId' => 'p1'];
runTest('change_without_before_after', $state, true);

// TEST: numeric string goal progress -> fail controlled
$state = buildValidState();
$state['goals'][] = ['id' => 'g1', 'type' => 'goal', 'name' => 'G1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c'), 'progress' => "50"];
runTest('numeric_string_goal_progress', $state, true);

// TEST: numeric string bill amount -> fail controlled
$state = buildValidState();
$state['bills'][] = [
    'id' => 'b1', 'title' => 'Netflix', 'amount' => "55.90", 'currency' => 'BRL', 'dueDate' => '2026-10-10', 
    'recurrence' => 'monthly', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')
];
runTest('numeric_string_bill_amount', $state, true);

// TEST: array timestamp -> fail controlled
$state = buildValidState();
$state['events'][] = ['id' => 'ev1', 'type' => 'user_login', 'description' => 'Login', 'importance' => 'Low', 'timestamp' => []];
runTest('array_timestamp', $state, true);

// TEST: invalid real date
$state = buildValidState();
$state['bills'][] = [
    'id' => 'b1', 'title' => 'Netflix', 'amount' => 55.90, 'currency' => 'BRL', 'dueDate' => '2026-99-99', 
    'recurrence' => 'monthly', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')
];
runTest('invalid_real_date', $state, true);

// TEST: invalid reminder time
$state = buildValidState();
$state['bills'][] = [
    'id' => 'b1', 'title' => 'Netflix', 'amount' => 55.90, 'currency' => 'BRL', 'dueDate' => '2026-10-10', 
    'reminderTime' => '25:90', 'recurrence' => 'monthly', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')
];
runTest('invalid_reminder_time', $state, true);

// TEST: history missing timestamp
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['history']['changes'][] = ['sequence' => 1, 'eventType' => 'create', 'collection' => 'projects', 'entityId' => 'p1', 'after' => $state['projects'][0]];
// Notice timestamp is missing
runTest('history_missing_timestamp', $state, true);

// TEST: invalid flow graph type
$state = buildValidState();
$state['flows'][] = ['id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true, 'graph' => 'invalid_string'];
runTest('invalid_flow_graph_type', $state, true);

// TEST: theme Black -> PASS
$state = buildValidState();
$state['settings']['theme'] = 'Black';
runTest('theme_Black', $state, false);

// TEST: theme Light is supported; unknown themes remain invalid
$state = buildValidState();
$state['settings']['theme'] = 'Light';
runTest('theme_Light', $state, false);
$state['settings']['theme'] = 'Unknown';
runTest('theme_Unknown', $state, true);

// TEST: language en -> PASS
$state = buildValidState();
$state['settings']['language'] = 'en';
runTest('language_en', $state, false);

// TEST: language en-US -> FAIL
$state = buildValidState();
$state['settings']['language'] = 'en-US';
runTest('language_en_US', $state, true);

// TEST: valid flowTemplate equivalent -> PASS
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n2', 'type' => 'condition', 'value' => 'Any', 'label' => 'Co', 'x' => 10, 'y' => 10],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'importance' => 'Low', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n2', 'port' => 'next'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'yes'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'no']
        ]
    ]
];
runTest('valid_flow_graph', $state, false);

// TEST: trigger value invalid -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'invalid_trigger_value', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [['source' => 'n1', 'target' => 'n3', 'port' => 'next']]
    ]
];
runTest('trigger_value_invalid', $state, true);

// TEST: condition value invalid -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n2', 'type' => 'condition', 'value' => 'invalid_cond', 'label' => 'Co', 'x' => 10, 'y' => 10],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n2', 'port' => 'next'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'yes'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'no']
        ]
    ]
];
runTest('condition_value_invalid', $state, true);

// TEST: action value invalid -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n3', 'type' => 'action', 'value' => 'invalid_act', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [['source' => 'n1', 'target' => 'n3', 'port' => 'next']]
    ]
];
runTest('action_value_invalid', $state, true);

// TEST: two triggers -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n1_b', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr2', 'x' => 0, 'y' => 0],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n3', 'port' => 'next'],
            ['source' => 'n1_b', 'target' => 'n3', 'port' => 'next']
        ]
    ]
];
runTest('two_triggers', $state, true);

// TEST: trigger wrong port -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [['source' => 'n1', 'target' => 'n3', 'port' => 'invalid_port']]
    ]
];
runTest('trigger_wrong_port', $state, true);

// TEST: condition missing no branch -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n2', 'type' => 'condition', 'value' => 'Any', 'label' => 'Co', 'x' => 10, 'y' => 10],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n2', 'port' => 'next'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'yes']
        ]
    ]
];
runTest('condition_missing_no_branch', $state, true);

// TEST: action outgoing edge -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20],
            ['id' => 'n4', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n3', 'port' => 'next'],
            ['source' => 'n3', 'target' => 'n4', 'port' => 'next']
        ]
    ]
];
runTest('action_outgoing_edge', $state, true);

// TEST: edge targets trigger -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n2', 'type' => 'condition', 'value' => 'Any', 'label' => 'Co', 'x' => 10, 'y' => 10],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n2', 'port' => 'next'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'yes'],
            ['source' => 'n2', 'target' => 'n1', 'port' => 'no']
        ]
    ]
];
runTest('edge_targets_trigger', $state, true);

// TEST: cycle -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n2', 'type' => 'condition', 'value' => 'Any', 'label' => 'Co', 'x' => 10, 'y' => 10],
            ['id' => 'n3', 'type' => 'condition', 'value' => 'Any', 'label' => 'Co2', 'x' => 10, 'y' => 10],
            ['id' => 'n4', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n2', 'port' => 'next'],
            ['source' => 'n2', 'target' => 'n3', 'port' => 'yes'],
            ['source' => 'n2', 'target' => 'n4', 'port' => 'no'],
            ['source' => 'n3', 'target' => 'n2', 'port' => 'yes'], // Cycle: n2 -> n3 -> n2
            ['source' => 'n3', 'target' => 'n4', 'port' => 'no']
        ]
    ]
];
runTest('cycle', $state, true);

// TEST: disconnected node -> FAIL
$state = buildValidState();
$state['flows'][] = [
    'id' => 'f1', 'name' => 'F1', 'trigger' => 'task_completed', 'condition' => 'Any', 'action' => 'pulse', 'enabled' => true,
    'graph' => [
        'nodes' => [
            ['id' => 'n1', 'type' => 'trigger', 'value' => 'task_completed', 'label' => 'Tr', 'x' => 0, 'y' => 0],
            ['id' => 'n2', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac', 'x' => 20, 'y' => 20],
            ['id' => 'n3', 'type' => 'action', 'value' => 'pulse', 'label' => 'Ac2', 'x' => 20, 'y' => 20]
        ],
        'edges' => [
            ['source' => 'n1', 'target' => 'n2', 'port' => 'next']
        ]
    ]
];
runTest('disconnected_node', $state, true);

// TEST: missing theme -> FAIL
$state = buildValidState();
unset($state['settings']['theme']);
runTest('missing_theme', $state, true);

// TEST: missing accent -> FAIL
$state = buildValidState();
unset($state['settings']['accent']);
runTest('missing_accent', $state, true);

// TEST: missing density -> FAIL
$state = buildValidState();
unset($state['settings']['density']);
runTest('missing_density', $state, true);

// TEST: missing language -> FAIL
$state = buildValidState();
unset($state['settings']['language']);
runTest('missing_language', $state, true);

// TEST: user.name="" -> PASS
$state = buildValidState();
$state['user']['name'] = "";
runTest('user_name_empty_string', $state, false);

// TEST: user.name=[] -> FAIL
$state = buildValidState();
$state['user']['name'] = [];
runTest('user_name_array', $state, true);

// TEST: user.name>60 -> FAIL
$state = buildValidState();
$state['user']['name'] = str_repeat("A", 61);
runTest('user_name_too_long', $state, true);

// TEST: ISO Z -> PASS
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12Z";
runTest('timestamp_iso_z', $state, false);

// TEST: ISO com milliseconds -> PASS
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12.123Z";
runTest('timestamp_iso_ms', $state, false);

// TEST: ISO offset -> PASS
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12+00:00";
runTest('timestamp_iso_offset', $state, false);

// TEST: "tomorrow" -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "tomorrow";
runTest('timestamp_tomorrow', $state, true);

// TEST: "abc" -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "abc";
runTest('timestamp_abc', $state, true);

// TEST: invalid semantic date (Feb 31) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-02-31T12:00:00Z";
runTest('timestamp_invalid_semantic_date_feb_31', $state, true);

// TEST: invalid semantic date (99-99) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-99-99T12:00:00Z";
runTest('timestamp_invalid_semantic_date_99_99', $state, true);

// TEST: invalid time (25:00:00) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T25:00:00Z";
runTest('timestamp_invalid_time_25_hours', $state, true);

// TEST: invalid time (23:99:00) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T23:99:00Z";
runTest('timestamp_invalid_time_99_minutes', $state, true);

// TEST: invalid time (23:59:99) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T23:59:99Z";
runTest('timestamp_invalid_time_99_seconds', $state, true);

// TEST: non ISO format (missing T) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03 04:19:12";
runTest('timestamp_missing_t', $state, true);

// TEST: ISO offset valid (+23:59) -> PASS
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12+23:59";
runTest('timestamp_iso_offset_plus_2359', $state, false);

// TEST: ISO offset valid (-23:59) -> PASS
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12-23:59";
runTest('timestamp_iso_offset_minus_2359', $state, false);

// TEST: ISO offset invalid (+24:00) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12+24:00";
runTest('timestamp_iso_offset_plus_2400', $state, true);

// TEST: ISO offset invalid (-24:00) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12-24:00";
runTest('timestamp_iso_offset_minus_2400', $state, true);

// TEST: ISO offset invalid (+23:60) -> FAIL
$state = buildValidState();
$state['history']['baselineAt'] = "2026-10-03T04:19:12+23:60";
runTest('timestamp_iso_offset_plus_2360', $state, true);

// TEST: ID limits
$state = buildValidState();
$id128 = str_repeat('a', 128);
$state['projects'][] = ['id' => $id128, 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('entity_id_128', $state, false);

$state = buildValidState();
$id129 = str_repeat('a', 129);
$state['projects'][] = ['id' => $id129, 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('entity_id_129', $state, true);

$state = buildValidState();
$unicodeId = str_repeat('🚀', 32); // 32 chars (128 bytes in UTF-8, but 32 mb_strlen) -> <= 128
$state['projects'][] = ['id' => $unicodeId, 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('unicode_entity_id', $state, false);

$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['relationships'][] = ['id' => str_repeat('a', 128), 'source' => 'p1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => gmdate('c')];
runTest('relationship_id_128', $state, false);

$state['relationships'][0]['id'] = str_repeat('a', 129);
runTest('relationship_id_129', $state, true);

// TEST: name limits
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => str_repeat('a', 255), 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('name_255', $state, false);

$state['projects'][0]['name'] = str_repeat('a', 256);
runTest('name_256', $state, true);

// TEST: status limits
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => str_repeat('a', 64), 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('status_64', $state, false);

$state['projects'][0]['status'] = str_repeat('a', 65);
runTest('status_65', $state, true);

// TEST: relationship createdAt
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'r1', 'source' => 'p1', 'target' => 't1', 'type' => 'blocks']; // Missing createdAt
runTest('relationship_missing_createdAt', $state, true);

$state['relationships'][0]['createdAt'] = 'invalid_date';
runTest('relationship_invalid_createdAt', $state, true);

$state['relationships'][0]['createdAt'] = gmdate('c');
runTest('relationship_valid_createdAt', $state, false);

// TEST: ID "0"
$state = buildValidState();
$state['projects'][] = ['id' => "0", 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('id_zero_string', $state, false);

// TEST: 129 Unicode code points
$state = buildValidState();
$unicodeId129 = str_repeat('🚀', 129); // 129 code points -> fail
$state['projects'][] = ['id' => $unicodeId129, 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
runTest('unicode_entity_id_129', $state, true);

// TEST: Same ID DIFFERENT SEMANTICS
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'same-id', 'source' => 'p1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'same-id', 'source' => 't1', 'target' => 'p1', 'type' => 'supports', 'createdAt' => gmdate('c')];
runTest('relationship_same_id_different_semantics', $state, true);

// TEST: DIFFERENT IDS SAME SEMANTICS
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'r1', 'source' => 'p1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'r2', 'source' => 'p1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => gmdate('c')];
runTest('relationship_different_ids_same_semantics', $state, true);

// TEST: VALID DIFFERENT RELATIONSHIPS
$state = buildValidState();
$state['projects'][] = ['id' => 'p1', 'type' => 'project', 'name' => 'P1', 'tags' => [], 'status' => 'active', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['tasks'][] = ['id' => 't1', 'type' => 'task', 'name' => 'T1', 'tags' => [], 'status' => 'Done', 'createdAt' => gmdate('c'), 'updatedAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'r1', 'source' => 'p1', 'target' => 't1', 'type' => 'blocks', 'createdAt' => gmdate('c')];
$state['relationships'][] = ['id' => 'r2', 'source' => 't1', 'target' => 'p1', 'type' => 'supports', 'createdAt' => gmdate('c')];
runTest('relationship_valid_different_relationships', $state, false);

echo "\nTests Completed: $passCount PASS, $failCount FAIL\n";
exit($failCount > 0 ? 1 : 0);


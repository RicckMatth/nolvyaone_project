<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Membership.php';
require_once dirname(__DIR__) . '/app/OneStudio.php';
function ensure(bool $condition, string $reason): void {
    if (!$condition) throw new RuntimeException($reason);
}
$state = [
    'projects' => [['id'=>'p1','name'=>'Plano Alpha','status'=>'In Progress'], ['id'=>'p2','name'=>'Plano Beta']],
    'tasks' => [
        ['id'=>'t1','project'=>'p1','status'=>'Done'],
        ['id'=>'t2','project'=>'p1','status'=>'Blocked'],
        ['id'=>'t3','project'=>'p1','status'=>'In Progress'],
        ['id'=>'t4','project'=>'p2','status'=>'Done'],
        ['id'=>'t5','project'=>'p2','status'=>'Planned','archived'=>true],
    ],
    'goals' => [['id'=>'g1','progress'=>50],['id'=>'g2','progress'=>100]],
    'relationships' => [['id'=>'r1']], 'constellations' => [['id'=>'c1']],
    'documents' => [['id'=>'d1']], 'flows' => [['id'=>'f1']]
];
$o = OneStudio::overview($state);
ensure($o['projects'] === 2 && $o['tasks'] === 4 && $o['done'] === 2, 'Active totals are wrong');
ensure($o['completion'] === 50 && $o['statuses']['Blocked'] === 1, 'Task metrics wrong');
ensure($o['goalProgress'] === 75, 'Goal averaging wrong');
ensure($o['projectSummary'][0]['name'] === 'Plano Alpha', 'Risk prioritization wrong');
$q = OneStudio::quests($state);
ensure($q['orbitUnlocked'] === true && $q['orbitProgress'] === 3, 'Orbit milestone check wrong');
ensure($q['earned'] <= $q['total'], 'Quest totals wrong');
$flow = OneStudio::flowPreview($state);
ensure($flow['configuredFlows'] === 1 && $flow['executed'] === false && $flow['mode'] === 'dry-run', 'Flow must be safe dry-run');
$guide = OneStudio::guidance($state);
ensure($guide['mode'] === 'rules' && $guide['externalAI'] === false, 'Must not claim to use AI');
ensure(count($guide['tips']) >= 1 && count($guide['tips']) <= 5, 'Invalid guidance');
ensure(count(OneStudio::templates()) >= 5, 'Template catalog incomplete');
ensure(OneStudio::templateRows('finance')[0][0] === 'Data', 'Finance template incorrect');
try {OneStudio::templateRows('nope');throw new RuntimeException('Expected invalid template to throw');}
catch (InvalidArgumentException $ok) {}
ensure(OneStudio::overview([])['tasks'] === 0, 'Empty state fallback');
echo "One Studio tests passed\n";

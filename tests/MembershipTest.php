<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Membership.php';
function check(bool $ok, string $message): void { if (!$ok) throw new RuntimeException($message); }
check(Membership::describe([])['level'] === 1, 'empty workspace');
$s = ['projects' => [['id' => 'p', 'name' => '=1+1']], 'tasks' => [], 'goals' => [['id' => 'g']], 'constellations' => [['id' => 'c']]];
check(Membership::describe($s)['level'] === 2, 'three milestones');
for ($i=0;$i<5;$i++) $s['tasks'][] = ['id' => (string)$i, 'project' => 'p', 'status' => $i<3?'Done':'Blocked'];
check(Membership::describe($s)['level'] === 2, 'conquistas nao liberam premium');
check(Membership::describe($s, true)['level'] === 3, 'convite premium libera nivel 3');
check(Membership::describe($s)['premium']['monthlyPrice'] === 25, 'preco transparente');
check(Membership::describe($s)['premium']['purchasesEnabled'] === false, 'checkout desabilitado');
check(!Membership::describe($s)['features']['export'], 'export premium bloqueado');
check(Membership::describe($s, true)['features']['export'], 'export premium permitido para convidado');
check(!Membership::describe($s)['features']['insights'], 'insights bloqueados sem convite');
check(Membership::describe($s, true)['features']['insights'], 'insights habilitados com convite');
check(Membership::insights($s)['blockedTasks'] === 2, 'analise de bloqueios');
$r=Membership::report($s);
check($r['projects'][0]['progress'] === 60 && $r['blocked'] === 2, 'report counts');
$s['tasks'][0]['archived'] = true;
check(Membership::describe($s)['level'] === 2, 'arquivar nao promove premium');
check(Membership::describe(['membership' => ['level' => 3]])['level'] === 1, 'client cannot set level');
check(Membership::csvCell("\t=HYPERLINK(1)")[0] === "'", 'CSV formula neutralized');
check(Membership::csvCell('Projeto normal') === 'Projeto normal', 'normal CSV cell');
echo "Membership tests passed\n";

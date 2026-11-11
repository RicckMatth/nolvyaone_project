<?php
declare(strict_types=1);
require_once __DIR__.'/enterprise_phase1_test.php';

$module['template'] = 'schedules';
$module['notifyOnUpdate'] = false;
$state = enterpriseTransition(enterpriseEmpty(), $context, ['action'=>'saveModule','module'=>$module], 100);
$moduleId = $state['modules'][0]['id'];
$input = ['action'=>'generateSchedule','moduleId'=>$moduleId,'employees'=>[$context['email']],
    'from'=>'2026-11-09','to'=>'2026-11-15','pattern'=>'5x2','start'=>'22:00',
    'minutes'=>480,'balance'=>30,'breaks'=>[['kind'=>'short','offset'=>120]],'stagger'=>0];
epDenied(fn()=>enterpriseTransition($state,$user,$input,200));
$invalid = $input;
$invalid['breaks'][] = ['kind'=>'meal','offset'=>125];
epDenied(fn()=>enterpriseTransition($state,$context,$invalid,200));
$state = enterpriseTransition($state,$context,$input,200);
epCheck(count($state['shifts'])===7 && count(array_filter($state['shifts'], fn($row)=>$row['kind']==='work'))===5,'Wrong shift cycle.');
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['shifts']===[],'Draft visible to employee.');
$publish = ['action'=>'publishSchedule','moduleId'=>$moduleId];
$state = enterpriseTransition($state,$context,$publish,300);
$published = enterpriseView($context,['version'=>2,'state'=>$state]);
epCheck(count($published['shifts'])===7 && count($published['notifications'])===1,'TI Admin published shifts or notice missing.');
$other = enterpriseView($it,['version'=>2,'state'=>$state]);
epCheck($other['shifts']===[] && $other['notifications']===[],'Private schedule or notice exposed.');
$shift = $published['shifts'][0];
$pause = $shift['breaks'][0];
epCheck($pause['start']===(new DateTimeImmutable('2026-11-10T00:00:00-03:00'))->getTimestamp()*1000,'Night shift pause date incorrect.');
$record = ['action'=>'startBreak','moduleId'=>$moduleId,'shiftId'=>$shift['id'],'breakId'=>$pause['id']];
epDenied(fn()=>enterpriseTransition($state,$it,$record,$pause['start']));
epDenied(fn()=>enterpriseTransition($state,$user,$record,$pause['start']-1));
epDenied(fn()=>enterpriseTransition($state,$user,$record,$pause['end']));
epCheck(enterpriseView($user,['version'=>2,'state'=>$state])['shifts']===[],'Published schedule leaked to user.');
epDenied(fn()=>enterpriseTransition($state,$user,$record,$pause['start']));
$state = enterpriseTransition($state,$context,$record,$pause['start']);
epDenied(fn()=>enterpriseTransition($state,$user,$record,$pause['start']+1));
$record['action']='endBreak';
$state = enterpriseTransition($state,$context,$record,$pause['end']+60000);
epCheck($state['shifts'][0]['breaks'][0]['endedAt']===$pause['end']+60000,'Actual break duration not saved.');
$state = enterpriseTransition($state,$context,$input,400);
epDenied(fn()=>enterpriseTransition($state,$context,$publish,500));
echo "Escalas, publicação privada, turnos noturnos e registros de pausa verificados.\n";

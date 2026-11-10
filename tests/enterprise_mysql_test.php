<?php
declare(strict_types=1);
// This runs exclusively against the disposable CI database established by team_access_test.
require_once __DIR__.'/team_access_test.php';
require_once dirname(__DIR__).'/app/Enterprise.php';
$ownerId=$ids[0];$managerId=$ids[1];$readerId=$ids[2];$outsiderId=$ids[3];
$before=teamAccount($pdo,$ownerId);
$m=['name'=>'Operação','status'=>'published','projectId'=>'project-team','permissions'=>['view'=>['user','it'],'edit'=>['it']],'notifyOnUpdate'=>true];
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>0,'action'=>'saveModule','module'=>$m]);
checkTeam($saved['version']===1,'Enterprise version missing.');
checkTeam(teamAccount($pdo,$ownerId)===$before,'Enterprise changed document payload or version.');
$moduleId=$saved['modules'][0]['id'];
try{enterpriseContext($pdo,$outsiderId,'ws-team');throw new RuntimeException('Outsider authorized.');}catch(DomainException $e){}
try{enterpriseSave($pdo,$readerId,'ws-team',['version'=>1,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'forged']);throw new RuntimeException('Reader edited.');}catch(DomainException $e){}
$saved=enterpriseSave($pdo,$managerId,'ws-team',['version'=>1,'action'=>'assignRole','email'=>'reader@example.test','role'=>'it']);
$saved=enterpriseSave($pdo,$readerId,'ws-team',['version'=>2,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'TI autorizado']);
checkTeam($saved['actor']['role']==='it'&&$saved['modules'][0]['content']==='TI autorizado','IT failed to edit permitted content.');
try{enterpriseSave($pdo,$ownerId,'ws-team',['version'=>2,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'stale']);throw new RuntimeException('Stale overwrite accepted.');}catch(DomainException $e){checkTeam($e->getMessage()==='VERSION_CONFLICT','Unexpected stale error.');}
$ownerContext=enterpriseContext($pdo,$ownerId,'ws-team');
checkTeam(enterpriseLoad($pdo,$ownerContext)['version']===3,'Denied request changed version.');
$nid=$saved['notifications'][0]['id'];
$saved=enterpriseSave($pdo,$readerId,'ws-team',['version'=>3,'action'=>'markRead','ids'=>[$nid]]);
checkTeam($saved['notifications'][0]['readAt']!==null,'Receipt not persisted.');
checkTeam(teamAccount($pdo,$ownerId)===$before,'Enterprise changed existing documents.');
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>4,'action'=>'archiveModule','moduleId'=>$moduleId]);
checkTeam($saved['modules']===[],'Archived module still visible.');
echo "Enterprise isolated MySQL persistence and conflict protection passed.\n";

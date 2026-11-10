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
require_once dirname(__DIR__).'/app/EnterpriseAttachment.php';
$m['template']='helpdesk';$m['name']='Suporte técnico';
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>$saved['version'],'action'=>'saveModule','module'=>$m]);
$mid=$saved['modules'][0]['id'];
$saved=enterpriseSave($pdo,$readerId,'ws-team',['version'=>$saved['version'],'action'=>'createTicket','moduleId'=>$mid,'projectId'=>'project-team','title'=>'Rede indisponível','station'=>'PA-001','description'=>'Sem rede','category'=>'network','urgency'=>'high']);
$tid=$saved['tickets'][0]['id'];
$png=base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9U0AAAAASUVORK5CYII=');
$saved=enterpriseAttach($pdo,$readerId,'ws-team',['version'=>$saved['version'],'ticketId'=>$tid],$png);
checkTeam(count($saved['tickets'][0]['attachments'])===1,'Attachment metadata not saved.');
$file=$saved['tickets'][0]['attachments'][0];
$q=$pdo->prepare('SELECT payload FROM enterprise_attachments WHERE id=?');$q->execute([$file['id']]);checkTeam($q->fetchColumn()===$png,'Private attachment bytes changed.');
$saved=enterpriseSave($pdo,$managerId,'ws-team',['version'=>$saved['version'],'action'=>'updateTicket','moduleId'=>$mid,'ticketId'=>$tid,'status'=>'resolved','assignee'=>'reader@example.test','message'=>'Conectividade restaurada']);
checkTeam($saved['tickets'][0]['resolvedAt']!==null,'Resolution missing.');
$saved=enterpriseSave($pdo,$readerId,'ws-team',['version'=>$saved['version'],'action'=>'saveSnippet','moduleId'=>$mid,'title'=>'Diagnóstico','language'=>'bash','description'=>'Checar rede','code'=>'ip route']);
checkTeam($saved['snippets'][0]['code']==='ip route','Snippet not persisted.');
checkTeam(teamAccount($pdo,$ownerId)===$before,'Helpdesk changed document payload or version.');
echo "Helpdesk MySQL tickets, resolution, private print and snippets passed.\n";

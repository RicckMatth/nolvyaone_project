<?php
declare(strict_types=1);
require_once __DIR__.'/team_access_test.php';
require_once dirname(__DIR__).'/app/Enterprise.php';
require_once dirname(__DIR__).'/app/EnterpriseAttachment.php';
// This environment override only affects this disposable PHP test process.
putenv('NOLVYA_TI_ADMIN_EMAIL_SHA256='.hash('sha256','owner@example.test'));
$ownerId=$ids[0];$managerId=$ids[1];$readerId=$ids[2];$outsiderId=$ids[3];
$before=teamAccount($pdo,$ownerId);
$m=['name'=>'Operação','status'=>'published','projectId'=>'project-team','permissions'=>['view'=>['user','it'],'edit'=>['it']],'notifyOnUpdate'=>true];
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>0,'action'=>'saveModule','module'=>$m]);
checkTeam($saved['version']===1&&$saved['actor']['role']==='ti_admin','Primary TI Admin was not authenticated.');
checkTeam(teamAccount($pdo,$ownerId)===$before,'Enterprise changed document payload or version.');
$moduleId=$saved['modules'][0]['id'];
$ownerContext=enterpriseContext($pdo,$ownerId,'ws-team');
checkTeam(enterpriseView(enterpriseContext($pdo,$managerId,'ws-team'),enterpriseLoad($pdo,$ownerContext))['modules']===[],'Manager saw TI Admin module.');
checkTeam(enterpriseView(enterpriseContext($pdo,$readerId,'ws-team'),enterpriseLoad($pdo,$ownerContext))['modules']===[],'Reader saw TI Admin module.');
try{enterpriseContext($pdo,$outsiderId,'ws-team');throw new RuntimeException('Outsider authorized.');}catch(DomainException $e){}
foreach([$managerId,$readerId] as $id){
 try{enterpriseSave($pdo,$id,'ws-team',['version'=>1,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'forged']);throw new RuntimeException('Non admin edited.');}catch(DomainException $e){}
}
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>1,'action'=>'assignRole','email'=>'manager@example.test','role'=>'ti_admin']);
$adminContext=enterpriseContext($pdo,$managerId,'ws-team');
checkTeam(enterpriseRole($adminContext,enterpriseLoad($pdo,$adminContext)['state'])==='ti_admin','Delegated TI Admin assignment failed.');
$saved=enterpriseSave($pdo,$managerId,'ws-team',['version'=>2,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'TI Admin autorizado']);
checkTeam($saved['modules'][0]['content']==='TI Admin autorizado','Assigned TI Admin could not edit module.');
try{enterpriseSave($pdo,$ownerId,'ws-team',['version'=>2,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'stale']);throw new RuntimeException('Stale overwrite accepted.');}catch(DomainException $e){checkTeam($e->getMessage()==='VERSION_CONFLICT','Unexpected stale error.');}
checkTeam(enterpriseLoad($pdo,$ownerContext)['version']===3,'Denied request changed version.');
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>3,'action'=>'assignRole','email'=>'manager@example.test','role'=>'user']);
checkTeam(enterpriseView(enterpriseContext($pdo,$managerId,'ws-team'),enterpriseLoad($pdo,$ownerContext))['modules']===[],'Revoked TI Admin still sees modules.');
try{enterpriseSave($pdo,$managerId,'ws-team',['version'=>4,'action'=>'saveContent','moduleId'=>$moduleId,'content'=>'forged']);throw new RuntimeException('Revoked admin edited.');}catch(DomainException $e){}
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>4,'action'=>'archiveModule','moduleId'=>$moduleId]);
checkTeam($saved['modules']===[],'Archived module still visible.');
echo "Enterprise isolated MySQL TI Admin RBAC and conflict protection passed.\n";

$m['template']='helpdesk';$m['name']='Suporte técnico';
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>$saved['version'],'action'=>'saveModule','module'=>$m]);
$mid=$saved['modules'][0]['id'];
try{enterpriseSave($pdo,$readerId,'ws-team',['version'=>$saved['version'],'action'=>'createTicket','moduleId'=>$mid,'projectId'=>'project-team','title'=>'Bloqueado','station'=>'PA-001','description'=>'Teste','category'=>'network','urgency'=>'high']);throw new RuntimeException('Reader ticket allowed.');}catch(DomainException $e){}
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>$saved['version'],'action'=>'createTicket','moduleId'=>$mid,'projectId'=>'project-team','title'=>'Rede indisponível','station'=>'PA-001','description'=>'Sem rede','category'=>'network','urgency'=>'high']);
$tid=$saved['tickets'][0]['id'];
$png=base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9U0AAAAASUVORK5CYII=');
$saved=enterpriseAttach($pdo,$ownerId,'ws-team',['version'=>$saved['version'],'ticketId'=>$tid],$png);
checkTeam(count($saved['tickets'][0]['attachments'])===1,'Attachment metadata not saved.');
$file=$saved['tickets'][0]['attachments'][0];$q=$pdo->prepare('SELECT payload FROM enterprise_attachments WHERE id=?');$q->execute([$file['id']]);checkTeam($q->fetchColumn()===$png,'Private attachment bytes changed.');
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>$saved['version'],'action'=>'updateTicket','moduleId'=>$mid,'ticketId'=>$tid,'status'=>'resolved','assignee'=>'manager@example.test','message'=>'Conectividade restaurada']);
checkTeam($saved['tickets'][0]['resolvedAt']!==null,'Resolution missing.');
$saved=enterpriseSave($pdo,$ownerId,'ws-team',['version'=>$saved['version'],'action'=>'saveSnippet','moduleId'=>$mid,'title'=>'Diagnóstico','language'=>'bash','description'=>'Checar rede','code'=>'ip route']);
checkTeam($saved['snippets'][0]['code']==='ip route','Snippet not persisted.');
checkTeam(teamAccount($pdo,$ownerId)===$before,'Helpdesk changed documents.');
echo "TI Admin MySQL tickets, private attachment and snippets passed.\n";

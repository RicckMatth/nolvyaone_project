<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Enterprise.php';
function epCheck(bool $condition,string $message): void {if(!$condition)throw new RuntimeException($message);}
function epDenied(callable $action): void {try{$action();}catch(DomainException|InvalidArgumentException $e){return;}throw new RuntimeException('Action should have been denied.');}

$context=['uid'=>1,'owner'=>1,'email'=>'owner@example.test','baseRole'=>'manager','tiAdmin'=>true,'workspaceId'=>'workspace-test',
    'members'=>['owner@example.test'=>'manager','it@example.test'=>'reader','user@example.test'=>'reader'],
    'projects'=>[['id'=>'project-test','workspaceId'=>'workspace-test']]];
$module=['name'=>'Procedimentos','template'=>'custom','projectId'=>'project-test','icon'=>'🧩','color'=>'#9c8bff','description'=>'Equipe',
    'status'=>'published','permissions'=>['view'=>['user','it','manager'],'edit'=>['it','manager']],'notifyOnUpdate'=>true];
$state=enterpriseTransition(enterpriseEmpty(),$context,['action'=>'saveModule','module'=>$module],100);
$mid=$state['modules'][0]['id'];
epCheck(count($state['notifications'])===1,'Publication must notify.');
epCheck(enterpriseRole($context,$state)==='ti_admin','Primary admin role not applied.');
epCheck($state['modules'][0]['permissions']===['view'=>['ti_admin'],'edit'=>['ti_admin']],'Server did not enforce exclusive module visibility.');

$user=$context;$user['email']='user@example.test';$user['baseRole']='user';$user['tiAdmin']=false;
$it=$user;$it['email']='it@example.test';
$gestor=$context;$gestor['tiAdmin']=false;
foreach([$user,$it,$gestor] as $blocked){
    epCheck(enterpriseView($blocked,['version'=>1,'state'=>$state])['modules']===[],'Module leaked to non TI Admin.');
    epCheck(enterpriseView($blocked,['version'=>1,'state'=>$state])['notifications']===[],'Notification leaked.');
    epCheck(enterpriseView($blocked,['version'=>1,'state'=>$state])['members']===[],'Member roles leaked.');
    epDenied(fn()=>enterpriseTransition($state,$blocked,['action'=>'saveModule','module'=>$module]));
    epDenied(fn()=>enterpriseTransition($state,$blocked,['action'=>'saveContent','moduleId'=>$mid,'content'=>'forged','role'=>'ti_admin']));
    epDenied(fn()=>enterpriseTransition($state,$blocked,['action'=>'markRead','ids'=>[]]));
}
$state=enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'it@example.test','role'=>'it']);
epCheck(enterpriseRole($it,$state)==='it','IT standard profile must remain non-admin.');
epDenied(fn()=>enterpriseTransition($state,$it,['action'=>'saveContent','moduleId'=>$mid,'content'=>'blocked']));
epDenied(fn()=>enterpriseTransition($state,$it,['action'=>'archiveModule','moduleId'=>$mid]));
$state=enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'user@example.test','role'=>'ti_admin']);
epCheck(enterpriseRole($user,$state)==='ti_admin','Server-issued TI Admin elevation not applied.');
epCheck(count(enterpriseView($user,['version'=>1,'state'=>$state])['modules'])===1,'Approved TI Admin cannot see module.');
$state=enterpriseTransition($state,$user,['action'=>'saveContent','moduleId'=>$mid,'content'=>'<script>alert(1)</script>'],200);
epCheck($state['modules'][0]['content']==='<script>alert(1)</script>','Admin edit did not preserve escaped renderer input.');
$state=enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'user@example.test','role'=>'user']);
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['modules']===[],'Revoked admin continued to see module.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'saveContent','moduleId'=>$mid,'content'=>'forged']));
epCheck(enterpriseView($context,['version'=>1,'state'=>$state])['modules'][0]['content']==='<script>alert(1)</script>','Admin lost content.');
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'outside@example.test','role'=>'ti_admin']));
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'owner@example.test','role'=>'user']));
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'user@example.test','role'=>'manager']));

$hidden=$module;$hidden['status']='hidden';
$state=enterpriseTransition($state,$context,['action'=>'saveModule','moduleId'=>$mid,'module'=>$hidden]);
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['modules']===[],'Hidden module exposed to user.');
epCheck(count(enterpriseView($context,['version'=>1,'state'=>$state])['modules'])===1,'Admin cannot view hidden module.');
$invalid=$module;$invalid['permissions']['edit'][]='invalid-role';epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$invalid]));
$invalid=$module;$invalid['projectId']='outside-project';epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$invalid]));
$invalid=$module;$invalid['template']='future';epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$invalid]));
$state=enterpriseTransition($state,$context,['action'=>'archiveModule','moduleId'=>$mid]);
epCheck($state['modules'][0]['status']==='archived'&&$state['modules'][0]['content']!=='','Archive lost content.');
echo "TI Admin RBAC and module persistence passed.\n";

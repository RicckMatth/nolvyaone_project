<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Enterprise.php';
function epCheck(bool $condition,string $message): void {if(!$condition)throw new RuntimeException($message);}
function epDenied(callable $action): void {try{$action();}catch(DomainException|InvalidArgumentException $e){return;}throw new RuntimeException('Action should have been denied.');}
$context=['uid'=>1,'owner'=>1,'email'=>'owner@example.test','baseRole'=>'manager','workspaceId'=>'workspace-test',
    'members'=>['owner@example.test'=>'manager','it@example.test'=>'reader','user@example.test'=>'reader'],
    'projects'=>[['id'=>'project-test','workspaceId'=>'workspace-test']]];
$module=['name'=>'Procedimentos','template'=>'custom','projectId'=>'project-test','icon'=>'🧩','color'=>'#9c8bff','description'=>'Equipe',
    'status'=>'published','permissions'=>['view'=>['user','it','manager'],'edit'=>['it','manager']],'notifyOnUpdate'=>true];
$state=enterpriseTransition(enterpriseEmpty(),$context,['action'=>'saveModule','module'=>$module],100);
$mid=$state['modules'][0]['id'];
epCheck(count($state['notifications'])===1,'Publication must notify.');
$user=$context;$user['email']='user@example.test';$user['baseRole']='user';
$it=$user;$it['email']='it@example.test';
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'saveModule','module'=>$module]));
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'saveContent','moduleId'=>$mid,'content'=>'forged','role'=>'manager']));
epDenied(fn()=>enterpriseTransition($state,$it,['action'=>'saveContent','moduleId'=>$mid,'content'=>'forged']));
$state=enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'it@example.test','role'=>'it']);
epCheck(enterpriseRole($it,$state)==='it','IT assignment must take effect.');
$state=enterpriseTransition($state,$it,['action'=>'saveContent','moduleId'=>$mid,'content'=>'<script>alert(1)</script>'],200);
epCheck($state['modules'][0]['content']==='<script>alert(1)</script>','Text must be preserved, escaped by renderer.');
epCheck(count($state['notifications'])===2,'Content update must notify.');
epDenied(fn()=>enterpriseTransition($state,$it,['action'=>'archiveModule','moduleId'=>$mid]));
epDenied(fn()=>enterpriseTransition($state,$it,['action'=>'assignRole','email'=>'user@example.test','role'=>'it']));
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'user@example.test','role'=>'manager']));
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'assignRole','email'=>'outside@example.test','role'=>'it']));
$state=enterpriseTransition($state,$user,['action'=>'markRead','ids'=>[$state['notifications'][0]['id']]],300);
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['notifications'][1]['readAt']===300,'User receipt missing.');
epCheck(enterpriseView($it,['version'=>1,'state'=>$state])['notifications'][1]['readAt']===null,'Receipt leaked across accounts.');
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['members']===[],'Role management leaked.');
$hidden=$module;$hidden['status']='hidden';
$state=enterpriseTransition($state,$context,['action'=>'saveModule','moduleId'=>$mid,'module'=>$hidden]);
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['modules']===[],'Hidden module exposed.');
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['notifications']===[],'Hidden notification exposed.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'markRead','ids'=>[$state['notifications'][0]['id']]]));
$invalid=$module;$invalid['permissions']['edit'][]='user';epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$invalid]));
$invalid=$module;$invalid['projectId']='outside-project';epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$invalid]));
$invalid=$module;$invalid['template']='operations';epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$invalid]));
$state=enterpriseTransition($state,$context,['action'=>'archiveModule','moduleId'=>$mid]);
epCheck($state['modules'][0]['status']==='archived'&&$state['modules'][0]['content']!=='','Archive lost content.');
echo "Enterprise phase 1 authorization and transitions passed.\n";


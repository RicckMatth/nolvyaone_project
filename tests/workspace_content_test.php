<?php
declare(strict_types=1);
require_once __DIR__.'/enterprise_phase1_test.php';
$state=enterpriseTransition(enterpriseEmpty(),$context,['action'=>'saveModule','module'=>$module],100);
$mid=$state['modules'][0]['id'];
$save=['action'=>'saveBlocks','moduleId'=>$mid,'layout'=>'cards','blocks'=>[['type'=>'text','text'=>'Preservar conteúdo','url'=>'']]];
epDenied(fn()=>enterpriseTransition($state,$user,$save,200));
$state=enterpriseTransition($state,$context,$save,200);
epCheck($state['modules'][0]['blocks'][0]['text']==='Preservar conteúdo','Blocks not saved.');
$bad=$save;$bad['blocks'][0]=['type'=>'links','text'=>'unsafe','url'=>'javascript:alert(1)'];
epDenied(fn()=>enterpriseTransition($state,$context,$bad,210));
$state=enterpriseTransition($state,$context,['action'=>'saveModule','moduleId'=>$mid,'module'=>$module],220);
epCheck($state['modules'][0]['blocks'][0]['text']==='Preservar conteúdo','Configuration erased blocks.');
$chat=$module;$chat['template']='chat';
$state=enterpriseTransition($state,$context,['action'=>'saveModule','module'=>$chat],300);
$cid=$state['modules'][1]['id'];
$state=enterpriseTransition($state,$user,['action'=>'sendChatMessage','moduleId'=>$cid,'body'=>'Olá','sender'=>'forged'],400);
epCheck($state['chatMessages'][0]['sender']===$user['email'],'Spoofed chat author.');
epCheck(count(enterpriseView($user,['version'=>1,'state'=>$state])['chatMessages'])===1,'Chat not visible.');
$chat['status']='hidden';$state=enterpriseTransition($state,$context,['action'=>'saveModule','moduleId'=>$cid,'module'=>$chat],500);
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['chatMessages']===[],'Hidden chat leaked.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'sendChatMessage','moduleId'=>$cid,'body'=>'blocked'],600));
echo "Workspace blocks and chat authorization passed.\n";


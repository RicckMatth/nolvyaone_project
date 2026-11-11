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
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'sendChatMessage','moduleId'=>$cid,'body'=>'Olá','sender'=>'forged'],400));
$state=enterpriseTransition($state,$context,['action'=>'sendChatMessage','moduleId'=>$cid,'body'=>'Olá','sender'=>'forged'],400);
epCheck($state['chatMessages'][0]['sender']===$context['email'],'Spoofed chat author.');
epCheck(count(enterpriseView($context,['version'=>1,'state'=>$state])['chatMessages'])===1,'TI Admin chat not visible.');
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['chatMessages']===[],'Chat leaked to user.');
$chat['status']='hidden';$state=enterpriseTransition($state,$context,['action'=>'saveModule','moduleId'=>$cid,'module'=>$chat],500);
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['chatMessages']===[],'Hidden chat leaked.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'sendChatMessage','moduleId'=>$cid,'body'=>'blocked'],600));

$bento=[
 ['type'=>'kpi','text'=>'','url'=>'','colSpan'=>4,'tone'=>'purple','title'=>'SLA','value'=>'98%','subtitle'=>'Indicador manual'],
 ['type'=>'table','text'=>'','url'=>'','colSpan'=>6,'tone'=>'indigo','title'=>'Tabela','columns'=>['Código','Status'],'rows'=>[['OP-1','Ativo']]],
 ['type'=>'shortcuts','text'=>'','url'=>'','colSpan'=>4,'tone'=>'emerald','title'=>'Atalhos','links'=>[['label'=>'Ir ao módulo','moduleId'=>$mid]]],
 ['type'=>'checklist','text'=>'','url'=>'','colSpan'=>6,'tone'=>'rose','items'=>[['text'=>'Verificar documentação','done'=>true]]],
 ['type'=>'code','text'=>'print(1)','url'=>'','colSpan'=>6,'tone'=>'cyan','title'=>'Script']
];
$state=enterpriseTransition($state,$context,['action'=>'saveBlocks','moduleId'=>$mid,'layout'=>'bento','blocks'=>$bento],700);
epCheck($state['modules'][0]['layout']==='bento','Bento layout not saved.');
epCheck(count($state['modules'][0]['blocks'])===5,'Widgets not saved.');
epCheck($state['modules'][0]['blocks'][1]['rows'][0][0]==='OP-1','Table row lost.');
epCheck($state['modules'][0]['blocks'][3]['items'][0]['done']===true,'Checklist status lost.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'saveBlocks','moduleId'=>$mid,'layout'=>'bento','blocks'=>$bento],710));
$bad=$bento;$bad[0]['colSpan']=5;
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveBlocks','moduleId'=>$mid,'layout'=>'bento','blocks'=>$bad],720));
$bad=$bento;$bad[1]['rows']=[['A','B','C']];
epDenied(fn()=>enterpriseTransition($state,$context,['action'=>'saveBlocks','moduleId'=>$mid,'layout'=>'bento','blocks'=>$bad],730));

echo "Workspace blocks and chat authorization passed.\n";


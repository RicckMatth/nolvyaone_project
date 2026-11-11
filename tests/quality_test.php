<?php
declare(strict_types=1);
require_once __DIR__.'/enterprise_phase1_test.php';
$quality=$module;$quality['template']='quality';$quality['permissions']['edit']=['manager'];
$state=enterpriseTransition(enterpriseEmpty(),$context,['action'=>'saveModule','module'=>$quality],100);
$mid=$state['modules'][0]['id'];
$input=['action'=>'saveQualityReview','moduleId'=>$mid,'employee'=>$user['email'],'subject'=>'Atendimento 42',
    'items'=>[['label'=>'Saudação','weight'=>1,'compliant'=>true,'note'=>''],['label'=>'Procedimento','weight'=>3,'compliant'=>false,'note'=>'Etapa omitida']],
    'feedback'=>'Revisar o fluxo.','actionPlan'=>'Retomar treinamento.'];
epDenied(fn()=>enterpriseTransition($state,$user,$input,200));
$state=enterpriseTransition($state,$context,$input,200);$id=$state['qualityReviews'][0]['id'];
epCheck($state['qualityReviews'][0]['score']===25,'Weighted score incorrect.');
epCheck(enterpriseView($user,['version'=>1,'state'=>$state])['qualityReviews']===[],'Draft leaked.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'publishQualityReview','moduleId'=>$mid,'reviewId'=>$id],300));
$state=enterpriseTransition($state,$context,['action'=>'publishQualityReview','moduleId'=>$mid,'reviewId'=>$id],300);
epCheck(count(enterpriseView($context,['version'=>2,'state'=>$state])['qualityReviews'])===1,'TI Admin cannot see feedback.');
epCheck(enterpriseView($user,['version'=>2,'state'=>$state])['qualityReviews']===[],'Feedback leaked to user.');
epCheck(enterpriseView($it,['version'=>2,'state'=>$state])['qualityReviews']===[],'Feedback leaked to colleague.');
epDenied(fn()=>enterpriseTransition($state,$it,['action'=>'acknowledgeQualityReview','moduleId'=>$mid,'reviewId'=>$id],400));
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'acknowledgeQualityReview','moduleId'=>$mid,'reviewId'=>$id,'response'=>'Ciente.'],350));
$state=enterpriseTransition($state,$context,['action'=>'assignRole','email'=>$user['email'],'role'=>'ti_admin'],360);
$state=enterpriseTransition($state,$user,['action'=>'acknowledgeQualityReview','moduleId'=>$mid,'reviewId'=>$id,'response'=>'Ciente.'],400);
epCheck($state['qualityReviews'][0]['acknowledgedBy']===$user['email'] && $state['qualityReviews'][0]['acknowledgedAt']===400,'Signed receipt incorrect.');
epDenied(fn()=>enterpriseTransition($state,$user,['action'=>'acknowledgeQualityReview','moduleId'=>$mid,'reviewId'=>$id],500));
$state=enterpriseTransition($state,$context,['action'=>'assignRole','email'=>$user['email'],'role'=>'user'],510);
epCheck(enterpriseView($user,['version'=>2,'state'=>$state])['qualityReviews']===[],'Revoked admin sees reviews.');
epDenied(fn()=>enterpriseTransition($state,$context,$input+['reviewId'=>$id],500));
echo "Quality score, privacy, publication and acknowledgement passed.\n";


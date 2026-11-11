<?php
declare(strict_types=1);

const QUALITY_ACTIONS = ['saveQualityReview','publishQualityReview','acknowledgeQualityReview'];

function qualityView(array $state,array $modules,array $context,string $role): array {
    $visible=array_column($modules,null,'id');$reviews=[];
    foreach($state['qualityReviews']??[] as $review) {
        $module=$visible[$review['moduleId']]??null;
        if(!$module || $module['template']!=='quality')continue;
        if(in_array($role,['manager','ti_admin'],true))$reviews[]=$review;
        elseif($module['status']==='published' && $review['status']==='published' && $review['employee']===$context['email'])$reviews[]=$review;
    }
    return ['qualityReviews'=>$reviews];
}

function qualityTransition(array $state,array $context,array $input,int $now): array {
    $module=helpdeskModule($state,validId($input['moduleId']??null));
    $role=enterpriseRole($context,$state);
    if(!$module || $module['template']!=='quality' || $module['status']==='archived' || !enterpriseAllowed($module,$role,'view') ||
        ($module['projectId']!==null && !in_array($module['projectId'],array_column($context['projects'],'id'),true)))throw new DomainException('Módulo de qualidade indisponível.');
    $state['qualityReviews']??=[];
    $index=null;
    foreach($state['qualityReviews'] as $i=>$row)if($row['id']===($input['reviewId']??null) && $row['moduleId']===$module['id']){$index=$i;break;}
    $action=$input['action'];
    if($action==='acknowledgeQualityReview') {
        if($module['status']!=='published' || $index===null || $state['qualityReviews'][$index]['status']!=='published' ||
            $state['qualityReviews'][$index]['employee']!==$context['email'])throw new DomainException('Avaliação indisponível para ciência.');
        if($state['qualityReviews'][$index]['acknowledgedAt']!==null)throw new DomainException('Ciência já registrada.');
        $state['qualityReviews'][$index]['acknowledgedAt']=$now;
        $state['qualityReviews'][$index]['acknowledgedBy']=$context['email'];
        $state['qualityReviews'][$index]['response']=checkedText($input['response']??'',2000);
    } else {
        if(!in_array($role,['manager','ti_admin'],true))throw new DomainException('Apenas Gestores avaliam e publicam monitorias.');
        if($action==='saveQualityReview') {
            if($index!==null && $state['qualityReviews'][$index]['status']!=='draft')throw new DomainException('Avaliações publicadas não podem ser alteradas.');
            if($index===null && count($state['qualityReviews'])>=2000)throw new InvalidArgumentException('Limite de avaliações atingido.');
            $employee=$input['employee']??null;
            if(!is_string($employee) || !isset($context['members'][$employee]) || $employee===$context['email'])throw new InvalidArgumentException('Selecione um colaborador do espaço.');
            $items=$input['items']??null;
            if(!is_array($items)||!array_is_list($items)||count($items)<1||count($items)>20)throw new InvalidArgumentException('Informe de 1 a 20 critérios.');
            $clean=[];$earned=0;$total=0;
            foreach($items as $item){
                if(!is_array($item)||!is_bool($item['compliant']??null)||!is_int($item['weight']??null)||$item['weight']<1||$item['weight']>10)throw new InvalidArgumentException('Critério inválido.');
                $label=trim(checkedText($item['label']??null,120));if($label==='')throw new InvalidArgumentException('Nome do critério obrigatório.');
                $note=checkedText($item['note']??'',500);
                if(!$item['compliant'] && trim($note)==='')throw new InvalidArgumentException('Descreva a não conformidade.');
                $clean[]=['label'=>$label,'weight'=>$item['weight'],'compliant'=>$item['compliant'],'note'=>$note];
                $total+=$item['weight'];if($item['compliant'])$earned+=$item['weight'];
            }
            $old=$index===null?null:$state['qualityReviews'][$index];
            $review=['id'=>$old['id']??bin2hex(random_bytes(16)),'moduleId'=>$module['id'],'employee'=>$employee,
                'evaluator'=>$context['email'],'subject'=>trim(checkedText($input['subject']??null,160)),
                'items'=>$clean,'score'=>(int)round($earned*100/$total),'feedback'=>checkedText($input['feedback']??'',3000),
                'actionPlan'=>checkedText($input['actionPlan']??'',3000),'status'=>'draft','createdAt'=>$old['createdAt']??$now,
                'updatedAt'=>$now,'publishedAt'=>null,'acknowledgedAt'=>null,'acknowledgedBy'=>null,'response'=>null];
            if($review['subject']==='')throw new InvalidArgumentException('Informe o atendimento ou processo avaliado.');
            if($index===null)$state['qualityReviews'][]=$review;else $state['qualityReviews'][$index]=$review;
        } elseif($action==='publishQualityReview') {
            if($module['status']!=='published'||$index===null||$state['qualityReviews'][$index]['status']!=='draft')throw new DomainException('Rascunho indisponível para publicação.');
            $review=&$state['qualityReviews'][$index];
            if($review['feedback']==='')throw new InvalidArgumentException('Descreva o feedback antes de publicar.');
            if($review['score']<100 && $review['actionPlan']==='')throw new InvalidArgumentException('Informe o plano de ação para as não conformidades.');
            $review['status']='published';$review['publishedAt']=$now;$review['updatedAt']=$now;
            helpdeskNotice($state,$module,'Nova avaliação de qualidade','Você recebeu um feedback para leitura e ciência.',$now,null,$review['employee']);
            unset($review);
        }else throw new InvalidArgumentException('Ação desconhecida.');
    }
    $state['audit'][]=['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'action'=>$action,'moduleId'=>$module['id'],'reviewId'=>$state['qualityReviews'][$index]['id']??end($state['qualityReviews'])['id'],'at'=>$now];
    $state['audit']=array_slice($state['audit'],-500);
    return $state;
}


<?php
declare(strict_types=1);

const OPERATIONS_ACTIONS=['setMemberAccess','sendDirectMessage','sendBroadcast','acknowledgeBroadcast','saveStation','archiveStation'];

function operationsRecipientAllowed(array $state,array $context,array $module,string $email): bool {
    if(!isset($context['members'][$email])||$email===$context['email'])return false;
    $access=$state['memberAccess'][$email]??[];
    if(($access['blocked']??false)===true)return false;
    if($module['projectId']!==null&&isset($access['projects'])&&!in_array($module['projectId'],$access['projects'],true))return false;
    $role=(enterpriseIsPrimaryTiAdminEmail($email)||($state['roles'][$email]??'')==='ti_admin')?'ti_admin':($context['members'][$email]==='manager'?'manager':(($state['roles'][$email]??'user')==='it'?'it':'user'));
    return enterpriseAllowed($module,$role,'view');
}

function operationsContext(array $context,array $state): array {
    if($context['baseRole']==='manager')return $context;
    $access=$state['memberAccess'][$context['email']]??null;
    if(($access['blocked']??false)===true)throw new DomainException('Acesso corporativo bloqueado pelo Gestor.');
    if(is_array($access)&&array_key_exists('projects',$access)) {
        $allowed=$access['projects'];
        $context['projects']=array_values(array_filter($context['projects'],static fn($p)=>in_array($p['id'],$allowed,true)));
        $context['restrictedProjects']=true;
    }
    return $context;
}

function operationsView(array $context,array $state,array $modules,string $role): array {
    $visible=array_column($modules,null,'id');$messages=[];$stations=[];
    foreach($state['operationMessages']??[] as $message){
        $module=$visible[$message['moduleId']]??null;
        if(!$module||$module['template']!=='operations'||$module['status']==='archived')continue;
        if(in_array($role,['manager','ti_admin'],true)||($module['status']==='published'&&in_array($context['email'],$message['recipients'],true))) {
            $copy=$message;
            if(!in_array($role,['manager','ti_admin'],true)){$copy['recipients']=[$context['email']];$copy['receipts']=array_intersect_key($copy['receipts'],[$context['email']=>true]);}
            $copy['acknowledgedAt']=$message['receipts'][$context['email']]??null;
            $messages[]=$copy;
        }
    }
    foreach($state['stations']??[] as $station){
        $module=$visible[$station['moduleId']]??null;
        if(!$module||$module['template']!=='operations'||$station['archived']||(!in_array($role,['manager','ti_admin'],true)&&$station['projectId']!==null&&!in_array($station['projectId'],array_column($context['projects'],'id'),true)))continue;
        if(in_array($role,['manager','ti_admin'],true)||$module['status']==='published')$stations[]=$station;
    }
    $access=[];
    if(in_array($role,['manager','ti_admin'],true))foreach($context['members'] as $email=>$membership){
        $row=$state['memberAccess'][$email]??[];
        $access[]=['email'=>$email,'role'=>($state['roles'][$email]??'')==='ti_admin'?'ti_admin':($membership==='manager'?'manager':(($state['roles'][$email]??'user')==='it'?'it':'user')),
            'blocked'=>$membership==='manager'?false:($row['blocked']??false),
            'projects'=>$row['projects']??null];
    }
    return ['operationMessages'=>$messages,'stations'=>$stations,'memberAccess'=>$access];
}

function operationsTransition(array $state,array $context,array $input,int $now): array {
    $action=$input['action'];$role=enterpriseRole($context,$state);
    $module=helpdeskModule($state,validId($input['moduleId']??null));
    if(!$module||$module['template']!=='operations'||$module['status']==='archived'||!enterpriseAllowed($module,$role,'view'))throw new DomainException('Painel de operação indisponível.');
    $state+=['memberAccess'=>[],'operationMessages'=>[],'stations'=>[]];
    if($action==='acknowledgeBroadcast') {
        if($module['status']!=='published')throw new DomainException('Comunicado indisponível.');
        foreach($state['operationMessages'] as &$message){
            if($message['id']!==($input['messageId']??null)||$message['moduleId']!==$module['id']||$message['kind']!=='broadcast'||!in_array($context['email'],$message['recipients'],true))continue;
            if(isset($message['receipts'][$context['email']]))throw new DomainException('Leitura já confirmada.');
            $message['receipts'][$context['email']]=$now;unset($message);return $state;
        }
        throw new DomainException('Comunicado indisponível.');
    }
    if(!in_array($role,['manager','ti_admin'],true))throw new DomainException('Apenas Gestores administram a operação.');
    if($action==='setMemberAccess'){
        $email=$input['email']??null;
        if(!is_string($email)||!isset($context['members'][$email])||$context['members'][$email]==='manager')throw new DomainException('Membro indisponível para alteração.');
        $projects=$input['projects']??null;
        if(!is_array($projects)||!array_is_list($projects)||count($projects)>100)throw new InvalidArgumentException('Projetos inválidos.');
        $valid=array_column($context['projects'],'id');
        foreach($projects as $id)if(!is_string($id)||!in_array($id,$valid,true))throw new InvalidArgumentException('Projeto fora do espaço.');
        if(!is_bool($input['blocked']??null))throw new InvalidArgumentException('Bloqueio inválido.');
        $state['memberAccess'][$email]=['projects'=>array_values(array_unique($projects)),'blocked'=>$input['blocked'],'updatedAt'=>$now,'updatedBy'=>$context['email']];
    }elseif($action==='sendDirectMessage'||$action==='sendBroadcast'){
        if($module['status']!=='published')throw new DomainException('Publique o painel antes de enviar mensagens.');
        if(count($state['operationMessages'])>=2000)throw new InvalidArgumentException('Limite de mensagens atingido.');
        $title=trim(checkedText($input['title']??null,160));$body=trim(checkedText($input['body']??null,4000));
        if($title===''||$body==='')throw new InvalidArgumentException('Informe título e mensagem.');
        if($action==='sendDirectMessage'){
            $to=$input['recipient']??null;
            if(!is_string($to)||!operationsRecipientAllowed($state,$context,$module,$to))throw new InvalidArgumentException('Destinatário sem acesso a este painel.');
            $recipients=[$to];$kind='direct';
        }else{
            $requested=$input['recipients']??[];
            if(!is_array($requested)||!array_is_list($requested)||count($requested)>500)throw new InvalidArgumentException('Destinatários inválidos.');
            $recipients=$requested?:array_values(array_filter(array_keys($context['members']),fn($email)=>operationsRecipientAllowed($state,$context,$module,$email)));
            foreach($recipients as $email)if(!is_string($email)||!operationsRecipientAllowed($state,$context,$module,$email))throw new InvalidArgumentException('Destinatário sem acesso a este painel.');
            $recipients=array_values(array_unique($recipients));$kind='broadcast';
        }
        if(!$recipients)throw new InvalidArgumentException('Nenhum destinatário disponível.');
        $id=bin2hex(random_bytes(16));
        $state['operationMessages'][]=['id'=>$id,'moduleId'=>$module['id'],'kind'=>$kind,'title'=>$title,'body'=>$body,
            'sender'=>$context['email'],'recipients'=>$recipients,'receipts'=>[],'createdAt'=>$now];
        if($kind==='broadcast'){
            $state['notifications'][]=['id'=>bin2hex(random_bytes(16)),'moduleId'=>$module['id'],
                'title'=>'Comunicado oficial','message'=>$title,'recipients'=>$recipients,'createdAt'=>$now];
            $state['notifications']=array_slice($state['notifications'],-200);
            $ids=array_flip(array_column($state['notifications'],'id'));
            foreach($state['receipts'] as &$reads)$reads=array_intersect_key($reads,$ids);unset($reads);
        }else helpdeskNotice($state,$module,'Mensagem direta',$title,$now,null,$recipients[0]);
    }elseif($action==='saveStation'){
        $id=$input['stationId']??null;$index=null;
        foreach($state['stations'] as $i=>$row)if($row['id']===$id&&$row['moduleId']===$module['id']){$index=$i;break;}
        if($id!==null&&($index===null||$state['stations'][$index]['archived']))throw new DomainException('Estação indisponível.');
        if($index===null&&count($state['stations'])>=1000)throw new InvalidArgumentException('Limite de estações atingido.');
        $projectId=$input['projectId']??null;
        if($projectId!==null&&!in_array($projectId,array_column($context['projects'],'id'),true))throw new InvalidArgumentException('Projeto fora do espaço.');
        if($module['projectId']!==null&&$projectId!==$module['projectId'])throw new InvalidArgumentException('Projeto diferente do painel.');
        $status=$input['status']??null;
        if(!in_array($status,['operational','faulty','maintenance'],true))throw new InvalidArgumentException('Status inválido.');
        $desk=trim(checkedText($input['desk']??null,80));if($desk==='')throw new InvalidArgumentException('Informe a posição de atendimento.');
        foreach($state['stations'] as $row)if(!$row['archived']&&$row['moduleId']===$module['id']&&$row['projectId']===$projectId&&mb_strtolower($row['desk'])===mb_strtolower($desk)&&$row['id']!==$id)throw new InvalidArgumentException('Esta PA já existe neste projeto.');
        $old=$index===null?null:$state['stations'][$index];
        $station=['id'=>$old['id']??bin2hex(random_bytes(16)),'moduleId'=>$module['id'],'projectId'=>$projectId,
            'desk'=>$desk,'computer'=>checkedText($input['computer']??'',100),'headset'=>checkedText($input['headset']??'',100),
            'extension'=>checkedText($input['extension']??'',60),'status'=>$status,'note'=>checkedText($input['note']??'',500),
            'archived'=>false,'createdAt'=>$old['createdAt']??$now,'updatedAt'=>$now];
        if($index===null)$state['stations'][]=$station;else $state['stations'][$index]=$station;
    }elseif($action==='archiveStation'){
        $found=false;
        foreach($state['stations'] as &$row)if($row['id']===($input['stationId']??null)&&$row['moduleId']===$module['id']&&!$row['archived']){$row['archived']=true;$row['updatedAt']=$now;$found=true;break;}
        unset($row);
        if(!$found)throw new DomainException('Estação indisponível.');
    }else throw new InvalidArgumentException('Ação desconhecida.');
    $state['audit'][]=['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'action'=>$action,'moduleId'=>$module['id'],'at'=>$now];
    $state['audit']=array_slice($state['audit'],-500);
    return $state;
}


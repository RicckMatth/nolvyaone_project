<?php
declare(strict_types=1);

function helpdeskModule(array $state, string $id): ?array {
    foreach ($state['modules'] as $module) if ($module['id']===$id) return $module;
    return null;
}

function helpdeskStaff(array $module, string $role): bool {
    return in_array($role,['it','manager','ti_admin'],true) && enterpriseAllowed($module,$role,'edit');
}

function helpdeskTicketAllowed(array $ticket, array $module, array $context, string $role): bool {
    return $module['status']!=='archived' && enterpriseAllowed($module,$role,'view') &&
        ($ticket['requester']===$context['email'] || helpdeskStaff($module,$role));
}

function helpdeskView(array $context, array $state, array $modules, string $role): array {
    $visible=array_column($modules,null,'id');$tickets=[];$snippets=[];$technicians=[];
    $projectIds=array_column($context['projects'],'id');
    foreach ($state['tickets']??[] as $t) if(isset($visible[$t['moduleId']]) && in_array($t['projectId'],$projectIds,true) && helpdeskTicketAllowed($t,$visible[$t['moduleId']],$context,$role)) $tickets[]=$t;
    foreach ($state['snippets']??[] as $s) if(!$s['archived'] && isset($visible[$s['moduleId']])) $snippets[]=$s;
    if($role==='ti_admin') foreach($context['members'] as $email=>$legacy) {
        if(($email===$context['email'] && $role==='ti_admin')||enterpriseIsPrimaryTiAdminEmail($email)||($state['roles'][$email]??'')==='ti_admin')$technicians[]=$email;
    }
    return ['tickets'=>$tickets,'snippets'=>$snippets,'technicians'=>$technicians];
}

function helpdeskNotificationAllowed(array $n,array $context,array $state,string $role): bool {
    if(isset($n['recipients'])&&!in_array($context['email'],$n['recipients'],true))return false;
    if(isset($n['recipient']) && $n['recipient']!==$context['email'] && $n['recipient']!=='staff')return false;
    if(($n['recipient']??'')==='staff') {
        $m=helpdeskModule($state,$n['moduleId']);
        if(!$m||!helpdeskStaff($m,$role))return false;
    }
    if(isset($n['ticketId'])) {
        $module=helpdeskModule($state,$n['moduleId']);
        foreach($state['tickets']??[] as $t)if($t['id']===$n['ticketId'])return $module&&in_array($t['projectId'],array_column($context['projects'],'id'),true)&&helpdeskTicketAllowed($t,$module,$context,$role);
        return false;
    }
    return true;
}

function helpdeskNotice(array &$state,array $module,string $title,string $message,int $now,?string $ticketId=null,?string $recipient=null): void {
    $n=['id'=>bin2hex(random_bytes(16)),'moduleId'=>$module['id'],'title'=>$title,'message'=>$message,'createdAt'=>$now];
    if($ticketId!==null)$n['ticketId']=$ticketId;
    if($recipient!==null)$n['recipient']=$recipient;
    $state['notifications'][]=$n;$state['notifications']=array_slice($state['notifications'],-200);
    $ids=array_flip(array_column($state['notifications'],'id'));
    foreach($state['receipts'] as &$reads)$reads=array_intersect_key($reads,$ids);unset($reads);
}

function helpdeskTransition(array $state,array $context,array $input,int $now): array {
    $state+=['tickets'=>[],'snippets'=>[]];
    $action=$input['action'];$role=enterpriseRole($context,$state);
    $module=helpdeskModule($state,validId($input['moduleId']??null));
    if(!$module || $module['status']==='archived' || !in_array($module['template'],['helpdesk','codekb'],true) || !enterpriseAllowed($module,$role,'view'))throw new DomainException('Módulo indisponível para seu perfil.');
    if($module['projectId']!==null&&!in_array($module['projectId'],array_column($context['projects'],'id'),true))throw new DomainException('Projeto indisponível.');
    $staff=helpdeskStaff($module,$role);$ticket=null;$snippet=null;
    if(in_array($action,['createTicket','updateTicket','commentTicket'],true)) {
        if($module['template']!=='helpdesk')throw new InvalidArgumentException('Esta aba não recebe chamados.');
        if($action==='createTicket') {
            if(count($state['tickets'])>=1000)throw new InvalidArgumentException('Limite de 1000 chamados por espaço atingido.');
            $title=trim(checkedText($input['title']??null,150));$station=trim(checkedText($input['station']??null,80));$description=trim(checkedText($input['description']??null,5000));
            if($title===''||$station===''||$description==='')throw new InvalidArgumentException('Preencha título, PA/Mesa e descrição.');
            $category=$input['category']??'';$urgency=$input['urgency']??'';
            if(!in_array($category,['hardware','network','software','access'],true)||!in_array($urgency,['low','normal','high','critical'],true))throw new InvalidArgumentException('Categoria ou urgência inválida.');
            $projectId=$module['projectId']??($input['projectId']??null);
            if($projectId===null||!in_array($projectId,array_column($context['projects'],'id'),true))throw new InvalidArgumentException('Escolha um projeto deste espaço.');
            $hours=($module['slaHours']??['low'=>48,'normal'=>24,'high'=>8,'critical'=>2])[$urgency];
            $ticket=['id'=>bin2hex(random_bytes(16)),'number'=>count($state['tickets'])+1,'moduleId'=>$module['id'],'projectId'=>$projectId,
                'title'=>$title,'station'=>$station,'description'=>$description,'category'=>$category,'urgency'=>$urgency,'requester'=>$context['email'],
                'status'=>'open','assignee'=>null,'createdAt'=>$now,'updatedAt'=>$now,'slaDueAt'=>$now+$hours*3600000,'resolvedAt'=>null,
                'attachments'=>[],'events'=>[['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'type'=>'created','message'=>'Chamado aberto.','at'=>$now]]];
            $state['tickets'][]=$ticket;
            helpdeskNotice($state,$module,'Chamado aberto','#'.$ticket['number'].' · '.$title,$now,$ticket['id'],$context['email']);
            helpdeskNotice($state,$module,'Novo chamado na fila','#'.$ticket['number'].' · '.$title,$now,$ticket['id'],'staff');
        } else {
            $idx=null;foreach($state['tickets'] as $i=>$t)if($t['id']===($input['ticketId']??null)&&$t['moduleId']===$module['id'])$idx=$i;
            if($idx===null||!in_array($state['tickets'][$idx]['projectId'],array_column($context['projects'],'id'),true)||!helpdeskTicketAllowed($state['tickets'][$idx],$module,$context,$role))throw new DomainException('Chamado indisponível.');
            $ticket=&$state['tickets'][$idx];
            if(count($ticket['events'])>=300)throw new InvalidArgumentException('Limite de 300 eventos por chamado.');
            if($action==='updateTicket') {
                if(!$staff)throw new DomainException('Apenas TI/Gestores autorizados alteram status ou atribuição.');
                $status=$input['status']??'';
                $graph=['open'=>['open','in_progress','waiting','resolved'],'in_progress'=>['in_progress','waiting','resolved'],'waiting'=>['waiting','in_progress','resolved'],'resolved'=>['resolved','open']];
                if(!in_array($status,$graph[$ticket['status']],true))throw new InvalidArgumentException('Transição de status inválida.');
                $assignee=$input['assignee']??null;
                if($assignee!==null) {
                    if(!is_string($assignee)||!isset($context['members'][$assignee]))throw new InvalidArgumentException('Técnico fora do espaço.');
                    $assignedRole=($assignee===$context['email'] && $role==='ti_admin')||enterpriseIsPrimaryTiAdminEmail($assignee)||($state['roles'][$assignee]??'')==='ti_admin' ? 'ti_admin' : ($context['members'][$assignee]==='manager'?'manager':(($state['roles'][$assignee]??'')==='it'?'it':'user'));
                    if(!helpdeskStaff($module,$assignedRole))throw new InvalidArgumentException('O responsável precisa ser TI ou Gestor com edição neste módulo.');
                }
                $message=trim(checkedText($input['message']??'',5000));
                if($status==='resolved'&&$ticket['status']!=='resolved'&&$message==='')throw new InvalidArgumentException('Descreva a solução para concluir o chamado.');
                if($status==='in_progress'&&$assignee===null)throw new InvalidArgumentException('Atribua um técnico para iniciar o atendimento.');
                $old=$ticket['status'];$ticket['status']=$status;$ticket['assignee']=$assignee;
                if($status==='resolved'&&$old!=='resolved')$ticket['resolvedAt']=$now;
                if($status!=='resolved')$ticket['resolvedAt']=null;
                $ticket['events'][]=['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'type'=>'status','from'=>$old,'to'=>$status,'assignee'=>$assignee,'message'=>$message,'at'=>$now];
                helpdeskNotice($state,$module,$status==='resolved'?'Chamado resolvido':'Chamado atualizado','#'.$ticket['number'].' · '.$ticket['title'],$now,$ticket['id'],$ticket['requester']);
            } else {
                $message=trim(checkedText($input['message']??null,5000));if($message==='')throw new InvalidArgumentException('Escreva uma mensagem.');
                $ticket['events'][]=['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'type'=>'comment','message'=>$message,'at'=>$now];
                helpdeskNotice($state,$module,'Nova resposta no chamado','#'.$ticket['number'].' · '.$ticket['title'],$now,$ticket['id'],$ticket['requester']===$context['email']?'staff':$ticket['requester']);
            }
            $ticket['updatedAt']=$now;unset($ticket);
        }
    } elseif(in_array($action,['saveSnippet','archiveSnippet'],true)) {
        if(!$staff)throw new DomainException('Apenas TI/Gestores autorizados podem editar a base técnica.');
        $idx=null;foreach($state['snippets'] as $i=>$s)if($s['id']===($input['snippetId']??null)&&$s['moduleId']===$module['id'])$idx=$i;
        if(isset($input['snippetId'])&&($idx===null||$state['snippets'][$idx]['archived']))throw new InvalidArgumentException('Procedimento indisponível.');
        if($action==='archiveSnippet') {
            if($idx===null)throw new InvalidArgumentException('Procedimento indisponível.');
            $state['snippets'][$idx]['archived']=true;$state['snippets'][$idx]['updatedAt']=$now;
        } else {
            if($idx===null&&count($state['snippets'])>=500)throw new InvalidArgumentException('Limite de 500 procedimentos por espaço.');
            $title=trim(checkedText($input['title']??null,150));$code=checkedText($input['code']??null,30000);$language=$input['language']??'';
            if($title===''||trim($code)==='')throw new InvalidArgumentException('Informe o título e o código/procedimento.');
            if(!in_array($language,['text','javascript','typescript','python','php','bash','powershell','sql','json','yaml','html','css'],true))throw new InvalidArgumentException('Linguagem inválida.');
            $old=$idx!==null?$state['snippets'][$idx]:null;
            $snippet=['id'=>$old['id']??bin2hex(random_bytes(16)),'moduleId'=>$module['id'],'title'=>$title,'language'=>$language,'code'=>$code,
                'description'=>checkedText($input['description']??'',5000),'author'=>$old['author']??$context['email'],'updatedBy'=>$context['email'],
                'createdAt'=>$old['createdAt']??$now,'updatedAt'=>$now,'revision'=>($old['revision']??0)+1,'archived'=>false];
            if($idx===null)$state['snippets'][]=$snippet;else $state['snippets'][$idx]=$snippet;
            if($module['status']==='published'&&$module['notifyOnUpdate'])helpdeskNotice($state,$module,'Base técnica atualizada',$title,$now);
        }
    } else throw new InvalidArgumentException('Ação técnica desconhecida.');
    $state['audit'][]=['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'action'=>$action,'moduleId'=>$module['id'],'at'=>$now];
    $state['audit']=array_slice($state['audit'],-500);
    return $state;
}


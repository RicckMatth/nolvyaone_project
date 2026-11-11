<?php
declare(strict_types=1);

function workspaceBlocks(mixed $raw): array {
    if(!is_array($raw)||!array_is_list($raw)||count($raw)>80)throw new InvalidArgumentException('Use até 80 blocos por aba.');
    $blocks=[];
    foreach($raw as $block){
        if(!is_array($block)||!in_array($block['type']??null,['text','heading','callout','checklist','links','image','divider'],true))throw new InvalidArgumentException('Bloco inválido.');
        $type=$block['type'];$text=checkedText($block['text']??'',10000);
        $url=checkedText($block['url']??'',2000);
        if($url!==''&&(!filter_var($url,FILTER_VALIDATE_URL)||strtolower((string)parse_url($url,PHP_URL_SCHEME))!=='https'||parse_url($url,PHP_URL_USER)!==null))throw new InvalidArgumentException('Use um endereço HTTPS válido.');
        $blocks[]=['type'=>$type,'text'=>$text,'url'=>$url];
    }
    return $blocks;
}

function workspaceContentTransition(array $state,array $context,array $input,int $now): array {
    $role=enterpriseRole($context,$state);$index=null;
    foreach($state['modules'] as $i=>$m)if($m['id']===($input['moduleId']??null)){$index=$i;break;}
    $module=$index===null?null:$state['modules'][$index];
    if(!$module||$module['status']==='archived'||!enterpriseAllowed($module,$role,'view')||($module['projectId']!==null&&!in_array($module['projectId'],array_column($context['projects'],'id'),true)))throw new DomainException('Aba indisponível.');
    if($input['action']==='saveBlocks'){
        if($module['template']!=='custom'||!enterpriseAllowed($module,$role,'edit'))throw new DomainException('Sem permissão para editar esta aba.');
        $layout=$input['layout']??'document';
        if(!in_array($layout,['document','cards','columns'],true))throw new InvalidArgumentException('Layout inválido.');
        $state['modules'][$index]['blocks']=workspaceBlocks($input['blocks']??null);
        $state['modules'][$index]['layout']=$layout;
        $state['modules'][$index]['updatedAt']=$now;
    }else{
        if($module['template']!=='chat'||$module['status']!=='published')throw new DomainException('Conversa indisponível.');
        $body=trim(checkedText($input['body']??null,4000));
        if($body==='')throw new InvalidArgumentException('Escreva uma mensagem.');
        $state['chatMessages']??=[];
        if(count($state['chatMessages'])>=10000)throw new InvalidArgumentException('Limite de mensagens do espaço atingido.');
        $state['chatMessages'][]=['id'=>bin2hex(random_bytes(16)),'moduleId'=>$module['id'],'sender'=>$context['email'],'body'=>$body,'createdAt'=>$now];
    }
    return $state;
}

function workspaceChatView(array $state,array $modules): array {
    $ids=array_column(array_filter($modules,fn($m)=>$m['template']==='chat'&&$m['status']==='published'),'id');
    return ['chatMessages'=>array_values(array_filter($state['chatMessages']??[],fn($m)=>in_array($m['moduleId'],$ids,true)))];
}


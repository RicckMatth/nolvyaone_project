<?php
declare(strict_types=1);

function workspaceBlocks(mixed $raw): array {
    if(!is_array($raw)||!array_is_list($raw)||count($raw)>80)throw new InvalidArgumentException('Use até 80 blocos por aba.');
    $blocks=[];
    $allowed=['text','heading','callout','checklist','links','image','divider','kpi','table','shortcuts','code'];
    foreach($raw as $block){
        if(!is_array($block)||!in_array($block['type']??null,$allowed,true))throw new InvalidArgumentException('Bloco inválido.');
        $type=$block['type'];
        $text=checkedText($block['text']??'',10000);
        $url=checkedText($block['url']??'',2000);
        if($url!==''&&(!filter_var($url,FILTER_VALIDATE_URL)||strtolower((string)parse_url($url,PHP_URL_SCHEME))!=='https'||parse_url($url,PHP_URL_USER)!==null||parse_url($url,PHP_URL_PASS)!==null))throw new InvalidArgumentException('Use um endereço HTTPS válido.');
        $span=$block['colSpan']??($type==='divider'?12:6);
        if(!is_int($span)||!in_array($span,[4,6,12],true))throw new InvalidArgumentException('Largura inválida.');
        $tone=$block['tone']??'purple';
        if(!is_string($tone)||!in_array($tone,['purple','cyan','emerald','amber','indigo','rose'],true))throw new InvalidArgumentException('Cor inválida.');
        $result=['type'=>$type,'text'=>$text,'url'=>$url,'colSpan'=>$span,'tone'=>$tone];
        if(in_array($type,['kpi','table','shortcuts','code'],true))$result['title']=checkedText($block['title']??'',160);
        if($type==='kpi'){
            $result['value']=checkedText($block['value']??'',100);
            $result['subtitle']=checkedText($block['subtitle']??'',500);
        }
        if($type==='table'){
            $columns=$block['columns']??[];$rows=$block['rows']??[];
            if(!is_array($columns)||!array_is_list($columns)||count($columns)<1||count($columns)>8)throw new InvalidArgumentException('Use entre 1 e 8 colunas.');
            if(!is_array($rows)||!array_is_list($rows)||count($rows)>40)throw new InvalidArgumentException('Use até 40 linhas.');
            $result['columns']=array_map(fn($value)=>checkedText($value,80),$columns);
            $result['rows']=[];
            foreach($rows as $row){
                if(!is_array($row)||!array_is_list($row)||count($row)!==count($columns))throw new InvalidArgumentException('Linha inválida.');
                $result['rows'][]=array_map(fn($value)=>checkedText($value,250),$row);
            }
        }
        if($type==='checklist'&&array_key_exists('items',$block)){
            $items=$block['items'];
            if(!is_array($items)||!array_is_list($items)||count($items)>40)throw new InvalidArgumentException('Use até 40 tarefas.');
            $result['items']=[];
            foreach($items as $item){
                if(!is_array($item)||!is_bool($item['done']??null))throw new InvalidArgumentException('Tarefa inválida.');
                $result['items'][]=['text'=>checkedText($item['text']??'',500),'done'=>$item['done']];
            }
        }
        if($type==='shortcuts'){
            $links=$block['links']??[];
            if(!is_array($links)||!array_is_list($links)||count($links)>16)throw new InvalidArgumentException('Use até 16 atalhos.');
            $result['links']=[];
            foreach($links as $link){
                if(!is_array($link))throw new InvalidArgumentException('Atalho inválido.');
                $result['links'][]=['label'=>checkedText($link['label']??'',100),'moduleId'=>checkedText($link['moduleId']??'',100)];
            }
        }
        $blocks[]=$result;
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
        if(!in_array($layout,['document','cards','columns','bento'],true))throw new InvalidArgumentException('Layout inválido.');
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


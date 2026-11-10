<?php
declare(strict_types=1);
require_once __DIR__.'/Enterprise.php';

function enterpriseImage(string $bytes): array {
    if(strlen($bytes)===0||strlen($bytes)>1048576)throw new InvalidArgumentException('O print deve ter até 1 MB.');
    $info=@getimagesizefromstring($bytes);
    $type=(new finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
    if(!$info||!in_array($type,['image/png','image/jpeg','image/webp'],true)||($info['mime']??'')!==$type||$info[0]<1||$info[1]<1||$info[0]>6000||$info[1]>6000||$info[0]*$info[1]>16000000)throw new InvalidArgumentException('Envie uma imagem PNG, JPEG ou WebP válida, com até 16 megapixels.');
    return ['mime'=>$type,'extension'=>['image/png'=>'png','image/jpeg'=>'jpg','image/webp'=>'webp'][$type]];
}

function enterpriseAttachmentTicket(array $saved,array $context,string $ticketId): array {
    $context=operationsContext($context,$saved['state']);
    $role=enterpriseRole($context,$saved['state']);
    foreach($saved['state']['tickets']??[] as $ticket)if($ticket['id']===$ticketId){
        $module=helpdeskModule($saved['state'],$ticket['moduleId']);
        if($module&&helpdeskTicketAllowed($ticket,$module,$context,$role)&&in_array($ticket['projectId'],array_column($context['projects'],'id'),true))return $ticket;
    }
    throw new DomainException('Chamado indisponível.');
}

function enterpriseAttach(PDO $pdo,int $uid,string $wid,array $input,string $bytes): array {
    $context=enterpriseContext($pdo,$uid,$wid);$saved=enterpriseLoad($pdo,$context);
    enterpriseAttachmentTicket($saved,$context,validId($input['ticketId']??null));
    $image=enterpriseImage($bytes);
    $pdo->exec('CREATE TABLE IF NOT EXISTS enterprise_attachments (
        id VARCHAR(90) NOT NULL PRIMARY KEY,workspace_id VARCHAR(90) NOT NULL,ticket_id VARCHAR(90) NOT NULL,
        mime VARCHAR(30) NOT NULL,filename VARCHAR(110) NOT NULL,byte_size INT UNSIGNED NOT NULL,payload MEDIUMBLOB NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,KEY enterprise_attachment_workspace(workspace_id,ticket_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
    $pdo->beginTransaction();
    try {
        teamAccount($pdo,$context['owner'],true);$context=enterpriseContext($pdo,$uid,$wid);$saved=enterpriseLoad($pdo,$context,true);
        if(!is_int($input['version']??null)||$input['version']!==$saved['version'])throw new DomainException('VERSION_CONFLICT');
        $ticket=enterpriseAttachmentTicket($saved,$context,$input['ticketId']);
        if(count($ticket['attachments'])>=3)throw new InvalidArgumentException('Limite de três prints por chamado.');
        if(count($ticket['events'])>=300)throw new InvalidArgumentException('Limite de eventos do chamado atingido.');
        $q=$pdo->prepare('SELECT COALESCE(SUM(byte_size),0) FROM enterprise_attachments WHERE workspace_id=?');$q->execute([$wid]);
        if((int)$q->fetchColumn()+strlen($bytes)>104857600)throw new InvalidArgumentException('Limite de 100 MB de prints neste espaço atingido.');
        $fileId=bin2hex(random_bytes(16));$filename='print-'.$ticket['number'].'-'.(count($ticket['attachments'])+1).'.'.$image['extension'];$now=(int)(microtime(true)*1000);
        $q=$pdo->prepare('INSERT INTO enterprise_attachments(id,workspace_id,ticket_id,mime,filename,byte_size,payload) VALUES (?,?,?,?,?,?,?)');
        $q->execute([$fileId,$wid,$ticket['id'],$image['mime'],$filename,strlen($bytes),$bytes]);
        $next=$saved['state'];foreach($next['tickets'] as &$t)if($t['id']===$ticket['id']){
            $t['attachments'][]=['id'=>$fileId,'name'=>$filename,'size'=>strlen($bytes),'mime'=>$image['mime'],'createdAt'=>$now];
            $t['events'][]=['id'=>bin2hex(random_bytes(16)),'actor'=>$context['email'],'type'=>'attachment','message'=>'Print anexado: '.$filename,'at'=>$now];$t['updatedAt']=$now;
        }unset($t);
        $json=json_encode($next,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);if(strlen($json)>8000000)throw new InvalidArgumentException('Limite de dados do espaço atingido.');
        $q=$pdo->prepare('UPDATE enterprise_workspaces SET payload=?,version=version+1 WHERE workspace_id=? AND version=?');$q->execute([$json,$wid,$saved['version']]);
        if($q->rowCount()!==1)throw new DomainException('VERSION_CONFLICT');
        $pdo->commit();return enterpriseView($context,['version'=>$saved['version']+1,'state'=>$next]);
    }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
}


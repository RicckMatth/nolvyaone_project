<?php
declare(strict_types=1);
require_once dirname(__DIR__,2).'/app/EnterpriseAttachment.php';
$uid=requireUser();secureHeaders(false);
try {
    $wid=validId($_GET['workspaceId']??null);
    if($_SERVER['REQUEST_METHOD']==='GET'){
        $fileId=validId($_GET['id']??null);$ctx=enterpriseContext(db(),$uid,$wid);$saved=enterpriseLoad(db(),$ctx);
        $ticketId=null;foreach($saved['state']['tickets'] as $ticket)foreach($ticket['attachments'] as $file)if($file['id']===$fileId)$ticketId=$ticket['id'];
        if(!$ticketId)throw new DomainException('Anexo indisponível.');
        enterpriseAttachmentTicket($saved,$ctx,$ticketId);
        $q=db()->prepare('SELECT mime,filename,payload FROM enterprise_attachments WHERE id=? AND workspace_id=? AND ticket_id=?');$q->execute([$fileId,$wid,$ticketId]);$file=$q->fetch();
        if(!$file)throw new DomainException('Anexo indisponível.');
        header('Content-Type: '.$file['mime']);header('Content-Disposition: attachment; filename="'.$file['filename'].'"');header('Content-Length: '.strlen($file['payload']));header("Content-Security-Policy: default-src 'none'; sandbox");echo $file['payload'];exit;
    }
    if($_SERVER['REQUEST_METHOD']!=='POST'){header('Allow: GET, POST');respondJson(['error'=>'METHOD_NOT_ALLOWED'],405);}
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN']??null);
    if((int)($_SERVER['CONTENT_LENGTH']??0)>1150000)respondJson(['error'=>'PAYLOAD_TOO_LARGE','message'=>'O print deve ter até 1 MB.'],413);
    $file=$_FILES['print']??null;
    if(!$file||!is_array($file)||$file['error']!==UPLOAD_ERR_OK||!is_uploaded_file($file['tmp_name']))throw new InvalidArgumentException('Selecione um print de até 1 MB.');
    $bytes=file_get_contents($file['tmp_name'],false,null,0,1048577);if($bytes===false)throw new InvalidArgumentException('Falha ao ler o print.');
    $version=$_POST['version']??'';if(!is_string($version)||!ctype_digit($version))throw new InvalidArgumentException('Versão inválida.');
    respondJson(enterpriseAttach(db(),$uid,$wid,['ticketId'=>$_POST['ticketId']??null,'version'=>(int)$version],$bytes));
}catch(DomainException $e){$conflict=$e->getMessage()==='VERSION_CONFLICT';respondJson(['error'=>$conflict?'VERSION_CONFLICT':'FORBIDDEN','message'=>$conflict?'O chamado mudou em outra sessão. Atualize e envie o print novamente.':$e->getMessage()],$conflict?409:403);}
catch(InvalidArgumentException $e){respondJson(['error'=>'INVALID_INPUT','message'=>$e->getMessage()],422);}
catch(Throwable $e){error_log('[nolvya] attachment: '.$e->getMessage());respondJson(['error'=>'SERVER_ERROR','message'=>'Não foi possível acessar o print. O chamado permanece salvo.'],500);}

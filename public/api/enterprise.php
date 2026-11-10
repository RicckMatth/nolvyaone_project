<?php
declare(strict_types=1);
require_once dirname(__DIR__,2).'/app/Enterprise.php';
$uid=requireUser();
secureHeaders(false);
try {
    $wid=validId($_GET['workspaceId'] ?? null);
    if ($_SERVER['REQUEST_METHOD']==='GET') {
        $context=enterpriseContext(db(),$uid,$wid);
        respondJson(enterpriseView($context,enterpriseLoad(db(),$context)));
    }
    if ($_SERVER['REQUEST_METHOD']!=='POST') {header('Allow: GET, POST');respondJson(['error'=>'METHOD_NOT_ALLOWED'],405);}
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
    if ((int)($_SERVER['CONTENT_LENGTH']??0)>150000) respondJson(['error'=>'PAYLOAD_TOO_LARGE'],413);
    $raw=file_get_contents('php://input',false,null,0,150001);
    if ($raw===false || strlen($raw)>150000) respondJson(['error'=>'PAYLOAD_TOO_LARGE'],413);
    $input=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    if (!is_array($input)) throw new InvalidArgumentException('Requisição inválida.');
    respondJson(enterpriseSave(db(),$uid,$wid,$input));
} catch(DomainException $e) {
    $conflict=$e->getMessage()==='VERSION_CONFLICT';
    respondJson(['error'=>$conflict?'VERSION_CONFLICT':'FORBIDDEN','message'=>$conflict?'As ferramentas mudaram em outra sessão. Atualize antes de salvar novamente.':$e->getMessage()],$conflict?409:403);
} catch(JsonException|InvalidArgumentException $e) {respondJson(['error'=>'INVALID_INPUT','message'=>$e->getMessage()],422);}
catch(Throwable $e) {error_log('[nolvya] enterprise: '.$e->getMessage());respondJson(['error'=>'SERVER_ERROR','message'=>'Não foi possível acessar as ferramentas. Seus documentos continuam preservados.'],500);}

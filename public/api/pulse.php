<?php
declare(strict_types=1);
require_once dirname(__DIR__,2).'/app/Pulse.php';
$uid=requireUser();
try {
 if($_SERVER['REQUEST_METHOD']==='GET')respondJson(pulseRegistry(db(),$uid));
 if($_SERVER['REQUEST_METHOD']!=='POST')respondJson(['message'=>'Método inválido.'],405);
 assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN']??null);
 $raw=file_get_contents('php://input',false,null,0,12000001);if($raw===false||strlen($raw)>12000000)respondJson(['message'=>'Envio acima do limite.'],413);
 $b=json_decode($raw,true,512,JSON_THROW_ON_ERROR);if(!is_array($b))throw new InvalidArgumentException('Dados inválidos.');
 $pdo=db();if(($b['action']??'')==='legacy-copy')respondJson(pulseLegacyCopy($pdo,$uid));if(($b['action']??'')==='save')respondJson(pulseSave($pdo,$uid,$b));
 respondJson(pulseMembership($pdo,$uid,$b));
} catch(JsonException|InvalidArgumentException $e){respondJson(['message'=>$e->getMessage()],422);}catch(DomainException $e){respondJson(['message'=>$e->getMessage()],403);}catch(Throwable $e){if($e->getCode()===409)respondJson(['message'=>'Outro dispositivo alterou o espaço. Exporte um backup e recarregue.','error'=>'VERSION_CONFLICT'],409);error_log('[pulse] '.$e->getMessage());respondJson(['message'=>'Não foi possível concluir a operação no servidor.'],500);}

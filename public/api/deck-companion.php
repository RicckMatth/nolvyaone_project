<?php
declare(strict_types=1);
define('NOLVYA_EXPLICIT_SESSION', true);
require_once dirname(__DIR__,2).'/app/Auth.php';
require_once dirname(__DIR__,2).'/app/DeckCompanion.php';
header('Cache-Control: private, no-store');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respondJson(['message'=>'Método inválido.'],405);
if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') respondJson(['message'=>'Use JSON.'],415);
$pdo = null;
try {
    $raw = file_get_contents('php://input',false,null,0,4097);
    if ($raw === false || strlen($raw) > 4096) respondJson(['message'=>'Dados muito grandes.'],413);
    $body = json_decode($raw,true,12,JSON_THROW_ON_ERROR);
    $op = $body['op'] ?? null;
    if (in_array($op,['redeem','probe','poll','ack'],true)) {
        deckCompanionClientHeader();
        if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
        $pdo = db();
        respondJson(deckCompanionDevice($pdo,$op,$body,time()));
    }
    if (!in_array($op,['devices','code','approve','revoke','run','result'],true)) respondJson(['message'=>'Operação inválida.'],422);
    initSession();
    $uid = requireUser();
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
    if (session_status() === PHP_SESSION_ACTIVE) session_write_close();
    $pdo = db();
    respondJson(deckCompanionBrowser($pdo,$uid,$op,$body,time()));
} catch (DeckCompanionError $e) {
    if ($pdo && $pdo->inTransaction()) $pdo->rollBack();
    respondJson(['message'=>$e->getMessage()],$e->getCode());
} catch (DomainException $e) {
    respondJson(['message'=>'Sessão expirada. Atualize a página e tente novamente.'],403);
} catch (JsonException $e) {
    respondJson(['message'=>'JSON inválido.'],422);
} catch (Throwable $e) {
    if ($pdo && $pdo->inTransaction()) $pdo->rollBack();
    error_log('[deck-companion] '.get_class($e).' code '.$e->getCode());
    respondJson(['message'=>'Servidor do Companion indisponível.'],503);
}

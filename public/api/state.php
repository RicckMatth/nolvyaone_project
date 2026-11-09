<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/State.php';
$uid = requireUser();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try { respondJson(getStoredState($uid)); }
    catch (Throwable $e) { error_log('[nolvya] GET state: ' . $e->getMessage()); respondJson(['error'=>'SERVER_ERROR'],500); }
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: GET, POST'); respondJson(['error'=>'METHOD_NOT_ALLOWED'],405);
}
try {
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 3000000) respondJson(['error'=>'PAYLOAD_TOO_LARGE'],413);
    $raw = file_get_contents('php://input',false,null,0,3000001);
    if ($raw === false || strlen($raw) > 3000000) respondJson(['error'=>'PAYLOAD_TOO_LARGE'],413);
    $decoded = json_decode($raw,true,512,JSON_THROW_ON_ERROR);
    if (!is_array($decoded) || !is_int($decoded['version'] ?? null) || $decoded['version'] < 1) throw new InvalidArgumentException('Versão de salvamento inválida.');
    $state = validateState($decoded['state'] ?? null);
    $payload = json_encode($state,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE|JSON_THROW_ON_ERROR);
    if (strlen($payload) > 3000000) respondJson(['error'=>'PAYLOAD_TOO_LARGE'],413);
    $st = db()->prepare('UPDATE user_states SET payload=?,version=version+1 WHERE user_id=? AND version=?');
    $st->execute([$payload,$uid,$decoded['version']]);
    if ($st->rowCount() !== 1) respondJson(['error'=>'VERSION_CONFLICT','message'=>'O workspace mudou em outra aba ou dispositivo. Exporte seu backup e recarregue.'],409);
    respondJson(['ok'=>true,'version'=>$decoded['version']+1]);
} catch (DomainException $e) { respondJson(['error'=>'CSRF_INVALID','message'=>$e->getMessage()],403); }
catch (JsonException | InvalidArgumentException $e) { respondJson(['error'=>'INVALID_STATE','message'=>$e->getMessage()],422); }
catch (Throwable $e) { error_log('[nolvya] POST state: '.$e->getMessage()); respondJson(['error'=>'SERVER_ERROR','message'=>'Falha temporária ao salvar. Seus dados permanecem nesta aba.'],500); }



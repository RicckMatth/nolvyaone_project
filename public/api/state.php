<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/Team.php';
$uid = requireUser();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try { respondJson(getVisibleState($uid)); }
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
    $state = $decoded['state'] ?? null;
    if (!is_array($state)) throw new InvalidArgumentException('Estado inválido.');
    $versions = $decoded['shareVersions'] ?? [];
    if (!is_array($versions)) throw new InvalidArgumentException('Versões de equipe inválidas.');
    respondJson(saveVisibleState($uid, $state, $decoded['version'], $versions));
} catch (DomainException $e) { $conflict=$e->getMessage()==='VERSION_CONFLICT'; respondJson(['error'=>$conflict?'VERSION_CONFLICT':'FORBIDDEN','message'=>$conflict?'O espaço mudou em outra aba. Exporte um backup antes de atualizar.':$e->getMessage()],$conflict?409:403); }
catch (JsonException | InvalidArgumentException $e) { respondJson(['error'=>'INVALID_STATE','message'=>$e->getMessage()],422); }
catch (Throwable $e) { error_log('[nolvya] POST state: '.$e->getMessage()); respondJson(['error'=>'SERVER_ERROR','message'=>'Falha temporária ao salvar. Seus dados permanecem nesta aba.'],500); }



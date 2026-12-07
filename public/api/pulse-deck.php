<?php
declare(strict_types=1);
require_once dirname(__DIR__,2).'/app/Auth.php';
require_once dirname(__DIR__,2).'/app/PulseDeck.php';
require_once dirname(__DIR__,2).'/app/DeckTrial.php';

$uid = requireUser();
header('Cache-Control: private, no-store');
$method = $_SERVER['REQUEST_METHOD'] ?? '';
try {
    if ($method === 'GET') {
        $q = db()->prepare('SELECT revision,payload FROM pulse_deck_layouts WHERE user_id=?');
        $q->execute([$uid]);
        $row = $q->fetch();
        respondJson($row ? ['revision'=>(int)$row['revision'], 'layout'=>deckLayout(json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR))] : ['revision'=>0, 'layout'=>null]);
    }
    if ($method !== 'POST') respondJson(['message'=>'Método inválido.'], 405);
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
    $raw = file_get_contents('php://input', false, null, 0, 262145);
    if ($raw === false || strlen($raw) > 262144) respondJson(['message'=>'O layout excede o limite de 256 KiB.'], 413);
    $body = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
    if (is_array($body) && in_array($body['op'] ?? null, ['trial_status','trial_claim'], true)) {
        $pdo = db();
        $result = ($body['op'] === 'trial_claim') ? deckTrialClaim($pdo,$uid,time()) : deckTrialStatus($pdo,$uid,time());
        respondJson(['trial'=>$result]);
    }
    $revision = is_array($body) ? ($body['revision'] ?? null) : null;
    if (!is_int($revision) || $revision < 0 || $revision >= 4294967295) throw new InvalidArgumentException('Revisão inválida.');
    $payload = json_encode(deckLayout($body['layout'] ?? null), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $pdo = db();
    if ($revision === 0) {
        try {
            $q = $pdo->prepare('INSERT INTO pulse_deck_layouts (user_id,payload) VALUES (?,?)');
            $q->execute([$uid,$payload]);
        } catch (PDOException $e) {
            if ((int)($e->errorInfo[1] ?? 0) !== 1062) throw $e;
            respondJson(['message'=>'O painel foi alterado em outra sessão. Não recarregue antes de copiar suas alterações.'], 409);
        }
    } else {
        $q = $pdo->prepare('UPDATE pulse_deck_layouts SET payload=?, revision=revision+1 WHERE user_id=? AND revision=?');
        $q->execute([$payload,$uid,$revision]);
        if ($q->rowCount() !== 1) respondJson(['message'=>'O painel foi alterado em outra sessão. Não recarregue antes de copiar suas alterações.'], 409);
    }
    respondJson(['revision'=>$revision+1]);
} catch (InvalidArgumentException|JsonException $e) {
    respondJson(['message'=>$e->getMessage()], 422);
} catch (Throwable $e) {
    error_log('[pulse-deck] '.get_class($e).' code '.$e->getCode());
    respondJson(['message'=>'Não foi possível acessar o painel no servidor.'], 503);
}

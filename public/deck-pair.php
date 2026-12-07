<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Auth.php';

$loggedIn = currentUserId() !== null;
if (requestIsPost()) {
    header('Referrer-Policy: no-referrer');
    try {
        assertCsrf(isset($_POST['csrf']) && is_string($_POST['csrf']) ? $_POST['csrf'] : null);
        $fingerprint = $_POST['fingerprint'] ?? null;
        $name = $_POST['name'] ?? null;
        $expiry = $_POST['expiry'] ?? null;
        if (!is_string($fingerprint) || !preg_match('/^[0-9a-f]{64}$/D',$fingerprint)
            || !is_string($name) || !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,62}$/D',$name)
            || !is_string($expiry) || !preg_match('/^[0-9]{1,10}$/D',$expiry)
            || (int)$expiry <= time() || (int)$expiry > time()+305) {
            respondJson(['message'=>'Este QR está vencido ou incompleto. Gere outro no PC.'],422);
        }
        $_SESSION['next_deck_pair'] = ['fingerprint'=>$fingerprint,'name'=>$name,'expiry'=>(int)$expiry];
        respondJson(['next'=>$loggedIn?'/deck-pair.php':'/login.php']);
    } catch (DomainException $e) {
        respondJson(['message'=>'A sessão expirou. Escaneie o QR de novo.'],403);
    }
}
$request = $_SESSION['next_deck_pair'] ?? null;
if (is_array($request) && $request['expiry'] <= time()) {
    unset($_SESSION['next_deck_pair']);
    $request = null;
}
$boot = json_encode(['csrf'=>csrf(),'authenticated'=>$loggedIn,'pending'=>$request],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR);
session_write_close();
secureHeaders();
header('Referrer-Policy: no-referrer');
$nonce = htmlspecialchars((string)$GLOBALS['next_csp_nonce'],ENT_QUOTES,'UTF-8');
?>
<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Conectar PC · Nolvya Deck</title>
<link rel="stylesheet" href="/assets/deck-pair.css?v=1"><script nonce="<?= $nonce ?>">window.NolvyaPair=<?= $boot ?>;</script><script defer src="/assets/deck-pair.js?v=1"></script></head>
<body><main><header><span class="mark" aria-hidden="true">▦</span><p>NOLVYA ONE <small> / STREAM DECK</small></p></header>
<h1>Conectar computador</h1><p id="pair-description">Escaneie o QR mostrado no Companion do seu PC.</p>
<section id="pair-summary" hidden><span>COMPUTADOR</span><strong id="pair-name"></strong><span>REFERÊNCIA NO PC</span><code id="pair-reference"></code></section>
<p id="pair-status" role="status"></p>
<div class="pair-actions"><button id="pair-confirm" type="button" hidden>Vincular meu PC</button><a href="/pulse.php">Voltar ao Nolvya</a></div>
<noscript>Ative JavaScript para concluir o pareamento.</noscript></main></body></html>

<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/deck-beta/settings.php';
require_once dirname(__DIR__).'/app/Auth.php';
require_once dirname(__DIR__).'/app/DeckTrial.php';
header('Cache-Control: no-store, private');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; script-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$expired = time() >= DECK_BETA_INVITE_EXPIRES;
$uid = currentUserId();
$trialActive = $uid !== null && deckTrialStatus(db(), $uid, time())['active'];
$message = '';
if ($method === 'POST') {
    $filename = deckBetaFilename($_POST['architecture'] ?? null);
    if (!deckBetaCanDownload($_POST['invite'] ?? null, time()) && !$trialActive) {
        http_response_code(403);
        $message = $expired ? 'O convite expirou.' : 'Use o link privado de teste ou cole o código válido do convite.';
    } elseif ($filename === null) {
        http_response_code(400);
        $message = 'Escolha Windows x64 ou ARM64.';
    } else {
        $path = dirname(__DIR__).'/app/deck-beta/'.$filename;
        $stream = is_file($path) ? fopen($path, 'rb') : false;
        if ($stream === false) {
            http_response_code(503);
            $message = 'A versão de teste ainda não está disponível.';
        } else {
            $stat = fstat($stream);
            if (!$stat || $stat['size'] < 1024) {
                fclose($stream);
                http_response_code(503);
                $message = 'O arquivo de teste ainda não está disponível.';
            } else {
                header('Content-Type: application/octet-stream');
                header('Content-Disposition: attachment; filename="'.$filename.'"');
                header('Content-Length: '.$stat['size']);
                fpassthru($stream);
                fclose($stream);
                exit;
            }
        }
    }
} elseif ($method !== 'GET' && $method !== 'HEAD') {
    header('Allow: GET, HEAD, POST');
    http_response_code(405);
    exit;
}
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Companion 0.5 beta • Nolvya One</title>
<link rel="stylesheet" href="/assets/deck-beta.css?v=1">
<script defer src="/assets/deck-beta.js?v=1"></script></head>
<body><main>
<header><span aria-hidden="true">▦</span><p>NOLVYA ONE <small>/ STREAM DECK</small></p></header>
<p class="eyebrow">CONVITE DE TESTE · WINDOWS</p>
<h1>Deck Companion</h1>
<p>Baixe o executável e use <strong>Instalar e iniciar com o Windows</strong>. Não há arquivo ZIP nem exigência de administrador.</p>
<aside><strong>Beta 0.5 sem assinatura</strong><p>Em um PC de trabalho, instale apenas se a política da empresa permitir. Se o Windows ou a TI bloquear, não desative as proteções.</p></aside>
<?php if ($message !== ''): ?><p class="notice" role="alert"><?= htmlspecialchars($message, ENT_QUOTES, 'UTF-8') ?></p><?php endif; ?>
<?php if (!$expired || $trialActive): ?>
<form method="post" action="/deck-beta.php" autocomplete="off" data-beta-download>
<?php if ($trialActive): ?>
<p class="trial-active" role="status">Seu teste gratuito de 7 dias está ativo. Baixe o Companion para continuar.</p>
<?php else: ?>
<label for="deck-invite">Código do convite</label>
<input type="text" inputmode="url" maxlength="4096" id="deck-invite" name="invite" required aria-describedby="deck-invite-status" placeholder="Cole o link ou o código do convite">
<p id="deck-invite-status" role="status">O código vem no link privado. Se você abriu esse link, o campo é preenchido automaticamente.</p>
<?php endif; ?>
<div class="actions"><button name="architecture" value="x64">Baixar .exe x64</button><button name="architecture" value="arm64">Baixar .exe ARM64</button></div>
<p class="architecture">Intel ou AMD: x64. Se seu Windows for ARM, escolha ARM64.</p>
</form>
<?php else: ?><p>Este convite expirou.</p><?php endif; ?>
<footer><a href="/pulse.php">Voltar ao Nolvya</a> <a href="/assets/deck-beta-notices.txt">Licenças de software</a></footer>
</main></body></html>

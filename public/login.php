<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
$error = null;
$googleMessages = [
    'unavailable' => 'O acesso com Google ainda não está habilitado. Entre com e-mail e senha.',
    'cancelled' => 'A autenticação com Google foi cancelada.',
    'invalid' => 'Não foi possível confirmar sua identidade Google. Use seu e-mail e senha.',
    'not_registered' => 'Esta conta Google ainda não está cadastrada no Nolvya One. Entre com uma conta existente.',
    'error' => 'Não foi possível concluir o acesso com Google. Tente novamente mais tarde.',
];
$googleStatus = $_GET['google'] ?? null;
if (is_string($googleStatus)) {
    $error = $googleMessages[$googleStatus] ?? null;
}
$googleAvailable = GoogleOAuth::configured();
try {
    if (Auth::user()) {
        Response::redirect('/');
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        Csrf::requireValid($_POST['csrf'] ?? null);
        if (!Auth::attempt((string)($_POST['email'] ?? ''), (string)($_POST['password'] ?? ''))) {
            $error = 'E-mail ou senha inválidos.';
        } else {
            Response::redirect('/');
        }
    }
} catch (InvalidArgumentException $e) {
    $error = $e->getMessage();
} catch (Throwable $e) {
    $requestId = Security::logException('login', $e);
    $error = 'Não foi possível processar a requisição. Tente novamente. Código: ' . $requestId;
}
$nonce = Security::nonce();
Security::sendHeaders($nonce);
?>
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script src="/assets/mobile-detect.js?v=20261022-b"></script><title>Entrar — Nolvya One</title><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#10372e"><link rel="icon" type="image/png" href="/assets/one-icon-192.png"><script defer src="/assets/one-pwa-public.js?v=20261027-b"></script>
<style nonce="<?=htmlspecialchars($nonce, ENT_QUOTES)?>"><?php include __DIR__.'/assets/auth.css'; ?></style><link rel="stylesheet" href="/assets/mobile-public.css?v=20261022-b"></head><body><main class="auth-shell"><section class="auth-card"><div class="brand">NOLVYA <span>ONE</span></div><p class="kicker">SEU MUNDO CONECTADO</p><h1>Entrar</h1><p>Acesse seu workspace com segurança.</p><?php if ($error): ?><div class="error"><?=htmlspecialchars($error, ENT_QUOTES, 'UTF-8')?></div><?php endif; ?><form method="post" autocomplete="on"><input type="hidden" name="csrf" value="<?=htmlspecialchars(Csrf::token(), ENT_QUOTES)?>"><label>E-mail<input name="email" type="email" required maxlength="190" autocomplete="email"></label><label>Senha<input name="password" type="password" required autocomplete="current-password"></label><button class="primary" type="submit">Entrar</button></form><?php if ($googleAvailable): ?><div class="auth-divider"><span>ou continue com</span></div><a class="google-login" href="/auth/google.php"><span class="google-symbol" aria-hidden="true">G</span> Google</a><?php endif; ?><p class="back-home"><a href="/">← Voltar à apresentação</a></p><?php if (Env::bool('ALLOW_REGISTRATION', true)): ?><p class="foot">Ainda não tem conta? <a href="/register.php">Criar conta</a></p><?php endif; ?></section></main></body></html>

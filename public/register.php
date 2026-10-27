<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
if (!Env::bool('ALLOW_REGISTRATION', true)) {
    http_response_code(404); exit('Cadastro desativado.');
}
$error = null;
try {
    if (Auth::user()) {
        Response::redirect('/');
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        Csrf::requireValid($_POST['csrf'] ?? null);
        $ip = Security::clientIp();
        if (RateLimiter::tooManyRegistrationAttempts($ip)) {
            throw new InvalidArgumentException('Muitas tentativas de cadastro. Aguarde uma hora antes de tentar novamente.');
        }
        RateLimiter::recordRegistrationAttempt($ip);
        $password = (string)($_POST['password'] ?? '');
        if (!hash_equals($password, (string)($_POST['password_confirm'] ?? ''))) {
            throw new InvalidArgumentException('As senhas não conferem.');
        }
        $userId = Auth::register((string)($_POST['name'] ?? ''), (string)($_POST['email'] ?? ''), $password);
        Auth::loginUserId($userId);
        Response::redirect('/');
    }
} catch (InvalidArgumentException $e) {
    $error = $e->getMessage();
} catch (Throwable $e) {
    $requestId = Security::logException('register', $e);
    $error = 'Não foi possível carregar ou processar a requisição. Código: ' . $requestId;
}
$nonce = Security::nonce();
Security::sendHeaders($nonce);
?>
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script src="/assets/mobile-detect.js?v=20261022-b"></script><title>Criar conta — Nolvya One</title><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#10372e"><link rel="icon" type="image/png" href="/assets/one-icon-192.png"><script defer src="/assets/one-pwa-public.js?v=20261027-b"></script>
<style nonce="<?=htmlspecialchars($nonce, ENT_QUOTES)?>"><?php include __DIR__.'/assets/auth.css'; ?></style><link rel="stylesheet" href="/assets/mobile-public.css?v=20261022-b"></head><body><main class="auth-shell"><section class="auth-card"><div class="brand">NOLVYA <span>ONE</span></div><p class="kicker">COMECE SEU UNIVERSO</p><h1>Criar conta</h1><p>Seus dados ficam vinculados ao seu workspace no servidor.</p><?php if ($error): ?><div class="error"><?=htmlspecialchars($error, ENT_QUOTES, 'UTF-8')?></div><?php endif; ?><form method="post" autocomplete="on"><input type="hidden" name="csrf" value="<?=htmlspecialchars(Csrf::token(), ENT_QUOTES)?>"><label>Nome<input name="name" required maxlength="80" autocomplete="name"></label><label>E-mail<input name="email" type="email" required maxlength="190" autocomplete="email"></label><label>Senha<input name="password" type="password" required minlength="10" autocomplete="new-password"><small>Mínimo de 10 caracteres.</small></label><label>Confirmar senha<input name="password_confirm" type="password" required minlength="10" autocomplete="new-password"></label><button class="primary" type="submit">Criar conta</button></form><p class="foot">Já possui conta? <a href="/login.php">Entrar</a></p></section></main></body></html>

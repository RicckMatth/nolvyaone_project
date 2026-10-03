<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
if (!Env::bool('ALLOW_REGISTRATION', true)) {
    http_response_code(404); exit('Cadastro desativado.');
}
if (Auth::user()) {
    Response::redirect('/');
}
$error = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        Csrf::requireValid($_POST['csrf'] ?? null);
        $password = (string)($_POST['password'] ?? '');
        if (!hash_equals($password, (string)($_POST['password_confirm'] ?? ''))) {
            throw new InvalidArgumentException('As senhas não conferem.');
        }
        $userId = Auth::register((string)($_POST['name'] ?? ''), (string)($_POST['email'] ?? ''), $password);
        Auth::loginUserId($userId);
        Response::redirect('/');
    } catch (InvalidArgumentException $e) {
        $error = $e->getMessage();
    } catch (Throwable $e) {
        $requestId = Security::requestId();
        error_log(sprintf('[Nolvya][request=%s][register] %s code=%s in %s:%d', $requestId, get_class($e), $e->getCode(), $e->getFile(), $e->getLine()));
        $error = 'Não foi possível criar a conta. Código: ' . $requestId;
    }
}
$nonce = Security::nonce();
Security::sendHeaders($nonce);
?>
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Criar conta — Nolvya One</title>
<style nonce="<?=htmlspecialchars($nonce, ENT_QUOTES)?>"><?php include __DIR__.'/assets/auth.css'; ?></style></head><body><main class="auth-shell"><section class="auth-card"><div class="brand">NOLVYA <span>ONE</span></div><p class="kicker">COMECE SEU UNIVERSO</p><h1>Criar conta</h1><p>Seus dados ficam vinculados ao seu workspace no servidor.</p><?php if ($error): ?><div class="error"><?=htmlspecialchars($error, ENT_QUOTES, 'UTF-8')?></div><?php endif; ?><form method="post" autocomplete="on"><input type="hidden" name="csrf" value="<?=htmlspecialchars(Csrf::token(), ENT_QUOTES)?>"><label>Nome<input name="name" required maxlength="80" autocomplete="name"></label><label>E-mail<input name="email" type="email" required maxlength="190" autocomplete="email"></label><label>Senha<input name="password" type="password" required minlength="10" autocomplete="new-password"><small>Mínimo de 10 caracteres.</small></label><label>Confirmar senha<input name="password_confirm" type="password" required minlength="10" autocomplete="new-password"></label><button class="primary" type="submit">Criar conta</button></form><p class="foot">Já possui conta? <a href="/login.php">Entrar</a></p></section></main></body></html>

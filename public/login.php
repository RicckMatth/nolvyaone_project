<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
if (Auth::user()) {
    Response::redirect('/');
}
$error = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        Csrf::requireValid($_POST['csrf'] ?? null);
        if (!Auth::attempt((string)($_POST['email'] ?? ''), (string)($_POST['password'] ?? ''))) {
            $error = 'E-mail ou senha inválidos.';
        } else {
            $user = Auth::user();
            $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
            Auth::audit((int)$user['id'], (int)$workspace['id'], 'login', []);
            Response::redirect('/');
        }
    } catch (InvalidArgumentException $e) {
        $error = $e->getMessage();
    } catch (Throwable $e) {
        $requestId = Security::requestId();
        error_log(sprintf('[Nolvya][request=%s][login] %s code=%s in %s:%d', $requestId, get_class($e), $e->getCode(), $e->getFile(), $e->getLine()));
        $error = 'Não foi possível entrar. Tente novamente. Código: ' . $requestId;
    }
}
$nonce = Security::nonce();
Security::sendHeaders($nonce);
?>
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Entrar — Nolvya One</title>
<style nonce="<?=htmlspecialchars($nonce, ENT_QUOTES)?>"><?php include __DIR__.'/assets/auth.css'; ?></style></head><body><main class="auth-shell"><section class="auth-card"><div class="brand">NOLVYA <span>ONE</span></div><p class="kicker">SEU MUNDO CONECTADO</p><h1>Entrar</h1><p>Acesse seu workspace com segurança.</p><?php if ($error): ?><div class="error"><?=htmlspecialchars($error, ENT_QUOTES, 'UTF-8')?></div><?php endif; ?><form method="post" autocomplete="on"><input type="hidden" name="csrf" value="<?=htmlspecialchars(Csrf::token(), ENT_QUOTES)?>"><label>E-mail<input name="email" type="email" required maxlength="190" autocomplete="email"></label><label>Senha<input name="password" type="password" required autocomplete="current-password"></label><button class="primary" type="submit">Entrar</button></form><?php if (Env::bool('ALLOW_REGISTRATION', true)): ?><p class="foot">Ainda não tem conta? <a href="/register.php">Criar conta</a></p><?php endif; ?></section></main></body></html>

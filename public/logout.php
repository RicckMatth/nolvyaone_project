<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
try {
    Auth::requireUser();
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        header('Allow: POST');
        exit('Método não permitido.');
    }
    Csrf::requireValid($_POST['csrf'] ?? null);
    Auth::logout();
    Response::redirect('/login.php');
} catch (Throwable $e) {
    Security::logException('logout', $e);
    http_response_code(500);
    exit('Erro interno ao encerrar sessão.');
}

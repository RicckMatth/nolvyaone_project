<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        header('Allow: POST');
        header('Cache-Control: no-store, private, max-age=0');
        header('Pragma: no-cache');
        header('Expires: 0');
        header('X-Content-Type-Options: nosniff');
        header('X-Request-ID: ' . Security::requestId());
        exit('Método não permitido.');
    }
    Csrf::requireValid($_POST['csrf'] ?? null);
    Auth::logout();
    Response::redirect('/login.php');
} catch (Throwable $e) {
    $requestId = Security::logException('logout', $e);
    http_response_code(500);
    header('Cache-Control: no-store, private, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
    header('X-Content-Type-Options: nosniff');
    header('X-Request-ID: ' . $requestId);
    exit('Erro interno ao encerrar sessão. Código: ' . $requestId);
}

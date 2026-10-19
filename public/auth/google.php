<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    exit('Método não permitido.');
}
try {
    if (!GoogleOAuth::configured()) {
        Response::redirect('/login.php?google=unavailable');
    }
    if (Auth::user() !== null) {
        Response::redirect('/');
    }
    Response::redirect(GoogleOAuth::authorizationUrl());
} catch (Throwable $e) {
    Security::logException('google_start', $e);
    Response::redirect('/login.php?google=error');
}

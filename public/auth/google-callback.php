<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    exit('Método não permitido.');
}
try {
    if (isset($_GET['error'])) {
        unset($_SESSION['google_oauth_pending']);
        Response::redirect('/login.php?google=cancelled');
    }
    $state = $_GET['state'] ?? '';
    $code = $_GET['code'] ?? '';
    if (!is_string($state) || !is_string($code)) {
        throw new InvalidArgumentException('Invalid Google callback data.');
    }
    $identity = GoogleOAuth::complete($code, $state);
    // Only an existing verified Gmail address can sign into a password account.
    // This intentionally does NOT create users or link arbitrary provider emails.
    $query = Database::connection()->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $query->execute([':email' => $identity['email']]);
    $id = $query->fetchColumn();
    if ($id === false) {
        Response::redirect('/login.php?google=not_registered');
    }
    Auth::loginUserId((int)$id);
    Response::redirect('/');
} catch (InvalidArgumentException $e) {
    Security::logException('google_verify', $e);
    Response::redirect('/login.php?google=invalid');
} catch (Throwable $e) {
    Security::logException('google_callback', $e);
    Response::redirect('/login.php?google=error');
}

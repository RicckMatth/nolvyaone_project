<?php
declare(strict_types=1);

// Sem Composer e sem dependências: adequado para hospedagem compartilhada.
const NEXT_ROOT = __DIR__ . '/..';

function config(string $key, string $default = ''): string {
    static $values = null;
    if ($values === null) {
        $values = [];
        $path = NEXT_ROOT . '/.env';
        if (is_file($path) && is_readable($path)) {
            foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
                $line = trim($line);
                if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) continue;
                [$name, $value] = explode('=', $line, 2);
                $values[trim($name)] = trim(trim($value), "\"'");
            }
        }
    }
    $fromEnvironment = getenv($key);
    return $fromEnvironment !== false ? (string) $fromEnvironment : (string) ($values[$key] ?? $default);
}

function db(): PDO {
    static $db = null;
    if ($db instanceof PDO) return $db;
    $host = config('DB_HOST', 'localhost');
    $name = config('DB_NAME', config('DB_DATABASE'));
    $user = config('DB_USER', config('DB_USERNAME'));
    if ($name === '' || $user === '') throw new RuntimeException('Banco ainda não configurado.');
    $dsn = 'mysql:host=' . $host . ';port=' . (int) config('DB_PORT', '3306') . ';dbname=' . $name . ';charset=utf8mb4';
    $db = new PDO($dsn, $user, config('DB_PASS', config('DB_PASSWORD')), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    return $db;
}

function secureHeaders(bool $isHtml = true): void {
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Frame-Options: DENY');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header('Cache-Control: no-store, private');
    if ($isHtml) {
        $nonce = $GLOBALS['next_csp_nonce'] ?? '';
        header("Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-" . $nonce . "'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
        header('Content-Type: text/html; charset=UTF-8');
    } else {
        header('Content-Type: application/json; charset=UTF-8');
    }
}

function initSession(): void {
    $https = !empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off';
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('NOLVYANEXTSESSID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_start();
}

function csrf(): string {
    if (!isset($_SESSION['next_csrf'])) $_SESSION['next_csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['next_csrf'];
}

function assertCsrf(?string $token): void {
    if (!is_string($token) || !hash_equals(csrf(), $token)) {
        throw new DomainException('Sessão expirada. Atualize a página e tente novamente.');
    }
}

function currentUserId(): ?int {
    return isset($_SESSION['next_uid']) && is_int($_SESSION['next_uid']) ? $_SESSION['next_uid'] : null;
}

function requireUser(): int {
    $userId = currentUserId();
    if ($userId === null) {
        if (str_contains($_SERVER['REQUEST_URI'] ?? '', '/api/')) {
            respondJson(['error' => 'LOGIN_REQUIRED'], 401);
        }
        header('Location: /login.php', true, 303);
        exit;
    }
    return $userId;
}

function respondJson(array $data, int $status = 200): never {
    http_response_code($status);
    secureHeaders(false);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
    exit;
}

function errorPage(string $message, int $status = 500): never {
    http_response_code($status);
    secureHeaders(true);
    echo '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nolvya One Next</title><body style="font:16px system-ui;background:#0b1020;color:#edf3ff;max-width:580px;margin:15vh auto;padding:24px"><h1>Não foi possível abrir o Nolvya</h1><p>' . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</p><a style="color:#b0a4ff" href="/login.php">Voltar ao login</a></body></html>';
    exit;
}

$GLOBALS['next_csp_nonce'] = bin2hex(random_bytes(16));
if (!defined("NOLVYA_EXPLICIT_SESSION")) initSession();



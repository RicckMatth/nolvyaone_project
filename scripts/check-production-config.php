<?php
declare(strict_types=1);

// Run from CLI: php scripts/check-production-config.php
// No secrets are printed or transmitted. This script never changes files.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/app/Env.php';
require_once dirname(__DIR__) . '/app/GoogleOAuth.php';
$root = dirname(__DIR__);
$envPath = $root . '/.env';
$errors = [];
$warnings = [];

if (!is_file($envPath)) {
    $errors[] = 'Missing project-root .env file.';
} else {
    Env::load($envPath);
    $perms = @fileperms($envPath);
    if ($perms !== false && ($perms & 0004) !== 0) {
        $warnings[] = '.env is world-readable; restrict permissions (for example 0600 or 0640 when appropriate).';
    }
}
if (Env::get('APP_ENV') !== 'production') $errors[] = 'APP_ENV must be production.';
if (Env::bool('APP_DEBUG', true)) $errors[] = 'APP_DEBUG must be false.';
if (!Env::bool('SESSION_SECURE_COOKIE', false)) $errors[] = 'SESSION_SECURE_COOKIE must be true.';
if (Env::bool('AUTH_TEST_BYPASS', false)) $errors[] = 'AUTH_TEST_BYPASS must be false.';
if (trim((string) Env::get('AUTH_TEST_USER_ID', '')) !== '') $warnings[] = 'AUTH_TEST_USER_ID should be empty.';
$url = (string) Env::get('APP_URL', '');
if (!preg_match('~^https://[a-z0-9.-]+(?::443)?/?$~i', $url)) $errors[] = 'APP_URL must be a valid HTTPS site origin.';
foreach (['DB_HOST', 'DB_DATABASE', 'DB_USERNAME', 'DB_PASSWORD'] as $name) {
    $value = trim((string) Env::get($name, ''));
    if ($value === '' || preg_match('/^(replace_|troque-|nolvya_db$|nolvya_user$)/i', $value)) {
        $errors[] = $name . ' is missing or appears to be a placeholder.';
    }
}
if (Env::bool('ALLOW_REGISTRATION', true)) $warnings[] = 'Public registration is enabled. Confirm this is intentional.';
if (Env::bool('GOOGLE_OAUTH_ENABLED', false) && !GoogleOAuth::configured()) {
    $errors[] = 'Google OAuth is enabled but the client configuration, HTTPS site origin or PHP extensions are invalid.';
}
if (is_dir($root . '/public') && is_file($root . '/public/.env')) {
    $errors[] = 'Sensitive .env found inside public/. Move it outside the document root.';
}

foreach ($errors as $issue) fwrite(STDERR, "[ERROR] {$issue}\n");
foreach ($warnings as $issue) fwrite(STDERR, "[WARN] {$issue}\n");
if ($errors) {
    fwrite(STDERR, "Production configuration FAILED (" . count($errors) . " errors).\n");
    exit(1);
}
fwrite(STDOUT, "Production configuration passed (" . count($warnings) . " warnings).\n");

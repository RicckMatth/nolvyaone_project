




<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    echo "CLI ONLY\n";
    exit(1);
}

require_once dirname(__DIR__) . '/app/bootstrap.php';

$healthy = true;
$checks = [];
$checks['php'] = PHP_VERSION;
$checks['php_supported'] = PHP_VERSION_ID >= 80200;
if (!$checks['php_supported']) $healthy = false;

$checks['pdo'] = extension_loaded('pdo');
if (!$checks['pdo']) $healthy = false;

$checks['pdo_mysql'] = extension_loaded('pdo_mysql');
if (!$checks['pdo_mysql']) $healthy = false;

$checks['openssl'] = extension_loaded('openssl');
if (!$checks['openssl']) $healthy = false;

$checks['mbstring'] = extension_loaded('mbstring');
if (!$checks['mbstring']) $healthy = false;

$checks['json'] = extension_loaded('json');
if (!$checks['json']) $healthy = false;

$checks['session'] = extension_loaded('session');
if (!$checks['session']) $healthy = false;

try {
    $pdo = Database::connection();
    $checks['database'] = true;
    
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    $checks['driver'] = $driver;
    if ($driver !== 'mysql') $healthy = false;
    
    $checks['server_version'] = $pdo->getAttribute(PDO::ATTR_SERVER_VERSION);
    
    $charsetQuery = $pdo->query('SELECT @@character_set_connection')->fetchColumn();
    $checks['charset'] = $charsetQuery;
    if ($charsetQuery !== 'utf8mb4') $healthy = false;
    
    $tzQuery = $pdo->query('SELECT @@session.time_zone')->fetchColumn();
    $checks['timezone'] = $tzQuery;
    if ($tzQuery !== '+00:00') $healthy = false;

    $tables = ['users', 'workspaces', 'workspace_members', 'workspace_states', 'workspace_preferences', 'workspace_server_snapshots', 'auth_attempts', 'audit_logs', 'user_tutorial_preferences', 'entities', 'relationships', 'workspace_domain_projection'];
    $checks['tables'] = true;
    foreach ($tables as $table) {
        try {
            $pdo->query("SELECT 1 FROM {$table} LIMIT 1");
        } catch (PDOException $e) {
            $checks['tables'] = false;
            $checks['missing_table'] = $table;
            $healthy = false;
            break;
        }
    }
} catch (Throwable $e) {
    $checks['database'] = false;
    $checks['database_error'] = $e->getMessage();
    $healthy = false;
}

$appEnv = Env::get('APP_ENV', 'production');
$checks['app_env'] = $appEnv;

$recognizedEnvs = ['production', 'local', 'development', 'testing'];
$checks['app_env_recognized'] = in_array($appEnv, $recognizedEnvs, true);
if (!$checks['app_env_recognized']) {
    $healthy = false;
}

$isProductionLike = !Env::isDevelopmentEnvironment();

$appDebug = Env::bool('APP_DEBUG', false);
$checks['app_debug'] = $appDebug;
if ($isProductionLike && $appDebug) {
    $healthy = false;
}

$appUrl = Env::get('APP_URL', '');
$parsedUrl = parse_url($appUrl);
$checks['app_url'] = $appUrl;
$checks['app_url_https'] = isset($parsedUrl['scheme']) && $parsedUrl['scheme'] === 'https' && !empty($parsedUrl['host']);
if ($isProductionLike && !$checks['app_url_https']) {
    $healthy = false;
}

$sessionSecureConfig = Env::bool('SESSION_SECURE_COOKIE', false);
$checks['session_secure_cookie_config'] = $sessionSecureConfig;
if ($isProductionLike && !$sessionSecureConfig) {
    $healthy = false;
}

$displayErrors = ini_get('display_errors');
$checks['display_errors'] = $displayErrors;
if ($isProductionLike && ($displayErrors === '1' || strtolower((string)$displayErrors) === 'on' || strtolower((string)$displayErrors) === 'true')) {
    $healthy = false;
}

$checks['session.use_strict_mode'] = ini_get('session.use_strict_mode') === '1';
if (!$checks['session.use_strict_mode']) $healthy = false;

$checks['session.use_only_cookies'] = ini_get('session.use_only_cookies') === '1';
if (!$checks['session.use_only_cookies']) $healthy = false;

$checks['session.use_trans_sid'] = ini_get('session.use_trans_sid') === '0';
if (!$checks['session.use_trans_sid']) $healthy = false;

$cookieParams = session_get_cookie_params();
$checks['cookie_httponly'] = $cookieParams['httponly'] === true;
if (!$checks['cookie_httponly']) $healthy = false;

$checks['cookie_samesite'] = strtolower((string)$cookieParams['samesite']) === 'lax';
if (!$checks['cookie_samesite']) $healthy = false;

$checks['cookie_secure'] = $cookieParams['secure'] === true;
if ($isProductionLike && !$checks['cookie_secure']) {
    $healthy = false;
}

$checks['auth_test_bypass'] = Env::bool('AUTH_TEST_BYPASS', false);
if ($checks['auth_test_bypass']) {
    $envValid = Env::isDevelopmentEnvironment();
    $checks['auth_bypass_environment'] = $envValid ? 'valid' : "invalid ({$appEnv})";
    if (!$envValid) $healthy = false;

    $userIdRaw = Env::get('AUTH_TEST_USER_ID');
    $idValid = $userIdRaw !== null && preg_match('/^[1-9][0-9]*$/', (string)$userIdRaw);
    $checks['auth_test_user_id'] = $idValid ? 'configured' : 'invalid';
    if (!$idValid) $healthy = false;

    $userExists = false;
    if ($idValid && isset($pdo)) {
        try {
            $stmt = $pdo->prepare('SELECT 1 FROM users WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => (int)$userIdRaw]);
            $userExists = (bool)$stmt->fetchColumn();
        } catch (Throwable $e) {
            $userExists = false;
        }
    }
    $checks['auth_test_user_exists'] = $userExists;
    if (!$userExists) $healthy = false;
}

$checks['overall'] = $healthy ? 'PASS' : 'FAIL';

foreach ($checks as $k => $v) {
    if (is_bool($v)) {
        $v = $v ? 'true' : 'false';
    }
    echo "{$k}: {$v}\n";
}

exit($healthy ? 0 : 1);

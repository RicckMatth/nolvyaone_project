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

    $tables = ['users', 'workspaces', 'workspace_members', 'workspace_states', 'workspace_preferences', 'workspace_server_snapshots', 'auth_attempts', 'audit_logs', 'user_tutorial_preferences'];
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

$checks['auth_test_bypass'] = Env::bool('AUTH_TEST_BYPASS', false);
if ($checks['auth_test_bypass']) {
    $env = Env::get('APP_ENV', 'production');
    $allowedEnvironments = ['local', 'development', 'testing'];
    $envValid = in_array($env, $allowedEnvironments, true);
    $checks['auth_bypass_environment'] = $envValid ? 'valid' : "invalid ({$env})";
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

<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    echo "CLI ONLY\n";
    exit(1);
}

require_once dirname(__DIR__) . '/app/bootstrap.php';

$checks = [];
$checks['php'] = PHP_VERSION;
$checks['pdo'] = extension_loaded('pdo');
$checks['pdo_mysql'] = extension_loaded('pdo_mysql');
$checks['openssl'] = extension_loaded('openssl');
$checks['mbstring'] = extension_loaded('mbstring');
$checks['json'] = extension_loaded('json');
$checks['session'] = extension_loaded('session');

try {
    $pdo = Database::connection();
    $checks['database'] = true;
    
    $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    $checks['driver'] = $driver;
    
    if ($driver !== 'mysql') {
        throw new RuntimeException("Expected driver mysql, got {$driver}");
    }
    
    $checks['server_version'] = $pdo->getAttribute(PDO::ATTR_SERVER_VERSION);
    
    $charsetQuery = $pdo->query('SELECT @@character_set_connection')->fetchColumn();
    $checks['charset'] = $charsetQuery;
    
    $tzQuery = $pdo->query('SELECT @@session.time_zone')->fetchColumn();
    $checks['timezone'] = $tzQuery;

    // Optional table check
    $tables = ['users', 'workspaces', 'workspace_members', 'workspace_states', 'workspace_preferences', 'workspace_server_snapshots', 'auth_attempts', 'audit_logs', 'user_tutorial_preferences'];
    $checks['tables'] = true;
    foreach ($tables as $table) {
        try {
            $pdo->query("SELECT 1 FROM {$table} LIMIT 1");
        } catch (PDOException $e) {
            $checks['tables'] = false;
            $checks['missing_table'] = $table;
            break;
        }
    }
} catch (Throwable $e) {
    $checks['database'] = false;
    // We can show technical details in CLI since it's administrative
    $checks['database_error'] = $e->getMessage();
}

$checks['auth_test_bypass'] = Env::bool('AUTH_TEST_BYPASS', false);
if ($checks['auth_test_bypass']) {
    $env = Env::get('APP_ENV', 'production');
    $checks['auth_bypass_environment'] = $env === 'production' ? 'invalid (production)' : 'valid';
    $checks['auth_test_user_id'] = Env::get('AUTH_TEST_USER_ID', 'not configured');
    if ($env === 'production') {
        $checks['security_error'] = 'AUTH_TEST_BYPASS is forbidden in production.';
    }
}

foreach ($checks as $k => $v) {
    if (is_bool($v)) {
        $v = $v ? 'true' : 'false';
    }
    echo "{$k}: {$v}\n";
}

if (!$checks['database'] || !$checks['pdo_mysql']) {
    exit(1);
}

if (($checks['auth_test_bypass'] ?? false) && Env::get('APP_ENV', 'production') === 'production') {
    exit(1);
}

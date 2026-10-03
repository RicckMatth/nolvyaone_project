<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';

$checks = [];
$checks['php'] = PHP_VERSION;
$checks['pdo_mysql'] = extension_loaded('pdo_mysql');
$checks['openssl'] = extension_loaded('openssl');
$checks['mbstring'] = extension_loaded('mbstring');
try {
    Database::connection()->query('SELECT 1');
    $checks['database'] = true;
} catch (Throwable $e) {
    $checks['database'] = false;
    $checks['database_error'] = $e->getMessage();
}
print_r($checks);

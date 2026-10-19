<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Env.php';

$testsRun = 0;
$testsPassed = 0;

function assertTest(string $name, bool $condition): void {
    global $testsRun, $testsPassed;
    $testsRun++;
    if ($condition) {
        $testsPassed++;
        echo "PASS: {$name}\n";
    } else {
        echo "FAIL: {$name}\n";
    }
}

// Prepare env
$_ENV = [];

// Test Env::isDevelopmentEnvironment()
$_ENV['APP_ENV'] = 'local';
assertTest('local is development environment', Env::isDevelopmentEnvironment());

$_ENV['APP_ENV'] = 'development';
assertTest('development is development environment', Env::isDevelopmentEnvironment());

$_ENV['APP_ENV'] = 'testing';
assertTest('testing is development environment', Env::isDevelopmentEnvironment());

$_ENV['APP_ENV'] = 'production';
assertTest('production is NOT development environment', !Env::isDevelopmentEnvironment());

$_ENV['APP_ENV'] = 'prod';
assertTest('prod is NOT development environment', !Env::isDevelopmentEnvironment());

$_ENV['APP_ENV'] = 'unknown';
assertTest('unknown is NOT development environment', !Env::isDevelopmentEnvironment());

$_ENV['APP_ENV'] = '';
assertTest('empty string is NOT development environment', !Env::isDevelopmentEnvironment());

unset($_ENV['APP_ENV']);
assertTest('missing APP_ENV defaults to production (NOT development)', !Env::isDevelopmentEnvironment());

// Need to fake session for Csrf test
$_SESSION = [];
require_once dirname(__DIR__) . '/app/Csrf.php';

$token1 = Csrf::token();
$token2 = Csrf::token();
assertTest('Csrf::token returns same token without rotation', $token1 === $token2 && is_string($token1) && strlen($token1) === 64);

$token3 = Csrf::rotate();
assertTest('Csrf::rotate generates new token', $token1 !== $token3 && is_string($token3) && strlen($token3) === 64);

// Test Security::requestId stability
require_once dirname(__DIR__) . '/app/Security.php';
$req1 = Security::requestId();
$req2 = Security::requestId();
assertTest('Security::requestId is stable within the same request', $req1 === $req2 && is_string($req1) && strlen($req1) === 16);


// Explicitly verify the security boundaries used by snapshot HTTP endpoints.
require_once dirname(__DIR__) . '/app/WorkspaceAccessDeniedException.php';
require_once dirname(__DIR__) . '/app/WorkspacePolicy.php';
require_once dirname(__DIR__) . '/app/AuthTestBypass.php';
assertTest('CSRF rejects missing token', !Csrf::verify(null));
assertTest('CSRF rejects stale token', !Csrf::verify($token1));
assertTest('CSRF accepts current token', Csrf::verify($token3));
assertTest('viewer cannot modify workspace', !WorkspacePolicy::canWriteState('viewer'));
assertTest('owner can modify workspace', WorkspacePolicy::canWriteState('owner'));
assertTest('member can modify workspace', WorkspacePolicy::canWriteState('member'));
assertTest('unknown role cannot modify workspace', !WorkspacePolicy::canWriteState('unknown'));
try {
    WorkspacePolicy::requireWriteState('viewer');
    assertTest('viewer write request throws', false);
} catch (WorkspaceAccessDeniedException $expected) {
    assertTest('viewer write request throws', true);
}
$_ENV['APP_ENV'] = 'production';
$_ENV['AUTH_TEST_BYPASS'] = 'true';
try {
    AuthTestBypass::enabled();
    assertTest('auth test bypass forbidden in production', false);
} catch (RuntimeException $expected) {
    assertTest('auth test bypass forbidden in production', true);
}
unset($_ENV['AUTH_TEST_BYPASS'], $_ENV['APP_ENV']);

echo "\nTests run: {$testsRun}\n";
echo "Tests passed: {$testsPassed}\n";
if ($testsRun !== $testsPassed) {
    exit(1);
}
exit(0);

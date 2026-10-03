<?php
declare(strict_types=1);

final class AuthTestBypass
{
    private static array $allowedEnvironments = ['local', 'development', 'testing'];

    public static function enabled(): bool
    {
        $bypass = Env::bool('AUTH_TEST_BYPASS', false);
        if (!$bypass) {
            return false;
        }

        $env = Env::get('APP_ENV', 'production');
        if (!in_array($env, self::$allowedEnvironments, true)) {
            throw new RuntimeException("AUTH_TEST_BYPASS cannot be enabled in environment '{$env}'.");
        }

        return true;
    }

    public static function userId(): int
    {
        if (!self::enabled()) {
            throw new RuntimeException('Test bypass is not enabled.');
        }

        $id = Env::get('AUTH_TEST_USER_ID');
        if ($id === null || $id === '') {
            throw new RuntimeException('AUTH_TEST_USER_ID must be configured when bypass is enabled.');
        }

        if (!preg_match('/^[1-9][0-9]*$/', (string)$id)) {
            throw new RuntimeException('AUTH_TEST_USER_ID must be a strict positive integer.');
        }

        return (int)$id;
    }
}

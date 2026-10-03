<?php
declare(strict_types=1);

final class AuthTestBypass
{
    public static function enabled(): bool
    {
        $bypass = Env::bool('AUTH_TEST_BYPASS', false);
        if (!$bypass) {
            return false;
        }

        $env = Env::get('APP_ENV', 'production');
        if ($env === 'production') {
            throw new RuntimeException('AUTH_TEST_BYPASS cannot be enabled in production.');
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

        $idInt = (int)$id;
        if ($idInt <= 0) {
            throw new RuntimeException('AUTH_TEST_USER_ID must be a positive integer.');
        }

        return $idInt;
    }
}

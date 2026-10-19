<?php
declare(strict_types=1);

final class RateLimiter
{
    private const WINDOW_MINUTES = 15;

    public static function tooManyLoginAttempts(string $email, string $ip): bool
    {
        $pdo = Database::connection();
        $emailHash = self::emailHash($email);
        $ipHash = self::ipHash($ip);

        // Separate dimensions prevent credential stuffing against many accounts
        // and password spraying against one account from many IP addresses.
        $checks = [
            ['sql' => 'email_hash = :hash AND ip_hash = :other', 'hash' => $emailHash, 'other' => $ipHash, 'limit' => 5],
            ['sql' => 'email_hash = :hash', 'hash' => $emailHash, 'other' => null, 'limit' => 12],
            ['sql' => 'ip_hash = :hash', 'hash' => $ipHash, 'other' => null, 'limit' => 30],
        ];
        foreach ($checks as $check) {
            $sql = "SELECT COUNT(*) FROM auth_attempts WHERE {$check['sql']}
                    AND success = 0 AND attempted_at >= (NOW() - INTERVAL 15 MINUTE)";
            $stmt = $pdo->prepare($sql);
            $params = [':hash' => $check['hash']];
            if ($check['other'] !== null) $params[':other'] = $check['other'];
            $stmt->execute($params);
            if ((int)$stmt->fetchColumn() >= $check['limit']) return true;
        }
        return false;
    }

    public static function tooManyRegistrationAttempts(string $ip): bool
    {
        // Reuse auth_attempts without schema changes: a fixed reserved hash
        // represents the registration endpoint, keyed by client IP.
        $stmt = Database::connection()->prepare(
            "SELECT COUNT(*) FROM auth_attempts
             WHERE email_hash = :endpoint AND ip_hash = :ip
             AND attempted_at >= (NOW() - INTERVAL 60 MINUTE)"
        );
        $stmt->execute([':endpoint' => self::registrationHash(), ':ip' => self::ipHash($ip)]);
        return (int)$stmt->fetchColumn() >= 5;
    }

    public static function recordRegistrationAttempt(string $ip): void
    {
        self::insert(self::registrationHash(), self::ipHash($ip), false);
    }

    public static function record(string $email, string $ip, bool $success): void
    {
        self::insert(self::emailHash($email), self::ipHash($ip), $success);
    }

    private static function insert(string $emailHash, string $ipHash, bool $success): void
    {
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "INSERT INTO auth_attempts (email_hash, ip_hash, success, attempted_at)
             VALUES (:email_hash, :ip_hash, :success, NOW())"
        );
        $stmt->execute([
            ':email_hash' => $emailHash,
            ':ip_hash' => $ipHash,
            ':success' => $success ? 1 : 0,
        ]);
        if (random_int(1, 30) === 1) {
            $pdo->exec("DELETE FROM auth_attempts WHERE attempted_at < (NOW() - INTERVAL 7 DAY)");
        }
    }

    private static function emailHash(string $email): string
    {
        return hash('sha256', mb_strtolower(trim($email)));
    }

    private static function ipHash(string $ip): string
    {
        return hash('sha256', $ip);
    }

    private static function registrationHash(): string
    {
        return hash('sha256', 'nolvya:registration-endpoint:v1');
    }
}

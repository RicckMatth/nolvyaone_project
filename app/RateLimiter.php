<?php
declare(strict_types=1);

final class RateLimiter
{
    public static function tooManyLoginAttempts(string $email, string $ip): bool
    {
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT COUNT(*) FROM auth_attempts
             WHERE email_hash = :email_hash
               AND ip_hash = :ip_hash
               AND success = 0
               AND attempted_at >= (NOW() - INTERVAL 15 MINUTE)"
        );
        $stmt->execute([
            ':email_hash' => hash('sha256', mb_strtolower(trim($email))),
            ':ip_hash' => hash('sha256', $ip),
        ]);
        return (int)$stmt->fetchColumn() >= 5;
    }

    public static function record(string $email, string $ip, bool $success): void
    {
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "INSERT INTO auth_attempts (email_hash, ip_hash, success, attempted_at)
             VALUES (:email_hash, :ip_hash, :success, NOW())"
        );
        $stmt->execute([
            ':email_hash' => hash('sha256', mb_strtolower(trim($email))),
            ':ip_hash' => hash('sha256', $ip),
            ':success' => $success ? 1 : 0,
        ]);

        if (random_int(1, 30) === 1) {
            $pdo->exec("DELETE FROM auth_attempts WHERE attempted_at < (NOW() - INTERVAL 7 DAY)");
        }
    }
}

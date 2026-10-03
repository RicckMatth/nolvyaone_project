<?php
declare(strict_types=1);

final class Database
{
    private static ?PDO $pdo = null;

    public static function connection(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }
        $host = Env::get('DB_HOST');
        $port = Env::get('DB_PORT', '3306');
        $database = Env::get('DB_DATABASE');
        $username = Env::get('DB_USERNAME');
        $password = Env::get('DB_PASSWORD', '');
        $charset = Env::get('DB_CHARSET', 'utf8mb4');

        if (!$host || !$database || !$username) {
            throw new RuntimeException('Database configuration is incomplete. DB_HOST, DB_DATABASE and DB_USERNAME are required.');
        }

        if (!preg_match('/^[1-9][0-9]{0,4}$/', (string)$port) || (int)$port > 65535) {
            throw new RuntimeException('Invalid DB_PORT. Expected integer between 1 and 65535.');
        }

        if ($charset !== 'utf8mb4') {
            throw new RuntimeException('Invalid DB_CHARSET. Expected exactly utf8mb4.');
        }

        $dsn = "mysql:host={$host};port={$port};dbname={$database};charset={$charset}";

        $pdo = new PDO($dsn, $username, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_STRINGIFY_FETCHES => false,
        ]);
        
        $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        if ($driver !== 'mysql') {
            throw new RuntimeException("Expected driver mysql, got {$driver}");
        }

        $pdo->exec("SET time_zone = '+00:00'");

        self::$pdo = $pdo;

        return self::$pdo;
    }

    public static function transaction(callable $callback): mixed
    {
        $pdo = self::connection();
        $pdo->beginTransaction();
        try {
            $result = $callback($pdo);
            $pdo->commit();
            return $result;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}

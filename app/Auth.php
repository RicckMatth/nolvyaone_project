<?php
declare(strict_types=1);

final class Auth
{
    public static function user(): ?array
    {
        $bypassEnabled = AuthTestBypass::enabled();
        if ($bypassEnabled) {
            $id = AuthTestBypass::userId();
        } else {
            $id = $_SESSION['user_id'] ?? null;
        }

        if (!$id) {
            return null;
        }
        
        $stmt = Database::connection()->prepare('SELECT id, public_id, name, email, created_at FROM users WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $user = $stmt->fetch() ?: null;
        
        if ($bypassEnabled && $user === null) {
            throw new RuntimeException("Test bypass user with ID {$id} does not exist in database.");
        }
        
        return $user;
    }

    public static function requireUser(): array
    {
        $user = self::user();
        if (!$user) {
            if (str_starts_with($_SERVER['REQUEST_URI'] ?? '', '/api/')) {
                Response::json(['error' => 'Não autenticado.'], 401);
            }
            Response::redirect('/login.php');
        }
        return $user;
    }

    public static function attempt(string $email, string $password): bool
    {
        $email = mb_strtolower(trim($email));
        $ip = Security::clientIp();
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190 || strlen($password) > 4096) {
            return false;
        }
        if (RateLimiter::tooManyLoginAttempts($email, $ip)) {
            throw new InvalidArgumentException('Muitas tentativas. Aguarde alguns minutos e tente novamente.');
        }

        $stmt = Database::connection()->prepare('SELECT id, password_hash FROM users WHERE email = :email LIMIT 1');
        $stmt->execute([':email' => $email]);
        $row = $stmt->fetch();
        $ok = $row && password_verify($password, $row['password_hash']);
        RateLimiter::record($email, $ip, (bool)$ok);

        if (!$ok) {
            return false;
        }

        if (password_needs_rehash($row['password_hash'], PASSWORD_DEFAULT)) {
            $rehash = password_hash($password, PASSWORD_DEFAULT);
            $u = Database::connection()->prepare('UPDATE users SET password_hash = :hash, updated_at = NOW() WHERE id = :id');
            $u->execute([':hash' => $rehash, ':id' => $row['id']]);
        }

        $workspaceId = WorkspaceRepository::firstWorkspaceIdForUser((int)$row['id']);
        self::establishSession((int)$row['id'], $workspaceId);
        return true;
    }

    public static function register(string $name, string $email, string $password): int
    {
        $name = trim($name);
        $email = mb_strtolower(trim($email));
        if (mb_strlen($name) < 2 || mb_strlen($name) > 80) {
            throw new InvalidArgumentException('Informe um nome válido.');
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
            throw new InvalidArgumentException('Informe um e-mail válido.');
        }
        if (strlen($password) > 1024) {
            throw new InvalidArgumentException('A senha excede o tamanho permitido.');
        }
        if (mb_strlen($password) < 10) {
            throw new InvalidArgumentException('A senha precisa ter pelo menos 10 caracteres.');
        }

        return Database::transaction(function (PDO $pdo) use ($name, $email, $password): int {
            $check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
            $check->execute([':email' => $email]);
            if ($check->fetch()) {
                throw new InvalidArgumentException('Não foi possível criar a conta com esses dados. Se você já possui uma conta, tente entrar.');
            }

            $stmt = $pdo->prepare(
                'INSERT INTO users (public_id, name, email, password_hash, created_at, updated_at)
                 VALUES (:public_id, :name, :email, :password_hash, NOW(), NOW())'
            );
            $stmt->execute([
                ':public_id' => Security::randomPublicId(),
                ':name' => $name,
                ':email' => $email,
                ':password_hash' => password_hash($password, PASSWORD_DEFAULT),
            ]);
            $userId = (int)$pdo->lastInsertId();

            $ws = $pdo->prepare(
                'INSERT INTO workspaces (public_id, owner_id, name, locale, timezone, created_at, updated_at)
                 VALUES (:public_id, :owner_id, :name, :locale, :timezone, NOW(), NOW())'
            );
            $ws->execute([
                ':public_id' => Security::randomPublicId(),
                ':owner_id' => $userId,
                ':name' => 'Meu espaço',
                ':locale' => 'pt-BR',
                ':timezone' => 'America/Sao_Paulo',
            ]);
            $workspaceId = (int)$pdo->lastInsertId();

            $member = $pdo->prepare(
                'INSERT INTO workspace_members (workspace_id, user_id, role, created_at)
                 VALUES (:workspace_id, :user_id, :role, NOW())'
            );
            $member->execute([
                ':workspace_id' => $workspaceId,
                ':user_id' => $userId,
                ':role' => 'owner',
            ]);

            $state = $pdo->prepare(
                'INSERT INTO workspace_states (workspace_id, version, payload, updated_by, updated_at)
                 VALUES (:workspace_id, 0, NULL, :user_id, NOW())'
            );
            $state->execute([':workspace_id' => $workspaceId, ':user_id' => $userId]);

            $prefs = $pdo->prepare(
                'INSERT INTO workspace_preferences (workspace_id, onboarding_complete, onboarding_data, updated_at)
                 VALUES (:workspace_id, 0, NULL, NOW())'
            );
            $prefs->execute([':workspace_id' => $workspaceId]);

            self::auditWithPdo($pdo, $userId, $workspaceId, 'user_registered', []);
            return $userId;
        });
    }

    public static function loginUserId(int $userId): void
    {
        $workspaceId = WorkspaceRepository::firstWorkspaceIdForUser($userId);
        self::establishSession($userId, $workspaceId);
    }

    private static function establishSession(int $userId, int $workspaceId): void
    {
        if (!session_regenerate_id(true)) {
            throw new RuntimeException('Failed to regenerate session ID.');
        }
        Csrf::rotate();
        $_SESSION['user_id'] = $userId;
        $_SESSION['workspace_id'] = $workspaceId;
        self::auditSafely($userId, $workspaceId, 'login');
    }

    public static function logout(): void
    {
        $userId = $_SESSION['user_id'] ?? null;
        $workspaceId = $_SESSION['workspace_id'] ?? null;

        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => $params['samesite']
            ]);
        }
        session_destroy();

        if ($userId && $workspaceId) {
            self::auditSafely((int)$userId, (int)$workspaceId, 'logout');
        }
    }

    public static function audit(int $userId, int $workspaceId, string $event, array $meta = []): void
    {
        self::auditWithPdo(Database::connection(), $userId, $workspaceId, $event, $meta);
    }

    public static function auditSafely(int $userId, int $workspaceId, string $event, array $meta = []): void
    {
        try {
            self::audit($userId, $workspaceId, $event, $meta);
        } catch (Throwable $e) {
            Security::logException("audit.{$event}", $e);
        }
    }

    private static function auditWithPdo(PDO $pdo, int $userId, int $workspaceId, string $event, array $meta): void
    {
        $stmt = $pdo->prepare(
            'INSERT INTO audit_logs (user_id, workspace_id, event_type, ip_address, metadata, created_at)
             VALUES (:user_id, :workspace_id, :event_type, :ip_address, :metadata, NOW())'
        );
        $stmt->execute([
            ':user_id' => $userId,
            ':workspace_id' => $workspaceId,
            ':event_type' => $event,
            ':ip_address' => Security::clientIp(),
            ':metadata' => json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);
    }
}

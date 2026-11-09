<?php
declare(strict_types=1);
require_once __DIR__ . '/State.php';

function requestIsPost(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'; }
function safeEmail(string $email): string {
    $email = strtolower(trim($email));
    if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('Informe um e-mail válido.');
    return $email;
}
function checkAuthThrottle(string $email): void {
    $emailDigest = hash('sha256', $email);
    $ipDigest = hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? ''));
    $cutoff = date('Y-m-d H:i:s', time() - 15 * 60);
    $st = db()->prepare('SELECT COUNT(*) FROM auth_attempts WHERE attempted_at >= ? AND (identity_digest=? OR ip_digest=?)');
    $st->execute([$cutoff, $emailDigest, $ipDigest]);
    if ((int)$st->fetchColumn() >= 12) throw new DomainException('Muitas tentativas. Aguarde 15 minutos e tente novamente.');
}
function markAuthFailure(string $email): void {
    $st = db()->prepare('INSERT INTO auth_attempts(identity_digest,ip_digest) VALUES (?,?)');
    $st->execute([hash('sha256',$email),hash('sha256',(string)($_SERVER['REMOTE_ADDR']??''))]);
}
function signInUser(int $id): void {
    session_regenerate_id(true);
    $_SESSION['next_uid'] = $id;
    $_SESSION['next_csrf'] = bin2hex(random_bytes(32));
}
function registerUser(string $name, string $email, string $password): void {
    $name = trim($name); $email = safeEmail($email);
    if ((function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name)) < 2 || (function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name)) > 100) throw new InvalidArgumentException('Nome deve ter de 2 a 100 caracteres.');
    if (strlen($password) < 12 || strlen($password) > 1024) throw new InvalidArgumentException('Escolha uma senha com pelo menos 12 caracteres.');
    checkAuthThrottle($email);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('INSERT INTO users(email,display_name,password_hash,created_at,updated_at) VALUES (?,?,?,NOW(),NOW())');
        $stmt->execute([$email,$name,password_hash($password,PASSWORD_DEFAULT)]);
        $id = (int)$pdo->lastInsertId();
        $stmt = $pdo->prepare('INSERT INTO user_states(user_id,version,payload) VALUES (?,1,?)');
        $stmt->execute([$id,json_encode(initialState(),JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
        $pdo->commit();
        signInUser($id);
    } catch (PDOException $e) {
        $pdo->rollBack();
        if ($e->getCode() === '23000') throw new DomainException('E-mail já cadastrado. Entre com sua conta.');
        throw $e;
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
}
function loginUser(string $email, string $password): void {
    $email = safeEmail($email);
    checkAuthThrottle($email);
    $st = db()->prepare('SELECT id,password_hash FROM users WHERE email=?');
    $st->execute([$email]); $row = $st->fetch();
    if (!$row || !password_verify($password, (string)$row['password_hash'])) {
        markAuthFailure($email);
        throw new DomainException('E-mail ou senha inválidos.');
    }
    if (password_needs_rehash($row['password_hash'], PASSWORD_DEFAULT)) {
        $update = db()->prepare('UPDATE users SET password_hash=? WHERE id=?');
        $update->execute([password_hash($password,PASSWORD_DEFAULT),(int)$row['id']]);
    }
    signInUser((int)$row['id']);
}
function currentDisplayName(int $id): string {
    $st = db()->prepare('SELECT display_name FROM users WHERE id=?');
    $st->execute([$id]);
    return (string) ($st->fetchColumn() ?: 'Minha conta');
}



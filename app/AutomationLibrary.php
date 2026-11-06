<?php
declare(strict_types=1);

/**
 * Biblioteca compartilhada de scripts para Pacific Automate.
 * Nada aqui executa JavaScript: gera somente downloads para importação manual.
 */
final class AutomationLibrary
{
    public static function isAdmin(array $user): bool
    {
        $email = mb_strtolower(trim((string)($user['email'] ?? '')));
        if ($email === '') return false;
        $allowed = explode(',', (string)(Env::get('AUTOMATIONS_ADMIN_EMAILS', '') ?? ''));
        foreach ($allowed as $item) {
            if ($email === mb_strtolower(trim($item))) return true;
        }
        return false;
    }

    public static function schemaReady(): bool
    {
        $statement = Database::connection()->query(
            "SELECT COUNT(*) FROM information_schema.tables
             WHERE table_schema = DATABASE() AND table_name IN ('community_automations','community_automation_reviews')"
        );
        return (int)$statement->fetchColumn() === 2;
    }

    public static function normalizeMatch(string $value): string
    {
        $value = trim($value);
        if ($value === '' || strlen($value) > 255 || preg_match('/[\s#?]/', $value)) {
            throw new InvalidArgumentException('Informe um domínio ou padrão @match válido.');
        }
        if (preg_match('/^[a-z0-9.-]+$/i', $value)) $value = '*://' . $value . '/*';
        if (!preg_match('~^(\*|https|http)://(\*\.)?([a-z0-9.-]+)(/[^\s]*)?$~i', $value, $m)) {
            throw new InvalidArgumentException('Use um padrão como https://exemplo.com/*.');
        }
        $scheme = strtolower($m[1]);
        $wildcard = $m[2] ?? '';
        $host = strtolower($m[3]);
        $path = !empty($m[4]) ? $m[4] : '/*';
        $parts = explode('.', $host);
        if ($host === '*' || str_contains($host, '..')
            || ($wildcard !== '' && $host === 'localhost')
            || ($scheme === '*' && $host === 'localhost')
            || (count($parts) === 1 && $host !== 'localhost')
            || count(array_filter($parts, static fn(string $p): bool => $p === '' || str_starts_with($p, '-') || str_ends_with($p, '-'))) > 0
            || strpbrk($path, '\\<>') !== false) {
            throw new InvalidArgumentException('Domínio ou caminho não permitido pelo Pacific Automate.');
        }
        return $scheme . '://' . $wildcard . $host . $path;
    }

    private static function validate(array $input): array
    {
        $title = $input['title'] ?? null;
        $description = $input['description'] ?? null;
        $pattern = $input['match'] ?? null;
        $code = $input['code'] ?? null;
        if (!is_string($title) || !is_string($description) || !is_string($pattern) || !is_string($code)) {
            throw new InvalidArgumentException('Preencha título, descrição, domínio e código.');
        }
        $title = trim($title);
        $description = trim($description);
        $code = trim(str_replace("\r\n", "\n", $code));
        if (mb_strlen($title) < 3 || mb_strlen($title) > 120
            || mb_strlen($description) > 1000
            || strlen($code) < 10 || strlen($code) > 100000) {
            throw new InvalidArgumentException('Título de 3 a 120 caracteres, descrição até 1000 e código até 100 KB.');
        }
        if (preg_match('/^\s*\/\/\s*==UserScript==/mi', $code)) {
            throw new InvalidArgumentException('Informe apenas o código JavaScript. O cabeçalho UserScript é gerado automaticamente.');
        }
        return [$title, $description, self::normalizeMatch($pattern), $code];
    }

    private static function id(string $id): string
    {
        if (!preg_match('/^[a-f0-9]{32}$/', $id)) {
            throw new InvalidArgumentException('Identificador inválido.');
        }
        return $id;
    }

    private static function oneLocked(PDO $pdo, string $id): array
    {
        $stmt = $pdo->prepare('SELECT * FROM community_automations WHERE public_id = :id LIMIT 1 FOR UPDATE');
        $stmt->execute([':id' => self::id($id)]);
        $item = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$item) throw new OutOfBoundsException('Automação não encontrada.');
        return $item;
    }

    public static function browse(int $userId, bool $admin): array
    {
        $pdo = Database::connection();
        $catalog = $pdo->query(
            "SELECT a.public_id AS id, a.title, a.description, a.match_pattern AS `match`,
                    a.created_at, a.published_at, a.revision, u.name AS author
             FROM community_automations a
             INNER JOIN users u ON u.id = a.owner_user_id
             WHERE a.status = 'approved'
             ORDER BY a.published_at DESC, a.id DESC LIMIT 200"
        )->fetchAll(PDO::FETCH_ASSOC);
        $mineStmt = $pdo->prepare(
            "SELECT public_id AS id, title, description, match_pattern AS `match`, status,
                    revision, review_notes, updated_at, published_at
             FROM community_automations WHERE owner_user_id = :user ORDER BY updated_at DESC LIMIT 200"
        );
        $mineStmt->execute([':user' => $userId]);
        $mine = $mineStmt->fetchAll(PDO::FETCH_ASSOC);
        $queue = [];
        if ($admin) {
            $queue = $pdo->query(
                "SELECT a.public_id AS id, a.title, a.description, a.match_pattern AS `match`,
                        a.revision, a.created_at, a.updated_at, u.name AS author, u.email AS authorEmail
                 FROM community_automations a
                 INNER JOIN users u ON u.id = a.owner_user_id
                 WHERE a.status = 'pending' ORDER BY a.updated_at ASC LIMIT 200"
            )->fetchAll(PDO::FETCH_ASSOC);
        }
        return ['catalog' => $catalog, 'mine' => $mine, 'queue' => $queue, 'admin' => $admin];
    }

    public static function detail(string $id, int $userId, bool $admin): array
    {
        $stmt = Database::connection()->prepare('SELECT * FROM community_automations WHERE public_id = :id LIMIT 1');
        $stmt->execute([':id' => self::id($id)]);
        $r = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$r) throw new OutOfBoundsException('Automação não encontrada.');
        if ($r['status'] !== 'approved' && (int)$r['owner_user_id'] !== $userId && !$admin) {
            throw new DomainException('Sem permissão para consultar esta automação.');
        }
        return [
            'id' => $r['public_id'], 'title' => $r['title'], 'description' => $r['description'],
            'match' => $r['match_pattern'], 'code' => $r['script_code'],
            'status' => $r['status'], 'revision' => (int)$r['revision'],
            'reviewNotes' => $r['review_notes'],
            'canEdit' => (int)$r['owner_user_id'] === $userId,
        ];
    }

    public static function save(int $userId, array $input): array
    {
        [$title, $description, $pattern, $code] = self::validate($input);
        $id = $input['id'] ?? null;
        if ($id !== null && !is_string($id)) throw new InvalidArgumentException('ID inválido.');
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            if ($id === null) {
                $id = Security::randomPublicId();
                $stmt = $pdo->prepare(
                    "INSERT INTO community_automations
                     (public_id, owner_user_id, title, description, match_pattern, script_code, status, revision, created_at, updated_at)
                     VALUES (:id,:owner,:title,:description,:match,:code,'draft',1,NOW(),NOW())"
                );
                $stmt->execute([':id' => $id, ':owner' => $userId, ':title' => $title,
                    ':description' => $description, ':match' => $pattern, ':code' => $code]);
            } else {
                $row = self::oneLocked($pdo, $id);
                if ((int)$row['owner_user_id'] !== $userId) throw new DomainException('Somente o autor pode editar.');
                if (!is_int($input['revision'] ?? null) || (int)$row['revision'] !== $input['revision']) {
                    throw new OverflowException('Esta automação mudou. Atualize antes de salvar.');
                }
                $stmt = $pdo->prepare(
                    "UPDATE community_automations SET title=:title,description=:description,match_pattern=:match,
                     script_code=:code,status='draft',revision=revision+1,reviewed_by=NULL,reviewed_at=NULL,
                     review_notes=NULL,published_at=NULL,updated_at=NOW() WHERE public_id=:id"
                );
                $stmt->execute([':title' => $title, ':description' => $description, ':match' => $pattern,
                    ':code' => $code, ':id' => $id]);
            }
            $pdo->commit();
            return self::detail($id, $userId, false);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }

    public static function submit(int $userId, string $id, int $revision): void
    {
        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "UPDATE community_automations SET status='pending',review_notes=NULL,updated_at=NOW()
             WHERE public_id=:id AND owner_user_id=:user AND revision=:rev AND status IN ('draft','rejected')"
        );
        $stmt->execute([':id' => self::id($id), ':user' => $userId, ':rev' => $revision]);
        if ($stmt->rowCount() !== 1) throw new OverflowException('Revise o rascunho antes de enviar ou atualize a página.');
    }

    public static function review(int $adminId, string $id, int $revision, string $decision, string $notes): void
    {
        if (!in_array($decision, ['approved', 'rejected'], true)) {
            throw new InvalidArgumentException('Decisão inválida.');
        }
        $notes = trim($notes);
        if (mb_strlen($notes) > 1000 || ($decision === 'rejected' && mb_strlen($notes) < 10)) {
            throw new InvalidArgumentException('Explique a rejeição (10 a 1000 caracteres).');
        }
        $pdo = Database::connection();
        $pdo->beginTransaction();
        try {
            $row = self::oneLocked($pdo, $id);
            if ($row['status'] !== 'pending' || (int)$row['revision'] !== $revision) {
                throw new OverflowException('O envio foi alterado. Atualize a fila de revisão.');
            }
            if ((int)$row['owner_user_id'] === $adminId) {
                throw new DomainException('Um administrador não pode aprovar sua própria automação.');
            }
            $stmt = $pdo->prepare(
                "UPDATE community_automations SET status=:status, reviewed_by=:admin, reviewed_at=NOW(),
                 review_notes=:notes, published_at=CASE WHEN :published='approved' THEN NOW() ELSE NULL END,
                 updated_at=NOW() WHERE id=:id"
            );
            $stmt->execute([':status' => $decision, ':admin' => $adminId, ':notes' => $notes,
                ':published' => $decision, ':id' => $row['id']]);
            $log = $pdo->prepare(
                'INSERT INTO community_automation_reviews (automation_id,revision,admin_user_id,decision,notes,created_at)
                 VALUES (:id,:revision,:admin,:decision,:notes,NOW())'
            );
            $log->execute([':id' => $row['id'], ':revision' => $revision, ':admin' => $adminId,
                ':decision' => $decision, ':notes' => $notes]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }

    public static function download(string $id, int $userId, bool $admin): array
    {
        $r = self::detail($id, $userId, $admin);
        if ($r['status'] !== 'approved' && !$r['canEdit'] && !$admin) {
            throw new DomainException('Esta automação ainda não foi aprovada.');
        }
        $safe = static fn(string $s): string => trim(preg_replace('/[\r\n\x00-\x1F\x7F]+/u', ' ', $s) ?? '');
        $header = "// ==UserScript==\n"
            . "// @name " . $safe($r['title']) . "\n"
            . "// @namespace https://nolvyaone.com.br/\n"
            . "// @version " . $r['revision'] . ".0\n"
            . "// @description " . $safe($r['description']) . "\n"
            . "// @match " . $r['match'] . "\n"
            . "// @grant none\n"
            . "// ==/UserScript==\n\n";
        $filename = 'nolvya-' . substr($id, 0, 12) . '.user.js';
        return [$filename, $header . $r['code'] . "\n"];
    }
}

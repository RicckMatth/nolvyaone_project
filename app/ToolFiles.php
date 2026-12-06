<?php
declare(strict_types=1);
require_once __DIR__ . '/Bootstrap.php';

const TOOL_FILES_ALLOWED_SLUGS = [
    'wordcraft',
    'deckcraft',
    'designcraft',
    'figcraft',
    'vectorcraft',
    'pdfcraft',
    'materialcraft',
    'gridcraft',
    'lightcraft',
    'grapesjs',
];

const TOOL_FILES_MAX_BYTES = 15 * 1024 * 1024;
const TOOL_STORAGE_QUOTA_BYTES = 250 * 1024 * 1024;
const TOOL_STORAGE_CYCLE_SECONDS = 7 * 86400;
const TOOL_STORAGE_PERSISTENT_SLUG = 'wordcraft';

function ensureToolFilesTable(PDO $pdo): void
{
    static $ready = false;
    if ($ready) {
        return;
    }
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS tool_files (
            id VARCHAR(64) NOT NULL PRIMARY KEY,
            user_id BIGINT UNSIGNED NOT NULL,
            tool_slug VARCHAR(32) NOT NULL,
            filename VARCHAR(180) NOT NULL,
            mime VARCHAR(120) NOT NULL DEFAULT "application/octet-stream",
            byte_size INT UNSIGNED NOT NULL,
            payload LONGBLOB NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_tool_files_user_tool (user_id, tool_slug, updated_at),
            CONSTRAINT fk_tool_files_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS tool_storage_cycles (
            user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
            cycle_started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_reset_at TIMESTAMP NULL DEFAULT NULL,
            CONSTRAINT fk_tool_cycle_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    $ready = true;
}

function syncToolStorageCycle(PDO $pdo, int $uid): array
{
    ensureToolFilesTable($pdo);
    $st = $pdo->prepare('SELECT UNIX_TIMESTAMP(cycle_started_at) AS started_ts, UNIX_TIMESTAMP(last_reset_at) AS reset_ts FROM tool_storage_cycles WHERE user_id = ? LIMIT 1');
    $st->execute([$uid]);
    $row = $st->fetch();
    $now = time();
    $justReset = false;

    if (!is_array($row)) {
        $ins = $pdo->prepare('INSERT IGNORE INTO tool_storage_cycles (user_id, cycle_started_at) VALUES (?, FROM_UNIXTIME(?))');
        $ins->execute([$uid, $now]);
        $startedTs = $now;
    } else {
        $startedTs = (int) $row['started_ts'];
        if ($now >= ($startedTs + TOOL_STORAGE_CYCLE_SECONDS)) {
            $del = $pdo->prepare('DELETE FROM tool_files WHERE user_id = ? AND tool_slug <> ?');
            $del->execute([$uid, TOOL_STORAGE_PERSISTENT_SLUG]);
            $upd = $pdo->prepare('UPDATE tool_storage_cycles SET cycle_started_at = FROM_UNIXTIME(?), last_reset_at = FROM_UNIXTIME(?) WHERE user_id = ?');
            $upd->execute([$now, $now, $uid]);
            $startedTs = $now;
            $justReset = true;
        }
    }

    $usedStmt = $pdo->prepare('SELECT COALESCE(SUM(byte_size), 0) FROM tool_files WHERE user_id = ? AND tool_slug <> ?');
    $usedStmt->execute([$uid, TOOL_STORAGE_PERSISTENT_SLUG]);
    $usedBytes = (int) $usedStmt->fetchColumn();
    $resetsTs = $startedTs + TOOL_STORAGE_CYCLE_SECONDS;

    return [
        'usedBytes' => $usedBytes,
        'limitBytes' => TOOL_STORAGE_QUOTA_BYTES,
        'remainingBytes' => max(0, TOOL_STORAGE_QUOTA_BYTES - $usedBytes),
        'cycleStartedAt' => gmdate('c', $startedTs),
        'resetsAt' => gmdate('c', $resetsTs),
        'secondsRemaining' => max(0, $resetsTs - $now),
        'justReset' => $justReset,
    ];
}

/**
 * Docs use permanent storage and do not count against the temporary tool allowance.
 * The per-upload safety limit still applies to all tools.
 */
function toolStorageQuota(PDO $pdo, int $uid, ?string $toolSlug = null): array
{
    if ($toolSlug !== TOOL_STORAGE_PERSISTENT_SLUG) {
        return syncToolStorageCycle($pdo, $uid);
    }
    ensureToolFilesTable($pdo);
    $st = $pdo->prepare('SELECT COALESCE(SUM(byte_size), 0) FROM tool_files WHERE user_id = ? AND tool_slug = ?');
    $st->execute([$uid, TOOL_STORAGE_PERSISTENT_SLUG]);
    return [
        'usedBytes' => (int) $st->fetchColumn(),
        'limitBytes' => null,
        'remainingBytes' => null,
        'cycleStartedAt' => null,
        'resetsAt' => null,
        'secondsRemaining' => null,
        'justReset' => false,
        'persistent' => true,
    ];
}

function normalizeToolSlug(mixed $raw): string
{
    $slug = strtolower(trim((string) $raw));
    if (!in_array($slug, TOOL_FILES_ALLOWED_SLUGS, true)) {
        throw new InvalidArgumentException('Ferramenta inválida.');
    }
    return $slug;
}

function sanitizeToolFilename(string $raw): string
{
    $name = basename(str_replace(["\0", '\\', '/'], ['_', '_', '_'], trim($raw)));
    $name = preg_replace('/[^\p{L}\p{N}._\- ()]+/u', '_', $name) ?? 'arquivo';
    $name = trim($name, " .\t\n\r");
    if ($name === '') {
        $name = 'arquivo-' . date('Ymd-His');
    }
    if (function_exists('mb_substr')) {
        $name = mb_substr($name, 0, 180, 'UTF-8');
    } else {
        $name = substr($name, 0, 180);
    }
    return $name;
}

function sanitizeToolMime(string $raw): string
{
    $mime = strtolower(trim(explode(';', $raw, 2)[0]));
    if ($mime === '' || !preg_match('/^[a-z0-9][a-z0-9.+\-\/]{1,100}$/', $mime)) {
        return 'application/octet-stream';
    }
    return $mime;
}

function listToolFiles(PDO $pdo, int $uid, ?string $toolSlug = null): array
{
    ensureToolFilesTable($pdo);
    if ($toolSlug !== null && $toolSlug !== '') {
        $slug = normalizeToolSlug($toolSlug);
        $st = $pdo->prepare(
            'SELECT id, tool_slug, filename, mime, byte_size, created_at, updated_at
             FROM tool_files
             WHERE user_id = ? AND tool_slug = ?
             ORDER BY updated_at DESC, created_at DESC
             LIMIT 100'
        );
        $st->execute([$uid, $slug]);
    } else {
        $st = $pdo->prepare(
            'SELECT id, tool_slug, filename, mime, byte_size, created_at, updated_at
             FROM tool_files
             WHERE user_id = ?
             ORDER BY updated_at DESC, created_at DESC
             LIMIT 150'
        );
        $st->execute([$uid]);
    }
    return array_map(static fn(array $r): array => [
        'id' => (string) $r['id'],
        'tool' => (string) $r['tool_slug'],
        'filename' => (string) $r['filename'],
        'mime' => (string) $r['mime'],
        'size' => (int) $r['byte_size'],
        'createdAt' => (string) $r['created_at'],
        'updatedAt' => (string) $r['updated_at'],
    ], $st->fetchAll());
}

function saveToolFile(PDO $pdo, int $uid, string $toolSlug, string $filename, string $mime, string $bytes): array
{
    $slug = normalizeToolSlug($toolSlug);
    ensureToolFilesTable($pdo);
    $quota = $slug === TOOL_STORAGE_PERSISTENT_SLUG ? null : syncToolStorageCycle($pdo, $uid);
    $cleanName = sanitizeToolFilename($filename);
    $cleanMime = sanitizeToolMime($mime);
    $size = strlen($bytes);
    if ($size < 1) {
        throw new InvalidArgumentException('Arquivo vazio.');
    }
    if ($size > TOOL_FILES_MAX_BYTES) {
        throw new InvalidArgumentException('Arquivo excede o limite de 15 MB por envio.');
    }

    $check = $pdo->prepare('SELECT id, byte_size FROM tool_files WHERE user_id = ? AND tool_slug = ? AND filename = ? LIMIT 1');
    $check->execute([$uid, $slug, $cleanName]);
    $existing = $check->fetch();
    $existingId = is_array($existing) ? (string) $existing['id'] : '';
    $existingSize = is_array($existing) ? (int) $existing['byte_size'] : 0;

    if ($quota !== null && ($quota['usedBytes'] - $existingSize) + $size > TOOL_STORAGE_QUOTA_BYTES) {
        throw new InvalidArgumentException('Limite de 250 MB de armazenamento temporário atingido. Baixe o backup completo ou exclua arquivos antes de salvar.');
    }

    if ($existingId !== '') {
        $upd = $pdo->prepare(
            'UPDATE tool_files SET mime = ?, byte_size = ?, payload = ?, updated_at = NOW() WHERE id = ? AND user_id = ?'
        );
        $upd->execute([$cleanMime, $size, $bytes, $existingId, $uid]);
        $id = $existingId;
    } else {
        $id = bin2hex(random_bytes(16));
        $ins = $pdo->prepare(
            'INSERT INTO tool_files (id, user_id, tool_slug, filename, mime, byte_size, payload)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $ins->execute([$id, $uid, $slug, $cleanName, $cleanMime, $size, $bytes]);
    }

    return [
        'id' => $id,
        'tool' => $slug,
        'filename' => $cleanName,
        'mime' => $cleanMime,
        'size' => $size,
    ];
}

function getToolFile(PDO $pdo, int $uid, string $id): ?array
{
    ensureToolFilesTable($pdo);
    if (!preg_match('/^[a-f0-9]{16,64}$/', $id)) {
        return null;
    }
    $st = $pdo->prepare(
        'SELECT id, tool_slug, filename, mime, byte_size, payload
         FROM tool_files
         WHERE id = ? AND user_id = ?
         LIMIT 1'
    );
    $st->execute([$id, $uid]);
    $row = $st->fetch();
    return is_array($row) ? $row : null;
}

function deleteToolFile(PDO $pdo, int $uid, string $id): bool
{
    ensureToolFilesTable($pdo);
    if (!preg_match('/^[a-f0-9]{16,64}$/', $id)) {
        return false;
    }
    $st = $pdo->prepare('DELETE FROM tool_files WHERE id = ? AND user_id = ?');
    $st->execute([$id, $uid]);
    return $st->rowCount() > 0;
}

/**
 * Gera um arquivo ZIP padrão em PHP puro (sem depender de ext-zip na hospedagem).
 */
function buildToolBackupZip(PDO $pdo, int $uid, ?string $toolSlug = null): string
{
    ensureToolFilesTable($pdo);
    $slug = $toolSlug !== null && $toolSlug !== '' ? normalizeToolSlug($toolSlug) : null;
    $filter = $slug === null ? 'user_id = ?' : 'user_id = ? AND tool_slug = ?';
    $params = $slug === null ? [$uid] : [$uid, $slug];
    // The legacy ZIP builder buffers its contents. Do not load an unbounded permanent library into memory.
    $sizeCheck = $pdo->prepare('SELECT COALESCE(SUM(byte_size), 0) AS bytes, COUNT(*) AS entries FROM tool_files WHERE ' . $filter);
    $sizeCheck->execute($params);
    $stats = $sizeCheck->fetch(PDO::FETCH_ASSOC);
    if ((int) ($stats['bytes'] ?? 0) > TOOL_STORAGE_QUOTA_BYTES || (int) ($stats['entries'] ?? 0) > 10000) {
        throw new InvalidArgumentException('Backup em lote excede o limite de exportação. Baixe os documentos individualmente.');
    }
    $st = $pdo->prepare(
        'SELECT tool_slug, filename, payload, UNIX_TIMESTAMP(updated_at) AS ts
         FROM tool_files
         WHERE ' . $filter . '
         ORDER BY tool_slug ASC, filename ASC'
    );
    $st->execute($params);
    $rows = $st->fetchAll();
    if (!$rows) {
        throw new InvalidArgumentException('Nenhum arquivo salvo nas ferramentas para gerar backup.');
    }

    $dataBuffer = '';
    $centralDir = '';
    $offset = 0;
    $usedNames = [];
    $count = 0;

    foreach ($rows as $row) {
        $entryName = $row['tool_slug'] . '/' . $row['filename'];
        if (isset($usedNames[$entryName])) {
            $usedNames[$entryName]++;
            $entryName = $row['tool_slug'] . '/' . $usedNames[$entryName] . '_' . $row['filename'];
        } else {
            $usedNames[$entryName] = 1;
        }

        $data = (string) $row['payload'];
        $len = strlen($data);
        $crc = crc32($data) & 0xffffffff;
        $nameLen = strlen($entryName);
        $ts = (int) ($row['ts'] ?: time());
        $dt = getdate($ts);
        $dosTime = (($dt['hours'] & 0x1f) << 11) | (($dt['minutes'] & 0x3f) << 5) | (($dt['seconds'] >> 1) & 0x1f);
        $dosDate = ((max(1980, $dt['year']) - 1980) << 9) | (($dt['mon'] & 0x0f) << 5) | ($dt['mday'] & 0x1f);

        $localHeader = pack(
            'VvvvvvVVVvv',
            0x04034b50,
            20,
            0x0800,
            0,
            $dosTime,
            $dosDate,
            $crc,
            $len,
            $len,
            $nameLen,
            0
        ) . $entryName;

        $centralHeader = pack(
            'VvvvvvvVVVvvvvvVV',
            0x02014b50,
            20,
            20,
            0x0800,
            0,
            $dosTime,
            $dosDate,
            $crc,
            $len,
            $len,
            $nameLen,
            0,
            0,
            0,
            0,
            0,
            $offset
        ) . $entryName;

        $dataBuffer .= $localHeader . $data;
        $centralDir .= $centralHeader;
        $offset += strlen($localHeader) + $len;
        $count++;
    }

    $endOfCentral = pack(
        'VvvvvVVv',
        0x06054b50,
        0,
        0,
        $count,
        $count,
        strlen($centralDir),
        strlen($dataBuffer),
        0
    );

    return $dataBuffer . $centralDir . $endOfCentral;
}

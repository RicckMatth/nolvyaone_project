<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/ToolFiles.php';

$uid = requireUser();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $pdo = db();
        $tool = isset($_GET['tool']) ? trim((string) $_GET['tool']) : null;
        $tool = $tool !== null && $tool !== '' ? normalizeToolSlug($tool) : null;
        $action = (string) ($_GET['action'] ?? '');
        $quota = toolStorageQuota($pdo, $uid, $tool);
        if ($action === 'backup') {
            $zipBytes = buildToolBackupZip($pdo, $uid, $tool);
            secureHeaders(false);
            $zipName = 'nolvya-ferramentas-backup-' . gmdate('Y-m-d') . '.zip';
            header('Content-Type: application/zip');
            header('Content-Disposition: attachment; filename="' . $zipName . '"');
            header('Content-Length: ' . (string) strlen($zipBytes));
            echo $zipBytes;
            exit;
        }

        $id = (string) ($_GET['id'] ?? '');
        if ($id !== '') {
            $file = getToolFile($pdo, $uid, $id);
            if ($file === null) {
                respondJson(['error' => 'NOT_FOUND', 'message' => 'Arquivo não encontrado.'], 404);
            }
            secureHeaders(false);
            $safeName = str_replace('"', '', (string) $file['filename']);
            header('Content-Type: application/octet-stream');
            header('Content-Disposition: attachment; filename="' . $safeName . '"');
            header('Content-Length: ' . (string) $file['byte_size']);
            echo (string) $file['payload'];
            exit;
        }

        respondJson([
            'ok' => true,
            'csrf' => csrf(),
            'quota' => $quota,
            'files' => listToolFiles($pdo, $uid, $tool),
        ]);
    } catch (InvalidArgumentException $e) {
        respondJson(['error' => 'INVALID_INPUT', 'message' => $e->getMessage()], 422);
    } catch (Throwable $e) {
        error_log('[nolvya] GET tool-files: ' . $e->getMessage());
        respondJson(['error' => 'SERVER_ERROR', 'message' => 'Não foi possível carregar os arquivos na nuvem.'], 500);
    }
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: GET, POST');
    respondJson(['error' => 'METHOD_NOT_ALLOWED'], 405);
}

try {
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf'] ?? null));
    $pdo = db();

    if (isset($_FILES['file']) && is_array($_FILES['file'])) {
        $upload = $_FILES['file'];
        if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new InvalidArgumentException('Falha ao enviar o arquivo.');
        }
        $bytes = @file_get_contents((string) ($upload['tmp_name'] ?? ''));
        if (!is_string($bytes)) {
            throw new InvalidArgumentException('Não foi possível ler o arquivo enviado.');
        }
        $tool = (string) ($_POST['tool'] ?? '');
        $filename = (string) ($_POST['filename'] ?? ($upload['name'] ?? 'arquivo'));
        $mime = (string) ($_POST['mime'] ?? ($upload['type'] ?? 'application/octet-stream'));
        $saved = saveToolFile($pdo, $uid, $tool, $filename, $mime, $bytes);
        respondJson(['ok' => true, 'file' => $saved, 'quota' => toolStorageQuota($pdo, $uid, $saved['tool'])], 201);
    }

    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    if (str_contains($contentType, 'application/json')) {
        $raw = file_get_contents('php://input', false, null, 0, 65536);
        $decoded = is_string($raw) ? json_decode($raw, true, 16, JSON_THROW_ON_ERROR) : null;
        if (!is_array($decoded)) {
            throw new InvalidArgumentException('Requisição inválida.');
        }
        if (($decoded['action'] ?? '') === 'delete') {
            $deleted = deleteToolFile($pdo, $uid, (string) ($decoded['id'] ?? ''));
            if (!$deleted) {
                respondJson(['error' => 'NOT_FOUND', 'message' => 'Arquivo não encontrado.'], 404);
            }
            respondJson(['ok' => true, 'quota' => syncToolStorageCycle($pdo, $uid)]);
        }
        throw new InvalidArgumentException('Ação inválida.');
    }

    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > TOOL_FILES_MAX_BYTES) {
        respondJson(['error' => 'PAYLOAD_TOO_LARGE', 'message' => 'Arquivo excede o limite de 15 MB por envio.'], 413);
    }
    $bytes = file_get_contents('php://input', false, null, 0, TOOL_FILES_MAX_BYTES + 1);
    if (!is_string($bytes) || strlen($bytes) > TOOL_FILES_MAX_BYTES) {
        respondJson(['error' => 'PAYLOAD_TOO_LARGE', 'message' => 'Arquivo excede o limite de 15 MB por envio.'], 413);
    }
    $tool = (string) ($_SERVER['HTTP_X_TOOL_SLUG'] ?? ($_GET['tool'] ?? ''));
    $filename = rawurldecode((string) ($_SERVER['HTTP_X_FILENAME'] ?? ($_GET['filename'] ?? 'arquivo')));
    $mime = $contentType !== '' ? $contentType : 'application/octet-stream';
    $saved = saveToolFile($pdo, $uid, $tool, $filename, $mime, $bytes);
    respondJson(['ok' => true, 'file' => $saved, 'quota' => toolStorageQuota($pdo, $uid, $saved['tool'])], 201);
} catch (DomainException $e) {
    respondJson(['error' => 'FORBIDDEN', 'message' => $e->getMessage()], 403);
} catch (JsonException | InvalidArgumentException $e) {
    respondJson(['error' => 'INVALID_INPUT', 'message' => $e->getMessage()], 422);
} catch (Throwable $e) {
    error_log('[nolvya] POST tool-files: ' . $e->getMessage());
    respondJson(['error' => 'SERVER_ERROR', 'message' => 'Falha ao salvar o arquivo na nuvem.'], 500);
}

<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';

$user = Auth::requireUser();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::json(['error' => 'Método não permitido.'], 405);
}
$raw = file_get_contents('php://input') ?: '';
if (strlen($raw) > 2048) {
    Response::json(['error' => 'Payload muito grande.'], 413);
}
try {
    $input = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
} catch (Throwable) {
    Response::json(['error' => 'JSON inválido.'], 400);
}
if (!is_array($input)) {
    Response::json(['error' => 'Payload inválido.'], 422);
}
Csrf::requireValid($input['csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null));

try {
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    WorkspacePolicy::requireWriteState($workspace['role'] ?? null);
    $version = $input['version'] ?? null;
    if (!is_int($version) || $version < 0 || $version >= 4294967295) {
        Response::json(['error' => 'Versão inválida.'], 422);
    }
    $result = WorkspaceSnapshotService::capture((int)$workspace['id'], $version);
    Response::json(['ok' => true] + $result);
} catch (WorkspaceVersionConflictException $e) {
    Response::json(['error' => 'CONFLICT', 'currentVersion' => $e->currentVersion()], 409);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'FORBIDDEN'], 403);
} catch (Throwable $e) {
    $requestId = Security::logException('snapshot', $e);
    Response::json(['error' => 'Não foi possível criar o ponto de recuperação. Código: ' . $requestId], 500);
}

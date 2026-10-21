<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';

$user = Auth::requireUser();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'POST'], true)) {
    Response::json(['error' => 'Metodo nao permitido.'], 405);
}
try {
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    WorkspacePolicy::requireWriteState($workspace['role'] ?? null);
    $workspaceId = (int)$workspace['id'];
    if ($method === 'GET') {
        Response::json(['ok' => true, 'snapshots' => WorkspaceSnapshotService::recent($workspaceId)]);
    }

    $raw = file_get_contents('php://input') ?: '';
    if (strlen($raw) > 2048) Response::json(['error' => 'Payload muito grande.'], 413);
    try {
        $input = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
    } catch (Throwable) {
        Response::json(['error' => 'JSON invalido.'], 400);
    }
    if (!is_array($input)) Response::json(['error' => 'Payload invalido.'], 422);
    Csrf::requireValid($input['csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null));
    $snapshotId = $input['snapshotId'] ?? null;
    $version = $input['version'] ?? null;
    $confirmation = $input['confirmation'] ?? null;
    if (!is_int($snapshotId) || $snapshotId <= 0 || !is_int($version) ||
        $version < 0 || $version >= 4294967295 || $confirmation !== 'RESTAURAR') {
        Response::json(['error' => 'Confirmacao ou parametros invalidos.'], 422);
    }
    $newVersion = WorkspaceSnapshotService::restore($workspaceId, (int)$user['id'], $snapshotId, $version);
    Response::json(['ok' => true, 'version' => $newVersion, 'reloadRequired' => true]);
} catch (WorkspaceVersionConflictException $e) {
    Response::json(['error' => 'CONFLICT', 'currentVersion' => $e->currentVersion()], 409);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'FORBIDDEN'], 403);
} catch (LengthException|InvalidArgumentException $e) {
    Response::json(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    $requestId = Security::logException('snapshot_restore', $e);
    Response::json(['error' => 'Falha na recuperacao. Codigo: ' . $requestId], 500);
}

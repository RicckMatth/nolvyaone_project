<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/app/bootstrap.php';

$user = Auth::requireUser();
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST'], true)) {
    Response::json(['error'=>'METHOD_NOT_ALLOWED'], 405);
}
try {
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    $workspaceId = (int)$workspace['id'];
    $canWrite = WorkspacePolicy::canWriteState($workspace['role'] ?? null);
    if ($method === 'GET') {
        $id = $_GET['id'] ?? null;
        if ($id === null) {
            Response::json(['items'=>SpreadsheetRepository::list($workspaceId), 'canWrite'=>$canWrite]);
        }
        if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/', $id)) {
            Response::json(['error'=>'INVALID_ID'], 422);
        }
        $sheet = SpreadsheetRepository::find($workspaceId, $id);
        if ($sheet === null) Response::json(['error'=>'NOT_FOUND'], 404);
        Response::json(['item'=>$sheet, 'canWrite'=>$canWrite]);
    }

    $raw = file_get_contents('php://input');
    if (!is_string($raw) || strlen($raw) > 2 * 1024 * 1024 + 16384) {
        Response::json(['error'=>'PAYLOAD_TOO_LARGE'], 413);
    }
    try {
        $input = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        Response::json(['error'=>'INVALID_JSON'], 400);
    }
    if (!is_array($input)) Response::json(['error'=>'INVALID_JSON'], 400);
    Csrf::requireValid($input['csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null));
    WorkspacePolicy::requireWriteState($workspace['role'] ?? null);
    $action = $input['action'] ?? '';
    if ($action === 'create') {
        $item = SpreadsheetRepository::create(
            $workspaceId, (int)$user['id'], $input['title'] ?? 'Nova planilha', $input['projectId'] ?? null
        );
        Response::json(['item'=>$item], 201);
    }

    $id = $input['id'] ?? null;
    $version = $input['version'] ?? null;
    if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/', $id)
        || !is_int($version) || $version < 1) {
        Response::json(['error'=>'INVALID_ID_OR_VERSION'], 422);
    }

    if ($action === 'save') {
        if (!is_bool($input['favorite'] ?? false) || !is_bool($input['archived'] ?? false)) {
            Response::json(['error'=>'INVALID_FLAGS'], 422);
        }
        $result = SpreadsheetRepository::save(
            $workspaceId, (int)$user['id'], $id, $version, $input['title'] ?? null,
            $input['projectId'] ?? null, $input['data'] ?? null,
            $input['favorite'] ?? false, $input['archived'] ?? false
        );
        Response::json(['ok'=>true] + $result);
    }
    if ($action === 'delete') {
        Response::json(['ok'=>true] + SpreadsheetRepository::softDelete($workspaceId, (int)$user['id'], $id, $version));
    }
    Response::json(['error'=>'UNKNOWN_ACTION'], 422);
} catch (WorkspaceVersionConflictException $e) {
    Response::json(['error'=>'CONFLICT','currentVersion'=>$e->currentVersion()], 409);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error'=>'FORBIDDEN'], 403);
} catch (InvalidArgumentException|LengthException $e) {
    Response::json(['error'=>'VALIDATION_ERROR','message'=>$e->getMessage()], 422);
} catch (PDOException $e) {
    if ($e->getCode() === '42S02') {
        Response::json(['error'=>'MIGRATION_REQUIRED','message'=>'Módulo de planilhas ainda não instalado no banco.'], 503);
    }
    $requestId = Security::logException('spreadsheets', $e);
    Response::json(['error'=>'DATABASE_ERROR','requestId'=>$requestId], 500);
} catch (Throwable $e) {
    $requestId = Security::logException('spreadsheets', $e);
    Response::json(['error'=>'INTERNAL_ERROR','requestId'=>$requestId], 500);
}

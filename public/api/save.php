<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
$user = Auth::requireUser();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::json(['error' => 'Método não permitido.'], 405);
}

$raw = file_get_contents('php://input') ?: '';
if (strlen($raw) > 10 * 1024 * 1024) {
    Response::json(['error' => 'Payload muito grande.'], 413);
}

try {
    $input = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
} catch (Throwable) {
    Response::json(['error' => 'JSON inválido.'], 400);
}

Csrf::requireValid($input['csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null));
$workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
try {
    WorkspacePolicy::requireWriteState($workspace['role'] ?? null);

    $state = $input['state'] ?? null;
    $version = $input['version'] ?? null;
    if (!is_array($state) || !is_int($version) || $version < 0 || $version >= 4294967295) {
        Response::json(['error' => 'Payload inválido.'], 422);
    }

    $newVersion = WorkspaceRepository::saveState((int)$workspace['id'], (int)$user['id'], $state, $version);
    Response::json(['ok' => true, 'version' => $newVersion, 'savedAt' => gmdate('c')]);
} catch (WorkspaceVersionConflictException $e) {
    Response::json([
        'error' => 'CONFLICT',
        'message' => 'O workspace foi alterado em outra sessão. Recarregue antes de continuar.',
        'currentVersion' => $e->currentVersion()
    ], 409);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'FORBIDDEN', 'message' => $e->getMessage()], 403);
} catch (LengthException|InvalidArgumentException $e) {
    Response::json(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    $requestId = Security::requestId();
    error_log(sprintf('[Nolvya][request=%s][save] %s code=%s in %s:%d', $requestId, get_class($e), $e->getCode(), $e->getFile(), $e->getLine()));
    Response::json(['error' => 'Não foi possível salvar o workspace. Código: ' . $requestId], 500);
}

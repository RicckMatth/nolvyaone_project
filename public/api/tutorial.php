
<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
$user = Auth::requireUser();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::json(['error' => 'Método não permitido.'], 405);
}

try {
    $input = json_decode(file_get_contents('php://input') ?: '{}', true, 512, JSON_THROW_ON_ERROR);
} catch (Throwable) {
    Response::json(['error' => 'JSON inválido.'], 400);
}

Csrf::requireValid($input['csrf'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null));
$pageKey = strtolower(trim((string)($input['pageKey'] ?? '')));
if (!preg_match('/^[a-z0-9._-]{1,80}$/', $pageKey)) {
    Response::json(['error' => 'Página de tutorial inválida.'], 422);
}

try {
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    WorkspacePolicy::requireSaveOwnTutorialPreference($workspace['role'] ?? null);
    WorkspaceRepository::saveTutorialPreference(
        (int)$workspace['id'],
        (int)$user['id'],
        $pageKey,
        (bool)($input['dismissed'] ?? false),
        (bool)($input['completed'] ?? false)
    );
    Response::json(['ok' => true, 'pageKey' => $pageKey, 'dismissed' => (bool)($input['dismissed'] ?? false)]);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'FORBIDDEN', 'message' => $e->getMessage()], 403);
} catch (InvalidArgumentException $e) {
    Response::json(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    $requestId = Security::logException('tutorial', $e);
    Response::json(['error' => 'Erro interno ao salvar progresso do tutorial. Código: ' . $requestId], 500);
}

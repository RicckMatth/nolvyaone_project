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
try {
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    WorkspacePolicy::requireManageOnboarding($workspace['role'] ?? null);

    $data = is_array($input['data'] ?? null) ? $input['data'] : [];
    $complete = (bool)($data['complete'] ?? false);
    unset($data['complete']);

    WorkspaceRepository::saveOnboarding((int)$workspace['id'], $complete, $data);
    Response::json(['ok' => true]);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'FORBIDDEN', 'message' => $e->getMessage()], 403);
} catch (Throwable $e) {
    $requestId = Security::logException('onboarding', $e);
    Response::json(['error' => 'Erro interno ao salvar onboarding. Código: ' . $requestId], 500);
}

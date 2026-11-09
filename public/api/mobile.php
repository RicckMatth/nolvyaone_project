<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
try {
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method, ['GET', 'POST'], true)) {
        header('Allow: GET, POST');
        Response::json(['error' => 'Método não permitido.'], 405); exit;
    }
    if ($method === 'POST') {
        $raw = file_get_contents('php://input', false, null, 0, 16385);
        if ($raw === false || strlen($raw) > 16384) { Response::json(['error' => 'Requisição inválida.'], 413); exit; }
        try { $input = json_decode($raw, true, 32, JSON_THROW_ON_ERROR); }
        catch (JsonException $e) { Response::json(['error' => 'JSON inválido.'], 400); exit; }
        if (!is_array($input) || !is_string($input['csrf'] ?? null)) {
            Response::json(['error' => 'Requisição inválida.'], 422); exit;
        }
        Csrf::requireValid($input['csrf']);
        $action = $input['action'] ?? 'login';
        if ($action === 'logout') {
            Auth::logout();
            Response::json(['authenticated' => false]); exit;
        }
        if ($action !== 'login' || !is_string($input['email'] ?? null) || !is_string($input['password'] ?? null)) {
            Response::json(['error' => 'Informe e-mail e senha.'], 422); exit;
        }
        if (!Auth::attempt($input['email'], $input['password'])) {
            Response::json(['error' => 'E-mail ou senha inválidos.'], 401); exit;
        }
    }
    $user = Auth::user();
    if ($user === null) {
        Response::json(['authenticated' => false, 'csrf' => Csrf::token()]); exit;
    }
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    $state = WorkspaceRepository::state((int)$workspace['id']);
    Response::json([
        'authenticated' => true, 'csrf' => Csrf::token(),
        'user' => ['publicId' => $user['public_id'], 'name' => $user['name'], 'email' => $user['email']],
        'workspace' => ['publicId' => $workspace['public_id'], 'name' => $workspace['name'], 'role' => $workspace['role']],
        'workspaceState' => $state['state'], 'workspaceVersion' => $state['version'],
    ]);
} catch (InvalidArgumentException $e) {
    Response::json(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    $requestId = Security::logException('mobile_api', $e);
    Response::json(['error' => 'Não foi possível acessar o workspace.', 'requestId' => $requestId], 500);
}

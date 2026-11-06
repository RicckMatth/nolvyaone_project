<?php
declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
$user = Auth::requireUser();
$uid = (int)$user['id'];
$admin = AutomationLibrary::isAdmin($user);
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    Response::json(['error' => 'Método não permitido.'], 405);
}

try {
    if (!AutomationLibrary::schemaReady()) {
        Response::json(['error' => 'MIGRATION_REQUIRED',
            'message' => 'A Biblioteca de Automações aguarda a migração segura do banco de dados.'], 503);
    }
    if ($method === 'GET') {
        $action = $_GET['action'] ?? 'list';
        if ($action === 'list') Response::json(['ok' => true] + AutomationLibrary::browse($uid, $admin));
        if ($action === 'detail') {
            $id = $_GET['id'] ?? '';
            if (!is_string($id)) Response::json(['error' => 'ID inválido.'], 422);
            Response::json(['ok' => true, 'item' => AutomationLibrary::detail($id, $uid, $admin)]);
        }
        if ($action === 'download') {
            $id = $_GET['id'] ?? '';
            if (!is_string($id)) Response::json(['error' => 'ID inválido.'], 422);
            [$name, $source] = AutomationLibrary::download($id, $uid, $admin);
            header('Content-Type: application/javascript; charset=utf-8');
            header('Content-Disposition: attachment; filename="' . $name . '"');
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: no-store, private, max-age=0');
            header('Content-Length: ' . strlen($source));
            echo $source;
            exit;
        }
        Response::json(['error' => 'Ação desconhecida.'], 422);
    }

    $body = file_get_contents('php://input');
    if (!is_string($body) || strlen($body) > 115000) {
        Response::json(['error' => 'Requisição muito grande. Limite de código: 100 KB.'], 413);
    }
    try {
        $data = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        Response::json(['error' => 'JSON inválido.'], 400);
    }
    if (!is_array($data)) Response::json(['error' => 'Corpo da requisição inválido.'], 400);
    Csrf::requireValid($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($data['csrf'] ?? null));
    $action = $data['action'] ?? '';
    if ($action === 'save') {
        Response::json(['ok' => true, 'item' => AutomationLibrary::save($uid, $data)], 201);
    }
    if ($action === 'submit') {
        if (!is_string($data['id'] ?? null) || !is_int($data['revision'] ?? null)) {
            Response::json(['error' => 'ID/revisão inválidos.'], 422);
        }
        AutomationLibrary::submit($uid, $data['id'], $data['revision']);
        Response::json(['ok' => true]);
    }
    if ($action === 'review') {
        if (!$admin) Response::json(['error' => 'Acesso exclusivo da moderação.'], 403);
        if (!is_string($data['id'] ?? null) || !is_int($data['revision'] ?? null)
            || !is_string($data['decision'] ?? null) || !is_string($data['notes'] ?? null)) {
            Response::json(['error' => 'Dados de revisão inválidos.'], 422);
        }
        AutomationLibrary::review($uid, $data['id'], $data['revision'], $data['decision'], $data['notes']);
        Response::json(['ok' => true]);
    }
    Response::json(['error' => 'Ação desconhecida.'], 422);
} catch (DomainException $e) {
    Response::json(['error' => $e->getMessage()], 403);
} catch (OutOfBoundsException $e) {
    Response::json(['error' => $e->getMessage()], 404);
} catch (OverflowException $e) {
    Response::json(['error' => $e->getMessage()], 409);
} catch (InvalidArgumentException|LengthException $e) {
    Response::json(['error' => $e->getMessage()], 422);
} catch (Throwable $e) {
    $requestId = Security::logException('automations', $e);
    Response::json(['error' => 'Erro interno. Código: ' . $requestId], 500);
}

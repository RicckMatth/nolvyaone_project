<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
$user = Auth::requireUser();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') Response::json(['error' => 'Método não permitido.'], 405);
header('Cache-Control: no-store, private, max-age=0');
header('X-Content-Type-Options: nosniff');
try {
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    $stored = WorkspaceRepository::state((int)$workspace['id']);
    $state = is_array($stored['state']) ? $stored['state'] : [];
    $action = $_GET['action'] ?? 'overview';
    if (!is_string($action)) Response::json(['error' => 'Ação inválida.'], 422);
    if ($action === 'overview') Response::json(['ok' => true, 'overview' => OneStudio::overview($state)]);
    if ($action === 'quests') Response::json(['ok' => true, 'quests' => OneStudio::quests($state)]);
    if ($action === 'guide') Response::json(['ok' => true, 'guidance' => OneStudio::guidance($state)]);
    if ($action === 'flows') Response::json(['ok' => true, 'flowPreview' => OneStudio::flowPreview($state)]);
    if ($action === 'templates') Response::json(['ok' => true, 'templates' => OneStudio::templates()]);
    if ($action === 'template') {
        $id = $_GET['id'] ?? '';
        if (!is_string($id) || !preg_match('/^[a-z]{1,20}$/', $id)) {
            Response::json(['error' => 'Modelo inválido.'], 422);
        }
        $rows = OneStudio::templateRows($id);
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="nolvya-modelo-' . $id . '.csv"');
        $stream = fopen('php://output', 'wb');
        fwrite($stream, "\xEF\xBB\xBF");
        foreach ($rows as $row) {
            fputcsv($stream, array_map([Membership::class, 'csvCell'], $row), ';', '"', '');
        }
        fclose($stream);
        exit;
    }
    if ($action === 'analytics') {
        if (!Membership::isPremiumAuthorized((int)$user['id'])) {
            Response::json(['error' => 'One Analytics é reservado aos convidados One Premium. Compras ainda indisponíveis.'], 403);
        }
        Response::json(['ok' => true, 'insights' => Membership::insights($state), 'overview' => OneStudio::overview($state)]);
    }
    Response::json(['error' => 'Ação desconhecida.'], 422);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'Workspace não autorizado.'], 403);
} catch (InvalidArgumentException $e) {
    Response::json(['error' => 'Modelo não encontrado.'], 404);
} catch (Throwable $e) {
    $requestId = Security::logException('one_studio', $e);
    Response::json(['error' => 'Falha ao carregar dados. Código: ' . $requestId], 500);
}

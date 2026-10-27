<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
$user = Auth::requireUser();
if ($_SERVER['REQUEST_METHOD'] !== 'GET') Response::json(['error' => 'Método não permitido.'], 405);
try {
    $workspace = WorkspaceRepository::currentWorkspace((int) $user['id']);
    $stored = WorkspaceRepository::state((int) $workspace['id']);
    $state = $stored['state'] ?? [];
    $membership = Membership::describe($state, Membership::isPremiumAuthorized((int)$user['id']));
    $action = $_GET['action'] ?? 'status';
    if (!in_array($action, ['status', 'report', 'export', 'backup', 'insights'], true)) Response::json(['error' => 'Ação inválida.'], 422);
    if ($action === 'status') Response::json(['ok' => true, 'membership' => $membership]);
    $feature = ['report' => 'reports', 'export' => 'export', 'backup' => 'encryptedBackup', 'insights' => 'insights'][$action];
    if (!$membership['features'][$feature]) Response::json(['error' => 'Recurso ainda não liberado para o nível deste workspace.'], 403);
    if ($action === 'insights') Response::json(['ok' => true, 'insights' => Membership::insights($state)]);
    if ($action === 'backup') Response::json(['ok' => true, 'state' => $state, 'version' => $stored['version']]);
    $report = Membership::report($state);
    if ($action === 'report') Response::json(['ok' => true, 'report' => $report]);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="nolvya-portfolio.csv"');
    header('Cache-Control: no-store, private');
    header('X-Content-Type-Options: nosniff');
    $stream = fopen('php://output', 'wb');
    fwrite($stream, "\xEF\xBB\xBF");
    fputcsv($stream, ['Projeto', 'Tarefas', 'Concluídas', 'Bloqueadas', 'Progresso (%)'], ';', '"', '');
    foreach ($report['projects'] as $row) fputcsv($stream, [Membership::csvCell($row['name']), $row['tasks'], $row['done'], $row['blocked'], $row['progress']], ';', '"', '');
    fclose($stream);
} catch (WorkspaceAccessDeniedException $e) {
    Response::json(['error' => 'Workspace não autorizado.'], 403);
} catch (Throwable $e) {
    $id = Security::logException('membership', $e);
    Response::json(['error' => 'Não foi possível carregar. Código: ' . $id], 500);
}

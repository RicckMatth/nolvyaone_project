<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Team.php';

function checkTeam(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}

function runSqlFile(PDO $pdo, string $path): void {
    $sql = file_get_contents($path);
    if ($sql === false) throw new RuntimeException('SQL não encontrado.');
    $sql = preg_replace('/^--.*$/m', '', $sql);
    foreach (explode(';', $sql) as $statement) if (trim($statement) !== '') $pdo->exec($statement);
}

function accountState(string $workspaceId, string $name): array {
    return ['schema' => 1, 'workspaces' => [['id' => $workspaceId, 'name' => $name, 'type' => 'personal']],
        'activeWorkspaceId' => $workspaceId, 'projects' => [], 'pages' => [], 'recents' => [], 'lastPageId' => null];
}

$pdo = db();
runSqlFile($pdo, dirname(__DIR__) . '/database/schema.sql');
runSqlFile($pdo, dirname(__DIR__) . '/database/migrations/20261110_team_members.sql');
$pdo->exec('DELETE FROM team_members');
$pdo->exec('DELETE FROM team_workspaces');
$pdo->exec('DELETE FROM user_states');
$pdo->exec('DELETE FROM users');

$insertUser = $pdo->prepare('INSERT INTO users(email,display_name,password_hash) VALUES (?,?,?)');
$insertState = $pdo->prepare('INSERT INTO user_states(user_id,version,payload) VALUES (?,1,?)');
$users = [
    ['owner@example.test', 'Dono', 'ws-owner'],
    ['manager@example.test', 'Gestor', 'ws-manager'],
    ['reader@example.test', 'Leitor', 'ws-reader'],
    ['outsider@example.test', 'Externo', 'ws-outside'],
];
$ids = [];
foreach ($users as [$email, $name, $wid]) {
    $insertUser->execute([$email, $name, 'test-hash']);
    $ids[] = (int)$pdo->lastInsertId();
    $insertState->execute([end($ids), json_encode(accountState($wid, $name), JSON_THROW_ON_ERROR)]);
}
$owner = accountState('ws-owner', 'Pessoal do dono');
$owner['workspaces'][] = ['id' => 'ws-team', 'name' => 'Equipe', 'type' => 'team', 'members' => [
    ['email' => 'manager@example.test', 'role' => 'manager'],
    ['email' => 'reader@example.test', 'role' => 'reader'],
], 'allowedEmails' => ['manager@example.test', 'reader@example.test']];
$owner['projects'][] = ['id' => 'project-team', 'workspaceId' => 'ws-team', 'name' => 'Projeto', 'description' => '', 'color' => '#9c8bff', 'createdAt' => 1];
$owner['pages'][] = ['id' => 'page-team', 'projectId' => 'project-team', 'parentId' => null, 'title' => 'Documento', 'favorite' => false, 'createdAt' => 1, 'updatedAt' => 1,
    'blocks' => [['id' => 'block-team', 'type' => 'p', 'html' => 'Inicial']]];
$owner = validateState($owner);
$pdo->prepare('UPDATE user_states SET payload=? WHERE user_id=?')->execute([json_encode($owner, JSON_THROW_ON_ERROR), $ids[0]]);

$ownerView = getVisibleState($ids[0]);
checkTeam(teamWorkspace($ownerView['state'], 'ws-team')['accessRole'] === 'owner', 'Proprietário não identificado.');
$manager = getVisibleState($ids[1]);
checkTeam(teamWorkspace($manager['state'], 'ws-team')['accessRole'] === 'manager', 'Gestor sem acesso.');
checkTeam(teamWorkspace($manager['state'], 'ws-owner') === null, 'Espaço pessoal do proprietário exposto.');
$pdo->exec("UPDATE team_members SET role='manager' WHERE workspace_id='ws-team' AND member_email='reader@example.test'");
$reader = getVisibleState($ids[2]);
checkTeam(teamWorkspace($reader['state'], 'ws-team')['accessRole'] === 'reader', 'Papel auxiliar desatualizado concedeu edição ao leitor.');
$outside = getVisibleState($ids[3]);
checkTeam(teamWorkspace($outside['state'], 'ws-team') === null, 'Convidado não autorizado recebeu acesso.');

$edit = $reader['state'];
foreach ($edit['pages'] as &$page) if ($page['id'] === 'page-team') $page['title'] = 'Alterado pelo leitor';
unset($page);
try {
    saveVisibleState($ids[2], $edit, $reader['version'], $reader['shareVersions']);
    throw new RuntimeException('Leitor conseguiu editar.');
} catch (DomainException $e) {
    checkTeam(str_contains($e->getMessage(), 'somente de leitura'), 'Erro inesperado para leitor.');
}

$reader = getVisibleState($ids[2]);
$edit = $reader['state'];
foreach ($edit['pages'] as &$page) if ($page['id'] === 'page-team') $page['blocks'][0]['html'] = 'Alterado pelo leitor';
unset($page);
try {
    saveVisibleState($ids[2], $edit, $reader['version'], $reader['shareVersions']);
    throw new RuntimeException('Leitor conseguiu alterar um bloco.');
} catch (DomainException $e) {
    checkTeam(str_contains($e->getMessage(), 'somente de leitura'), 'Erro inesperado no bloco de leitor.');
}

$reader = getVisibleState($ids[2]);
$edit = $reader['state'];
foreach ($edit['projects'] as &$project) if ($project['id'] === 'project-team') $project['name'] = 'Projeto alterado pelo leitor';
unset($project);
try {
    saveVisibleState($ids[2], $edit, $reader['version'], $reader['shareVersions']);
    throw new RuntimeException('Leitor conseguiu alterar um projeto.');
} catch (DomainException $e) {
    checkTeam(str_contains($e->getMessage(), 'somente de leitura'), 'Erro inesperado no projeto de leitor.');
}

$reader = getVisibleState($ids[2]);
$edit = $reader['state'];
foreach ($edit['workspaces'] as &$w) if ($w['id'] === 'ws-reader') $w['name'] = 'Meu espaço atualizado';
unset($w);
$readerSaved = saveVisibleState($ids[2], $edit, $reader['version'], $reader['shareVersions']);
checkTeam($readerSaved['ok'] === true, 'Leitor não conseguiu editar seu espaço pessoal.');
$reader = getVisibleState($ids[2]);
checkTeam(teamWorkspace($reader['state'], 'ws-reader')['name'] === 'Meu espaço atualizado', 'Alteração pessoal não persistiu.');
$pdo->exec("UPDATE team_members SET role='reader' WHERE workspace_id='ws-team' AND member_email='reader@example.test'");

$edit = $manager['state'];
foreach ($edit['pages'] as &$page) if ($page['id'] === 'page-team') $page['title'] = 'Alterado pelo gestor';
unset($page);
$saved = saveVisibleState($ids[1], $edit, $manager['version'], $manager['shareVersions']);
checkTeam($saved['ok'] === true, 'Gestor não conseguiu editar.');
$updatedOwner = getVisibleState($ids[0]);
checkTeam(teamSlice($updatedOwner['state'], 'ws-team')['pages'][0]['title'] === 'Alterado pelo gestor', 'Edição não chegou ao proprietário.');

$manager = getVisibleState($ids[1]);
$edit = $manager['state'];
foreach ($edit['workspaces'] as &$w) if ($w['id'] === 'ws-team') $w['members'] = [];
unset($w);
try {
    saveVisibleState($ids[1], $edit, $manager['version'], $manager['shareVersions']);
    throw new RuntimeException('Gestor conseguiu alterar membros.');
} catch (DomainException $e) {
    checkTeam(str_contains($e->getMessage(), 'proprietário'), 'Erro inesperado na gestão de membros.');
}

echo "Permissões de equipe verificadas.\n";


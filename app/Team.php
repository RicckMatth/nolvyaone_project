<?php
declare(strict_types=1);
require_once __DIR__ . '/State.php';

function teamEmail(PDO $pdo, int $uid): string {
    $q = $pdo->prepare('SELECT email FROM users WHERE id=?');
    $q->execute([$uid]);
    $email = $q->fetchColumn();
    if (!is_string($email)) throw new RuntimeException('Conta não encontrada.');
    return strtolower($email);
}

function teamOwnerName(PDO $pdo, int $uid): string {
    $q = $pdo->prepare('SELECT display_name FROM users WHERE id=?');
    $q->execute([$uid]);
    return (string)($q->fetchColumn() ?: 'Proprietário');
}

function teamAccount(PDO $pdo, int $uid, bool $lock = false): array {
    $q = $pdo->prepare('SELECT version,payload FROM user_states WHERE user_id=?' . ($lock ? ' FOR UPDATE' : ''));
    $q->execute([$uid]);
    $row = $q->fetch();
    if (!$row) throw new RuntimeException('Estado não encontrado.');
    return ['version' => (int)$row['version'], 'state' => json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR)];
}

function teamWorkspace(array $state, string $wid): ?array {
    foreach ($state['workspaces'] as $w) if ($w['id'] === $wid) return $w;
    return null;
}

function teamProjectIds(array $state, string $wid): array {
    $ids = [];
    foreach ($state['projects'] as $p) if ($p['workspaceId'] === $wid) $ids[$p['id']] = true;
    return $ids;
}

function teamSlice(array $state, string $wid): array {
    $ids = teamProjectIds($state, $wid);
    return ['workspace' => teamWorkspace($state, $wid),
        'projects' => array_values(array_filter($state['projects'], fn($p) => $p['workspaceId'] === $wid)),
        'pages' => array_values(array_filter($state['pages'], fn($p) => isset($ids[$p['projectId']])) )];
}

function teamReplaceSlice(array $state, string $wid, array $slice): array {
    $ids = teamProjectIds($state, $wid);
    $state['workspaces'] = array_values(array_filter($state['workspaces'], fn($w) => $w['id'] !== $wid));
    $state['projects'] = array_values(array_filter($state['projects'], fn($p) => $p['workspaceId'] !== $wid));
    $state['pages'] = array_values(array_filter($state['pages'], fn($p) => !isset($ids[$p['projectId']])));
    $state['workspaces'][] = $slice['workspace'];
    array_push($state['projects'], ...$slice['projects']);
    array_push($state['pages'], ...$slice['pages']);
    return $state;
}

function teamMembersFromWorkspace(array $workspace): array {
    $members = [];
    foreach ($workspace['members'] ?? [] as $m) $members[$m['email']] = $m['role'];
    foreach ($workspace['allowedEmails'] ?? [] as $email) $members[$email] ??= 'reader';
    return $members;
}

function teamRegisterOwned(PDO $pdo, int $uid, array $state): void {
    foreach ($state['workspaces'] as $w) {
        if ($w['type'] !== 'team') continue;
        $q = $pdo->prepare('SELECT owner_user_id FROM team_workspaces WHERE workspace_id=?');
        $q->execute([$w['id']]);
        $owner = $q->fetchColumn();
        if ($owner !== false && (int)$owner !== $uid) throw new DomainException('Identificador de espaço em uso.');
        if ($owner !== false) continue;
        $q = $pdo->prepare('INSERT INTO team_workspaces(workspace_id,owner_user_id) VALUES (?,?)');
        $q->execute([$w['id'], $uid]);
        teamSyncMembers($pdo, $w);
    }
}

function teamSyncMembers(PDO $pdo, array $w): void {
    $q = $pdo->prepare('DELETE FROM team_members WHERE workspace_id=?');
    $q->execute([$w['id']]);
    $q = $pdo->prepare('INSERT INTO team_members(workspace_id,member_email,role) VALUES (?,?,?)');
    foreach (teamMembersFromWorkspace($w) as $email => $role) $q->execute([$w['id'], $email, $role]);
}

function teamForeign(PDO $pdo, int $uid): array {
    $q = $pdo->prepare('SELECT m.workspace_id,m.role,t.owner_user_id FROM team_members m JOIN team_workspaces t ON t.workspace_id=m.workspace_id WHERE m.member_email=? AND t.owner_user_id<>? ORDER BY m.workspace_id');
    $q->execute([teamEmail($pdo, $uid), $uid]);
    $result = [];
    foreach ($q->fetchAll() as $row) $result[$row['workspace_id']] = ['owner' => (int)$row['owner_user_id'], 'role' => $row['role']];
    return $result;
}

function getVisibleState(int $uid): array {
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $own = teamAccount($pdo, $uid);
        teamRegisterOwned($pdo, $uid, $own['state']);
        $visible = $own['state'];
        foreach ($visible['workspaces'] as &$w) if ($w['type'] === 'team') {
            $w['accessRole'] = 'owner';
            $w['ownerName'] = teamOwnerName($pdo, $uid);
        }
        unset($w);
        $versions = [];
        foreach (teamForeign($pdo, $uid) as $wid => $membership) {
            $owner = teamAccount($pdo, $membership['owner']);
            $slice = teamSlice($owner['state'], $wid);
            if (!$slice['workspace'] || $slice['workspace']['type'] !== 'team') continue;
            $role = teamMembersFromWorkspace($slice['workspace'])[teamEmail($pdo, $uid)] ?? null;
            if ($role === null) continue;
            $slice['workspace']['accessRole'] = $role;
            $slice['workspace']['ownerName'] = teamOwnerName($pdo, $membership['owner']);
            $visible = teamReplaceSlice($visible, $wid, $slice);
            $versions[$wid] = $owner['version'];
        }
        $pdo->commit();
        return ['version' => $own['version'], 'state' => $visible, 'shareVersions' => $versions];
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
}

function saveVisibleState(int $uid, array $incoming, int $version, array $shareVersions): array {
    $submitted = validateState($incoming);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $own = teamAccount($pdo, $uid, true);
        if ($own['version'] !== $version) throw new DomainException('VERSION_CONFLICT');
        $foreign = teamForeign($pdo, $uid);
        $ownIds = array_fill_keys(array_column($own['state']['workspaces'], 'id'), true);
        $newIds = array_fill_keys(array_column($submitted['workspaces'], 'id'), true);
        foreach ($foreign as $wid => $_) {
            if (!isset($newIds[$wid]) || isset($ownIds[$wid])) throw new DomainException('Acesso ao espaço inválido.');
        }
        foreach ($newIds as $wid => $_) {
            if (!isset($ownIds[$wid]) && !isset($foreign[$wid])) {
                $q = $pdo->prepare('SELECT owner_user_id FROM team_workspaces WHERE workspace_id=?');
                $q->execute([$wid]);
                if ($q->fetchColumn() !== false) throw new DomainException('Identificador de espaço em uso.');
            }
        }
        $personal = $submitted;
        $resultVersions = [];
        foreach ($foreign as $wid => $membership) {
            $current = teamAccount($pdo, $membership['owner'], true);
            $original = teamSlice(validateState($current['state']), $wid);
            $changed = teamSlice($submitted, $wid);
            if (!$original['workspace']) throw new DomainException('Espaço indisponível.');
            $effectiveRole = teamMembersFromWorkspace($original['workspace'])[teamEmail($pdo, $uid)] ?? null;
            if ($effectiveRole === null) throw new DomainException('Acesso ao espaço inválido.');
            if (($shareVersions[$wid] ?? null) !== $current['version']) throw new DomainException('VERSION_CONFLICT');
            if ($changed['workspace'] !== $original['workspace']) throw new DomainException('Somente o proprietário pode alterar os membros ou o espaço.');
            $contentChanged = json_encode([$original['projects'],$original['pages']]) !== json_encode([$changed['projects'],$changed['pages']]);
            if ($contentChanged) {
                if ($effectiveRole !== 'manager') throw new DomainException('Usuários têm acesso somente de leitura.');
                $sharedPageIds = array_fill_keys(array_column($changed['pages'], 'id'), true);
                foreach ($changed['pages'] as $page) {
                    if ($page['parentId'] !== null && !isset($sharedPageIds[$page['parentId']])) throw new DomainException('Subpágina fora do espaço.');
                    foreach ($page['blocks'] as $block) if ($block['type'] === 'reference' && !isset($sharedPageIds[$block['targetId']])) throw new DomainException('Referência fora do espaço.');
                }
                $candidate = teamReplaceSlice($current['state'], $wid, $changed);
                $candidate = validateState($candidate);
                $q = $pdo->prepare('UPDATE user_states SET payload=?,version=version+1 WHERE user_id=?');
                $q->execute([json_encode($candidate, JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR), $membership['owner']]);
                $resultVersions[$wid] = $current['version'] + 1;
            } else $resultVersions[$wid] = $current['version'];
            $foreignIds = teamProjectIds($personal, $wid);
            $personal['workspaces'] = array_values(array_filter($personal['workspaces'], fn($w) => $w['id'] !== $wid));
            $personal['projects'] = array_values(array_filter($personal['projects'], fn($p) => $p['workspaceId'] !== $wid));
            $personal['pages'] = array_values(array_filter($personal['pages'], fn($p) => !isset($foreignIds[$p['projectId']])));
        }
        $validPages = array_fill_keys(array_column($personal['pages'], 'id'), true);
        $personal['recents'] = array_values(array_filter($personal['recents'], fn($id) => isset($validPages[$id])));
        if (!isset($validPages[$personal['lastPageId'] ?? ''])) $personal['lastPageId'] = null;
        if (!in_array($personal['activeWorkspaceId'], array_column($personal['workspaces'], 'id'), true)) $personal['activeWorkspaceId'] = $personal['workspaces'][0]['id'];
        $personal = validateState($personal);
        teamRegisterOwned($pdo, $uid, $personal);
        foreach ($personal['workspaces'] as $w) if ($w['type'] === 'team') teamSyncMembers($pdo, $w);
        $q = $pdo->prepare('UPDATE user_states SET payload=?,version=version+1 WHERE user_id=?');
        $q->execute([json_encode($personal, JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR), $uid]);
        $pdo->commit();
        return ['ok' => true, 'version' => $version + 1, 'shareVersions' => $resultVersions];
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
}


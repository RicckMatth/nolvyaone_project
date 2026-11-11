<?php
declare(strict_types=1);
require_once __DIR__ . '/Team.php';
require_once __DIR__ . '/Helpdesk.php';
require_once __DIR__ . '/Schedule.php';
require_once __DIR__ . '/Quality.php';
require_once __DIR__ . '/Operations.php';
require_once __DIR__ . '/WorkspaceContent.php';

function enterpriseEmpty(): array {
    return ['schema'=>1, 'modules'=>[], 'roles'=>[], 'notifications'=>[], 'receipts'=>[], 'audit'=>[], 'tickets'=>[], 'snippets'=>[], 'shifts'=>[], 'qualityReviews'=>[], 'memberAccess'=>[], 'operationMessages'=>[], 'stations'=>[]];
}

function enterpriseIsPrimaryTiAdminEmail(string $email): bool {
    return hash_equals(config('NOLVYA_TI_ADMIN_EMAIL_SHA256','8e735962d0e6df8ae73e483b9097ae14982994de9f329a52eac6f39630c28e3f'), hash('sha256',strtolower(trim($email))));
}

// Resolve ownership and membership from trusted persisted data on every request.
function enterpriseContext(PDO $pdo, int $uid, string $wid): array {
    validId($wid);
    $email = teamEmail($pdo, $uid);
    $own = teamAccount($pdo, $uid);
    $workspace = teamWorkspace($own['state'], $wid);
    $owner = $uid;
    $state = $own['state'];
    $role = 'manager';
    if (!$workspace) {
        $q = $pdo->prepare('SELECT owner_user_id FROM team_workspaces WHERE workspace_id=?');
        $q->execute([$wid]);
        $owner = (int)$q->fetchColumn();
        if (!$owner) throw new DomainException('Espaço indisponível para esta conta.');
        $state = teamAccount($pdo, $owner)['state'];
        $workspace = teamWorkspace($state, $wid);
        if (!$workspace || $workspace['type'] !== 'team') throw new DomainException('Acesso negado.');
        $legacy = teamMembersFromWorkspace($workspace)[$email] ?? null;
        if ($legacy === null) throw new DomainException('Acesso negado.');
        $role = $legacy === 'manager' ? 'manager' : 'user';
    }
    $members = teamMembersFromWorkspace($workspace);
    $members[teamEmail($pdo, $owner)] = 'manager';
    return ['uid'=>$uid, 'email'=>$email, 'owner'=>$owner, 'workspaceId'=>$wid,
        // Admin bootstrap: authenticated account email from users table, never a client claim.
        'tiAdmin'=>enterpriseIsPrimaryTiAdminEmail($email),
        'baseRole'=>$role, 'members'=>$members,
        'projects'=>array_values(array_filter($state['projects'], fn($p)=>$p['workspaceId']===$wid))];
}

function enterpriseRole(array $context, array $state): string {
    if (($context['tiAdmin'] ?? false) === true || ($state['roles'][$context['email']] ?? '') === 'ti_admin') return 'ti_admin';
    if ($context['baseRole'] === 'manager') return 'manager';
    return ($state['roles'][$context['email']] ?? 'user') === 'it' ? 'it' : 'user';
}

function enterpriseAllowed(array $module, string $role, string $capability): bool {
    // Previously published or legacy module permissions cannot bypass TI Admin isolation.
    return $role === 'ti_admin' && ($module['status'] ?? '') !== 'archived';
}

function enterpriseLoad(PDO $pdo, array $context, bool $lock = false): array {
    try {
        $q = $pdo->prepare('SELECT owner_user_id,version,payload FROM enterprise_workspaces WHERE workspace_id=?' . ($lock ? ' FOR UPDATE' : ''));
        $q->execute([$context['workspaceId']]);
        $row = $q->fetch();
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? null) === 1146 && !$lock) return ['version'=>0,'state'=>enterpriseEmpty()];
        throw $e;
    }
    if (!$row) return ['version'=>0,'state'=>enterpriseEmpty()];
    if ((int)$row['owner_user_id'] !== $context['owner']) throw new DomainException('Proprietário do espaço incompatível.');
    return ['version'=>(int)$row['version'], 'state'=>array_replace(enterpriseEmpty(),json_decode($row['payload'], true, 64, JSON_THROW_ON_ERROR))];
}

function enterpriseView(array $context, array $saved): array {
    $state = $saved['state'];
    $context = operationsContext($context,$state);
    $role = enterpriseRole($context, $state);
    if ($role !== 'ti_admin') return [
        'ok'=>true,'schema'=>1,'version'=>$saved['version'],'workspaceId'=>$context['workspaceId'],
        'actor'=>['email'=>$context['email'],'role'=>$role],
        'modules'=>[],'notifications'=>[],'members'=>[],'audit'=>[],'tickets'=>[],
        'snippets'=>[],'technicians'=>[],'shifts'=>[],'qualityReviews'=>[],
        'operationMessages'=>[],'stations'=>[],'memberAccess'=>[],'chatMessages'=>[],
        'pollSeconds'=>10
    ];
    $projectIds = array_column($context['projects'], 'id');
    $modules = array_values(array_filter($state['modules'], fn($m)=>
        ($m['projectId'] === null || in_array($m['projectId'], $projectIds, true)) &&
        $m['status'] !== 'archived' && enterpriseAllowed($m, $role, 'view')));
    $visibleIds = array_column(array_filter($modules, fn($m)=>$m['status']==='published'), 'id');
    $receipts = $state['receipts'][$context['email']] ?? [];
    $notifications = [];
    foreach (array_reverse($state['notifications']) as $n) {
        if (!in_array($n['moduleId'], $visibleIds, true)) continue;
        if (!helpdeskNotificationAllowed($n,$context,$state,$role)) continue;
        $n['readAt'] = $receipts[$n['id']] ?? null;
        $notifications[] = $n;
    }
    $members = [];
    if ($role === 'ti_admin') foreach ($context['members'] as $email=>$legacy) {
        $assigned=($state['roles'][$email]??'user');
        $members[] = ['email'=>$email,'role'=>($email===$context['email']||enterpriseIsPrimaryTiAdminEmail($email)||$assigned==='ti_admin')?'ti_admin':($legacy==='manager'?'manager':($assigned==='it'?'it':'user'))];
    }
    return ['ok'=>true, 'schema'=>1, 'version'=>$saved['version'], 'workspaceId'=>$context['workspaceId'],
        'actor'=>['email'=>$context['email'],'role'=>$role], 'modules'=>$modules,
        'notifications'=>$notifications, 'members'=>$members,
        'audit'=>$role==='ti_admin'?array_slice(array_reverse($state['audit']),0,50):[],
        'pollSeconds'=>10] + helpdeskView($context,$state,$modules,$role) + scheduleView($state,$modules,$context,$role) + qualityView($state,$modules,$context,$role) + operationsView($context,$state,$modules,$role) + workspaceChatView($state,$modules);
}

function enterpriseModule(array $raw, array $context, ?array $existing, int $now): array {
    $name = trim(checkedText($raw['name'] ?? null, 100));
    if ($name === '') throw new InvalidArgumentException('Informe o nome da aba.');
    $projectId = $raw['projectId'] ?? null;
    if ($projectId !== null && !in_array($projectId, array_column($context['projects'], 'id'), true)) throw new InvalidArgumentException('Projeto fora do espaço.');
    $status = $raw['status'] ?? 'draft';
    if (!in_array($status, ['draft','published','hidden'], true)) throw new InvalidArgumentException('Status inválido.');
    $template=$raw['template']??'custom';
    if (!in_array($template,['custom','helpdesk','codekb','schedules','quality','operations','chat'],true)) throw new InvalidArgumentException('Template inválido.');
    if ($existing && $existing['template']!==$template) throw new InvalidArgumentException('Crie outra aba para trocar o template e preservar seus dados.');
    $sla=$raw['slaHours']??$existing['slaHours']??['low'=>48,'normal'=>24,'high'=>8,'critical'=>2];
    if(!is_array($sla))throw new InvalidArgumentException('SLA inválido.');
    foreach(['low','normal','high','critical'] as $key)if(!is_int($sla[$key]??null)||$sla[$key]<1||$sla[$key]>720)throw new InvalidArgumentException('SLA deve estar entre 1 e 720 horas.');
    $sla=array_intersect_key($sla,array_flip(['low','normal','high','critical']));
    $color = $raw['color'] ?? '#9c8bff';
    if (!is_string($color) || !preg_match('/^#[0-9a-fA-F]{6}$/D', $color)) throw new InvalidArgumentException('Cor inválida.');
    $permissions = [];
    foreach (['view','edit'] as $key) {
        $list = $raw['permissions'][$key] ?? [];
        if (!is_array($list) || !array_is_list($list) || count($list)>4) throw new InvalidArgumentException('Permissões inválidas.');
        foreach($list as $profile)if(!in_array($profile,['user','it','manager','ti_admin'],true))throw new InvalidArgumentException('Perfil inválido.');
        // Always store exclusive TI Admin access, even if older clients submit broad lists.
        $permissions[$key] = ['ti_admin'];
    }
    if (array_diff($permissions['edit'], $permissions['view'])) throw new InvalidArgumentException('Quem edita também precisa poder visualizar.');
    return ['id'=>$existing['id'] ?? bin2hex(random_bytes(16)), 'workspaceId'=>$context['workspaceId'],
        'projectId'=>$projectId, 'template'=>$template, 'slaHours'=>$sla, 'name'=>$name,
        'icon'=>checkedText($raw['icon'] ?? '🧩', 12), 'color'=>$color,
        'description'=>checkedText($raw['description'] ?? '', 500), 'status'=>$status,
        'permissions'=>$permissions, 'notifyOnUpdate'=>($raw['notifyOnUpdate'] ?? false)===true,
        'content'=>$existing['content'] ?? '', 'blocks'=>$existing['blocks']??null,'layout'=>$existing['layout']??'document', 'createdAt'=>$existing['createdAt'] ?? $now, 'updatedAt'=>$now];
}

// Pure transition function used by both endpoint and tests. Identity is never taken from input.
function enterpriseTransition(array $state, array $context, array $input, ?int $now = null): array {
    $now ??= (int)(microtime(true)*1000);
    $context = operationsContext($context,$state);
    $role = enterpriseRole($context, $state);
    $action = $input['action'] ?? '';
    if ($role !== 'ti_admin') throw new DomainException('Somente TI Admin pode acessar e modificar as ferramentas deste espaço.');
    if(in_array($action,['saveBlocks','sendChatMessage'],true))return workspaceContentTransition($state,$context,$input,$now);
    if (in_array($action,SCHEDULE_ACTIONS,true)) return scheduleTransition($state,$context,$input,$now);
    if (in_array($action,QUALITY_ACTIONS,true)) return qualityTransition($state,$context,$input,$now);
    if (in_array($action,OPERATIONS_ACTIONS,true)) return operationsTransition($state,$context,$input,$now);
    if(in_array($action,['createTicket','updateTicket','commentTicket','saveSnippet','archiveSnippet'],true))return helpdeskTransition($state,$context,$input,$now);
    $index = null;
    foreach ($state['modules'] as $i=>$m) if ($m['id'] === ($input['moduleId'] ?? null)) $index = $i;
    $module = $index !== null ? $state['modules'][$index] : null;
    if (in_array($action,['saveModule','archiveModule','assignRole'],true) && $role !== 'ti_admin') throw new DomainException('Apenas TI Admin pode configurar ferramentas e perfis.');
    if ($action === 'saveModule') {
        if (isset($input['moduleId']) && (!$module || $module['status']==='archived')) throw new InvalidArgumentException('Aba indisponível.');
        if (!$module && count($state['modules']) >= 150) throw new InvalidArgumentException('Limite de 150 abas por espaço.');
        if(!is_array($input['module']??null))throw new InvalidArgumentException('Configuração da aba inválida.');
        $next = enterpriseModule($input['module'], $context, $module, $now);
        if($module && $module['projectId']!==$next['projectId'] && (($module['template']==='helpdesk' && in_array($module['id'],array_column($state['tickets']??[],'moduleId'),true)) || ($module['template']==='quality' && in_array($module['id'],array_column($state['qualityReviews']??[],'moduleId'),true)) || ($module['template']==='operations' && (in_array($module['id'],array_column($state['operationMessages']??[],'moduleId'),true)||in_array($module['id'],array_column($state['stations']??[],'moduleId'),true)))))throw new InvalidArgumentException('O escopo não pode mudar depois que o módulo recebe registros.');
        if ($index === null) $state['modules'][] = $next; else $state['modules'][$index] = $next;
        $module = $next;
    } elseif ($action === 'archiveModule') {
        if (!$module || $module['status']==='archived') throw new InvalidArgumentException('Aba indisponível.');
        $state['modules'][$index]['status'] = 'archived';
        $state['modules'][$index]['updatedAt'] = $now;
    } elseif ($action === 'saveContent') {
        if (!$module || $module['status']==='archived' || $module['template']!=='custom' || !enterpriseAllowed($module,$role,'edit')) throw new DomainException('Você não pode editar esta aba.');
        if ($module['projectId'] !== null && !in_array($module['projectId'],array_column($context['projects'],'id'),true)) throw new DomainException('Projeto indisponível.');
        $state['modules'][$index]['content'] = checkedText($input['content'] ?? null, 30000);
        $state['modules'][$index]['updatedAt'] = $now;
        $module = $state['modules'][$index];
    } elseif ($action === 'assignRole') {
        $email = $input['email'] ?? '';
        if (!is_string($email) || !isset($context['members'][$email]) || $context['members'][$email]==='manager') throw new DomainException('Gestores existentes são administrados pelo proprietário do espaço.');
        if (!in_array($input['role'] ?? '', ['user','it','ti_admin'],true)) throw new InvalidArgumentException('Perfil inválido.');
        $state['roles'][$email] = $input['role'];
    } elseif ($action === 'markRead') {
        $ids = $input['ids'] ?? [];
        if (!is_array($ids) || !array_is_list($ids) || count($ids)>200) throw new InvalidArgumentException('Notificações inválidas.');
        $view = enterpriseView($context,['version'=>0,'state'=>$state]);
        $visible = array_column($view['notifications'],'id');
        foreach ($ids as $id) {
            if (!is_string($id) || !in_array($id,$visible,true)) throw new DomainException('Notificação indisponível.');
            $state['receipts'][$context['email']][$id] ??= $now;
        }
        return $state;
    } else throw new InvalidArgumentException('Ação desconhecida.');
    if (in_array($action,['saveModule','saveContent'],true) && $module['status']==='published' && $module['notifyOnUpdate']) {
        $state['notifications'][] = ['id'=>bin2hex(random_bytes(16)), 'moduleId'=>$module['id'],
            'title'=>$action==='saveContent'?'Conteúdo atualizado':'Aba publicada ou atualizada',
            'message'=>$module['name'], 'createdAt'=>$now];
        $state['notifications'] = array_slice($state['notifications'],-200);
        $liveIds = array_column($state['notifications'],'id');
        foreach ($state['receipts'] as &$reads) $reads=array_intersect_key($reads,array_flip($liveIds));
        unset($reads);
    }
    $state['audit'][] = ['id'=>bin2hex(random_bytes(16)), 'actor'=>$context['email'], 'action'=>$action,
        'moduleId'=>$module['id'] ?? null, 'at'=>$now];
    $state['audit'] = array_slice($state['audit'],-500);
    return $state;
}

function enterpriseSave(PDO $pdo, int $uid, string $wid, array $input): array {
    $context = enterpriseContext($pdo,$uid,$wid);
    if (!is_int($input['version'] ?? null) || $input['version'] < 0) throw new InvalidArgumentException('Versão inválida.');
    // Deny non-admin writes even before bootstrap DDL or row creation.
    if (enterpriseRole($context,enterpriseLoad($pdo,$context)['state']) !== 'ti_admin') throw new DomainException('Acesso exclusivo ao TI Admin.');
    // DDL is additive, outside transactions and restricted to a real manager's first write.
    if (enterpriseLoad($pdo,$context)['version'] === 0) {
        if ($context['baseRole'] !== 'manager') throw new DomainException('O Gestor precisa ativar as ferramentas primeiro.');
        $pdo->exec('CREATE TABLE IF NOT EXISTS enterprise_workspaces (
            workspace_id VARCHAR(90) NOT NULL PRIMARY KEY,
            owner_user_id BIGINT UNSIGNED NOT NULL,
            version BIGINT UNSIGNED NOT NULL DEFAULT 1,
            payload MEDIUMTEXT NOT NULL,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            KEY enterprise_owner (owner_user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
        $q=$pdo->prepare('INSERT IGNORE INTO enterprise_workspaces(workspace_id,owner_user_id,version,payload) VALUES (?,?,0,?)');
        $q->execute([$wid,$context['owner'],json_encode(enterpriseEmpty(),JSON_THROW_ON_ERROR)]);
    }
    $pdo->beginTransaction();
    try {
        // Lock owner state so role changes cannot race this authorization check.
        teamAccount($pdo,$context['owner'],true);
        $context = enterpriseContext($pdo,$uid,$wid);
        $saved = enterpriseLoad($pdo,$context,true);
        if ($saved['version'] !== $input['version']) throw new DomainException('VERSION_CONFLICT');
        $next = enterpriseTransition($saved['state'],$context,$input);
        $json = json_encode($next,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
        if (strlen($json)>8000000) throw new InvalidArgumentException('Limite do espaço de ferramentas excedido.');
        $q=$pdo->prepare('UPDATE enterprise_workspaces SET payload=?,version=version+1 WHERE workspace_id=? AND version=?');
        $q->execute([$json,$wid,$saved['version']]);
        if ($q->rowCount()!==1) throw new DomainException('VERSION_CONFLICT');
        $pdo->commit();
        return enterpriseView($context,['version'=>$saved['version']+1,'state'=>$next]);
    } catch(Throwable $e) { if($pdo->inTransaction())$pdo->rollBack(); throw $e; }
}


<?php
declare(strict_types=1);
require_once __DIR__ . '/Bootstrap.php';

function initialState(): array {
    $id = bin2hex(random_bytes(16));
    return ['schema' => 1, 'workspaces' => [['id' => $id, 'name' => 'Espaço pessoal', 'type' => 'personal']], 'activeWorkspaceId' => $id, 'projects' => [], 'pages' => [], 'recents' => [], 'lastPageId' => null, 'personal' => emptyPersonalData()];
}

function emptyPersonalData(): array { return ['tasks'=>[], 'projects'=>[], 'notes'=>[], 'goals'=>[], 'transactions'=>[], 'reminders'=>[]]; }

function validatePersonalData(mixed $raw): array {
    $empty = emptyPersonalData();
    if ($raw === null) return $empty; // Compatibilidade com estados anteriores ao módulo pessoal.
    if (!is_array($raw)) throw new InvalidArgumentException('Dados pessoais inválidos.');
    $spec = [
        'tasks'=>['title'=>240,'description'=>4000,'projectId'=>90,'dueDate'=>10,'time'=>5,'priority'=>16,'category'=>80],
        'projects'=>['name'=>160,'description'=>2000,'dueDate'=>10,'status'=>20,'color'=>7,'icon'=>12],
        'notes'=>['title'=>200,'content'=>12000],
        'goals'=>['name'=>200,'type'=>20,'unit'=>40,'dueDate'=>10],
        'transactions'=>['description'=>240,'type'=>12,'category'=>80,'date'=>10,'note'=>1500],
        'reminders'=>['title'=>240,'date'=>10,'time'=>5,'repeat'=>20,'category'=>80],
    ];
    foreach ($spec as $collection=>$fields) {
        $items = $raw[$collection] ?? [];
        if (!is_array($items) || !array_is_list($items) || count($items)>1500) throw new InvalidArgumentException('Dados pessoais inválidos.');
        $ids=[];
        foreach ($items as $item) {
            if (!is_array($item)) throw new InvalidArgumentException('Item pessoal inválido.');
            $id=validId($item['id']??null);
            if(isset($ids[$id])) throw new InvalidArgumentException('Item pessoal duplicado.');
            $ids[$id]=true;
            $next=['id'=>$id,'createdAt'=>(int)($item['createdAt']??time()*1000),'updatedAt'=>(int)($item['updatedAt']??time()*1000)];
            foreach($fields as $key=>$limit) $next[$key]=checkedText($item[$key]??'', $limit);
            if(isset($fields['target'])) {}
            if($collection==='tasks') {
                if(trim($next['title'])==='') throw new InvalidArgumentException('A tarefa precisa de título.');
                $next['priority']=in_array($next['priority'],['Baixa','Média','Alta'],true)?$next['priority']:'Média';
                $next['completed']=($item['completed']??false)===true;
            } elseif($collection==='projects') {
                if(trim($next['name'])==='') throw new InvalidArgumentException('O projeto precisa de nome.');
                $next['status']=in_array($next['status'],['Ativo','Pausado','Concluído'],true)?$next['status']:'Ativo';
            } elseif($collection==='notes') {
                if(trim($next['title'])==='') throw new InvalidArgumentException('A anotação precisa de título.');
                $next['pinned']=($item['pinned']??false)===true;
            } elseif($collection==='goals') {
                if(trim($next['name'])==='') throw new InvalidArgumentException('O objetivo precisa de nome.');
                $next['target']=max(0.0,(float)($item['target']??0)); $next['current']=max(0.0,(float)($item['current']??0));
                $next['type']=in_array($next['type'],['Pessoal','Financeiro','Hábito'],true)?$next['type']:'Pessoal';
            } elseif($collection==='transactions') {
                if(trim($next['description'])==='') throw new InvalidArgumentException('O lançamento precisa de descrição.');
                $next['amount']=max(0.0,(float)($item['amount']??0));
                $next['type']=in_array($next['type'],['Receita','Despesa'],true)?$next['type']:'Despesa';
            } elseif($collection==='reminders') {
                if(trim($next['title'])==='') throw new InvalidArgumentException('O lembrete precisa de título.');
                $next['repeat']=in_array($next['repeat'],['Não repetir','Diário','Semanal','Mensal'],true)?$next['repeat']:'Não repetir';
                $next['completed']=($item['completed']??false)===true;
            }
            $empty[$collection][]=$next;
        }
    }
    return $empty;
}

// Só tags de texto sem atributos; dados enviados à API não são confiáveis.
function safeInlineHtml(string $html): string {
    if (strlen($html) > 60000) throw new InvalidArgumentException('Bloco muito grande.');
    $parts = preg_split('/(<[^>]*>)/su', $html, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [];
    $out = '';
    foreach ($parts as $part) {
        if (preg_match('/^<\s*(\/?)\s*(b|strong|i|em|u|s|code|br)\s*>$/iD', $part, $m)) {
            $tag = strtolower($m[2]);
            if ($tag !== 'br' || $m[1] === '') $out .= '<' . $m[1] . $tag . '>';
        } else {
            // Conteúdo textual é sempre escapado, inclusive tags com eventos e URLs.
            $out .= htmlspecialchars(html_entity_decode($part, ENT_QUOTES | ENT_HTML5, 'UTF-8'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }
    }
    return $out;
}

function checkedText(mixed $value, int $limit = 200): string {
    if (!is_string($value) || (function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value)) > $limit) throw new InvalidArgumentException('Texto inválido ou longo demais.');
    return $value;
}

function validId(mixed $value): string {
    if (!is_string($value) || !preg_match('/^[a-zA-Z0-9_-]{4,90}$/', $value)) throw new InvalidArgumentException('Identificador inválido.');
    return $value;
}

function validateState(mixed $data): array {
    if (!is_array($data) || ($data['schema'] ?? null) !== 1) throw new InvalidArgumentException('Versão de workspace incompatível.');
    foreach (['workspaces', 'projects', 'pages', 'recents'] as $k) {
        if (!isset($data[$k]) || !is_array($data[$k]) || !array_is_list($data[$k])) throw new InvalidArgumentException('Estrutura do workspace inválida: ' . $k);
    }
    if (count($data['workspaces']) < 1 || count($data['workspaces']) > 40 || count($data['projects']) > 350 || count($data['pages']) > 2500 || count($data['recents']) > 35) {
        throw new InvalidArgumentException('Limite de dados excedido.');
    }
    $wids = []; $pids = []; $pageIds = [];
    foreach ($data['workspaces'] as &$w) {
        if (!is_array($w)) throw new InvalidArgumentException('Espaço inválido.');
        $id = validId($w['id'] ?? null);
        if (isset($wids[$id])) throw new InvalidArgumentException('Espaço duplicado.');
        $wids[$id] = true;
        $icon = checkedText($w['icon'] ?? '', 12);
        $members = [];
        $rawMembers = $w['members'] ?? [];
        if (!is_array($rawMembers) || count($rawMembers) > 500) throw new InvalidArgumentException('Lista de membros inválida.');
        foreach ($rawMembers as $member) {
            if (!is_array($member)) throw new InvalidArgumentException('Membro inválido.');
            $email = strtolower(trim(checkedText($member['email'] ?? null, 190)));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('E-mail de membro inválido.');
            $members[$email] = ['email' => $email, 'role' => ($member['role'] ?? '') === 'manager' ? 'manager' : 'reader'];
        }
        $legacyEmails = $w['allowedEmails'] ?? [];
        if (!is_array($legacyEmails) || count($legacyEmails) > 500) throw new InvalidArgumentException('Lista de e-mails inválida.');
        foreach ($legacyEmails as $value) {
            $email = strtolower(trim(checkedText($value, 190)));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new InvalidArgumentException('E-mail de membro inválido.');
            if (!isset($members[$email])) $members[$email] = ['email' => $email, 'role' => 'reader'];
        }
        $w = ['id' => $id, 'name' => checkedText($w['name'] ?? null, 100), 'type' => in_array($w['type'] ?? null, ['personal', 'team'], true) ? $w['type'] : 'personal', 'icon' => $icon, 'members' => array_values($members), 'allowedEmails' => array_keys($members)];
    } unset($w);
    if (!isset($wids[$data['activeWorkspaceId'] ?? ''])) throw new InvalidArgumentException('Espaço atual inválido.');
    foreach ($data['projects'] as &$p) {
        if (!is_array($p)) throw new InvalidArgumentException('Projeto inválido.');
        $id = validId($p['id'] ?? null); $workspaceId = validId($p['workspaceId'] ?? null);
        if (isset($pids[$id]) || !isset($wids[$workspaceId])) throw new InvalidArgumentException('Referência de projeto inválida.');
        $pids[$id] = true;
        $color = $p['color'] ?? '#9c8bff';
        if (!is_string($color) || !preg_match('/^#[0-9a-fA-F]{6}$/D', $color)) $color = '#9c8bff';
        $p = ['id' => $id, 'workspaceId' => $workspaceId, 'name' => checkedText($p['name'] ?? null, 120), 'description' => checkedText($p['description'] ?? '', 500), 'color' => $color, 'icon' => checkedText($p['icon'] ?? '📁', 12), 'createdAt' => (int) ($p['createdAt'] ?? time()*1000)];
    } unset($p);
    foreach ($data['pages'] as &$pg) {
        if (!is_array($pg)) throw new InvalidArgumentException('Página inválida.');
        $id = validId($pg['id'] ?? null); $projectId = validId($pg['projectId'] ?? null);
        if (isset($pageIds[$id]) || !isset($pids[$projectId])) throw new InvalidArgumentException('Projeto da página inválido.');
        $pageIds[$id] = true;
        $parentId = $pg['parentId'] ?? null;
        if ($parentId !== null) validId($parentId);
        if (!is_array($pg['blocks'] ?? null) || count($pg['blocks']) > 500) throw new InvalidArgumentException('Blocos inválidos.');
        $blocks = []; $blockIds=[];
        foreach ($pg['blocks'] as $block) {
            if (!is_array($block)) throw new InvalidArgumentException('Bloco inválido.');
            $blockId = validId($block['id'] ?? null);
            if (isset($blockIds[$blockId])) throw new InvalidArgumentException('Bloco duplicado.');
            $blockIds[$blockId] = true;
            $type = $block['type'] ?? 'p';
            if (!in_array($type, ['p','h1','h2','h3','bullet','number','quote','code','callout','check','table','reference','divider','tabs','kanban','toggle'], true)) throw new InvalidArgumentException('Tipo de bloco inválido.');
            $next = ['id' => $blockId, 'type' => $type];
            if ($type === 'reference') $next['targetId'] = validId($block['targetId'] ?? null);
            elseif ($type === 'table') {
                $rows = $block['rows'] ?? null;
                if (!is_array($rows) || count($rows) > 100) throw new InvalidArgumentException('Tabela excede o limite.');
                $next['rows'] = [];
                foreach ($rows as $row) {
                    if (!is_array($row) || count($row) > 30) throw new InvalidArgumentException('Linha de tabela inválida.');
                    $next['rows'][] = array_map(fn($v) => checkedText($v, 10000), array_values($row));
                }
            } elseif ($type === 'tabs') {
                $tabs = $block['tabs'] ?? [];
                if (!is_array($tabs) || count($tabs) > 30) throw new InvalidArgumentException('Abas inválidas.');
                $next['tabs'] = [];
                foreach ($tabs as $tab) {
                    if (!is_array($tab)) throw new InvalidArgumentException('Aba inválida.');
                    $next['tabs'][] = ['title' => checkedText($tab['title'] ?? '', 80), 'content' => checkedText($tab['content'] ?? '', 20000)];
                }
                $next['activeTab'] = max(0, min(count($next['tabs']) - 1, (int)($block['activeTab'] ?? 0)));
            } elseif ($type === 'kanban') {
                $columns = $block['columns'] ?? [];
                if (!is_array($columns) || count($columns) > 20) throw new InvalidArgumentException('Colunas inválidas.');
                $next['columns'] = [];
                foreach ($columns as $column) {
                    if (!is_array($column) || !is_array($column['cards'] ?? null) || count($column['cards']) > 200) throw new InvalidArgumentException('Cartões inválidos.');
                    $next['columns'][] = ['title' => checkedText($column['title'] ?? '', 80), 'cards' => array_map(fn($card) => checkedText($card, 2000), array_values($column['cards']))];
                }
            } else $next['html'] = $type === 'code'
                ? checkedText($block['html'] ?? '', 100000)
                : safeInlineHtml(checkedText($block['html'] ?? '', 20000));
            if ($type === 'callout') {
                $next['title'] = safeInlineHtml(checkedText($block['title'] ?? '', 160));
                $next['variant'] = in_array($block['variant'] ?? '', ['info','success','warning'], true) ? $block['variant'] : 'info';
            }
            if ($type === 'toggle') {
                $next['title'] = safeInlineHtml(checkedText($block['title'] ?? '', 160));
                $next['open'] = ($block['open'] ?? true) !== false;
            }
            if ($type === 'check') $next['checked'] = ($block['checked'] ?? false) === true;
            $blocks[] = $next;
        }
        $pg = ['id' => $id, 'projectId' => $projectId, 'parentId' => $parentId, 'title' => checkedText($pg['title'] ?? null, 160), 'subtitle' => checkedText($pg['subtitle'] ?? '', 500), 'icon' => checkedText($pg['icon'] ?? '📘', 12), 'coverTheme' => max(0, min(5, (int)($pg['coverTheme'] ?? 0))), 'coverImage' => checkedText($pg['coverImage'] ?? '', 2048), 'status' => in_array($pg['status'] ?? '', ['draft','review','published'], true) ? $pg['status'] : 'draft', 'favorite' => ($pg['favorite'] ?? false) === true, 'createdAt' => (int)($pg['createdAt'] ?? time()*1000), 'updatedAt' => (int)($pg['updatedAt'] ?? time()*1000), 'blocks' => $blocks];
        if ($pg['coverImage'] !== '' && !preg_match('~^https?://~i', $pg['coverImage'])) throw new InvalidArgumentException('URL da capa inválida.');
    } unset($pg);
    foreach ($data['pages'] as $pg) {
        if ($pg['parentId'] !== null && (!isset($pageIds[$pg['parentId']]) || $pg['parentId'] === $pg['id'])) throw new InvalidArgumentException('Subpágina inválida.');
        foreach ($pg['blocks'] as $b) if ($b['type'] === 'reference' && !isset($pageIds[$b['targetId']])) throw new InvalidArgumentException('Referência aponta para página ausente.');
    }
    $data['recents'] = array_values(array_filter(array_unique(array_map(fn($id) => validId($id), $data['recents'])), fn($id)=>isset($pageIds[$id])));
    $data['lastPageId'] = isset($pageIds[$data['lastPageId'] ?? '']) ? $data['lastPageId'] : null;
    $data['personal'] = validatePersonalData($data['personal'] ?? null);
    return array_intersect_key($data, array_flip(['schema', 'workspaces', 'activeWorkspaceId', 'projects','pages','recents','lastPageId','personal']));
}

function getStoredState(int $userId): array {
    $stmt = db()->prepare('SELECT version,payload FROM user_states WHERE user_id=?');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if (!$row) throw new RuntimeException('Estado do usuário não encontrado.');
    $state = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
    return ['version' => (int)$row['version'], 'state' => $state];
}



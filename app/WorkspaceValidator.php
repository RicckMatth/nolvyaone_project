<?php
declare(strict_types=1);

class WorkspaceValidationException extends InvalidArgumentException {}

final class WorkspaceValidator
{
    private const ENTITY_COLLECTION_MAP = [
        'projects'      => 'project',
        'tasks'         => 'task',
        'goals'         => 'goal',
        'files'         => 'file',
        'people'        => 'person',
        'decisions'     => 'decision',
        'ideas'         => 'idea',
        'organizations' => 'organization',
        'documents'     => 'document',
        'calendar'      => 'event',
    ];

    private const SPECIAL_COLLECTIONS = [
        'constellations', 'relationships', 'events', 'flows', 'bills'
    ];

    private const TASK_STATUSES = ['Backlog', 'Planned', 'In Progress', 'Blocked', 'Done'];
    private const EVENT_IMPORTANCES = ['Low', 'Medium', 'High', 'Critical'];
    private const BILL_CURRENCIES = ['BRL', 'USD', 'EUR'];
    private const BILL_RECURRENCES = ['none', 'weekly', 'monthly', 'yearly'];
    private const RELATIONSHIP_TYPES = ['blocks', 'depends_on', 'supports', 'belongs_to', 'part_of', 'created_by', 'related_to', 'connected_to'];
    private const FLOW_TRIGGERS = ['task_blocked', 'task_completed', 'goal_updated', 'connection_created'];
    private const FLOW_CONDITIONS = ['Any', 'High', 'Medium', 'Low'];
    private const FLOW_ACTIONS = ['pulse', 'timeline'];
    
    public static function validate(array $state): void
    {
        if (!isset($state['schemaVersion']) || $state['schemaVersion'] !== 3) {
            throw new WorkspaceValidationException('Invalid workspace schema.');
        }
        
        self::validateUser($state['user'] ?? null);
        self::validateSettings($state['settings'] ?? null);

        $total = 0;
        foreach (self::ENTITY_COLLECTION_MAP as $key => $type) {
            if (!isset($state[$key]) || !is_array($state[$key])) {
                throw new WorkspaceValidationException("Coleção inválida: {$key}.");
            }
            $total += count($state[$key]);
        }
        foreach (self::SPECIAL_COLLECTIONS as $key) {
            if (!isset($state[$key]) || !is_array($state[$key])) {
                throw new WorkspaceValidationException("Coleção inválida: {$key}.");
            }
            $total += count($state[$key]);
        }
        if ($total > 100000) {
            throw new WorkspaceValidationException('Workspace excede o limite de registros desta versão.');
        }

        self::validateRecentlyViewed($state['recentlyViewed'] ?? null);
        self::validateInsightRegistry($state['insightRegistry'] ?? null);

        $entityIds = [];
        $projectIds = [];

        foreach (self::ENTITY_COLLECTION_MAP as $key => $expectedType) {
            foreach ($state[$key] as $entity) {
                if (!is_array($entity)) throw new WorkspaceValidationException("Entidade malformada em {$key}.");
                if (!is_string($entity['id']) || $entity['id'] === '') throw new WorkspaceValidationException('Invalid entity ID.');
                if (mb_strlen($entity['id'], 'UTF-8') > 128) throw new WorkspaceValidationException('Entity ID excede 128 caracteres.');
                if (isset($entityIds[$entity['id']])) throw new WorkspaceValidationException('Duplicate entity ID.');
                $entityIds[$entity['id']] = true;
                
                if ($key === 'projects') {
                    $projectIds[$entity['id']] = true;
                }

                self::validateEntityBase($entity, $expectedType);
                
                if ($key === 'tasks') self::validateTask($entity, $projectIds);
                if ($key === 'goals') self::validateGoal($entity);
            }
        }
        
        // As collections especiais são analisadas separadamente
        self::validateConstellations($state['constellations'], $entityIds);
        self::validateRelationships($state['relationships'], $entityIds);
        self::validateEvents($state['events']);
        self::validateFlows($state['flows']);
        self::validateBills($state['bills']);
        self::validateHistory($state['history'] ?? null);

        self::validateRenderSensitiveFields($state);
        self::walk($state, 0);
    }

    private static function isValidDate(mixed $value): bool
    {
        if (!is_string($value)) return false;
        $d = DateTime::createFromFormat('Y-m-d', $value);
        return $d && $d->format('Y-m-d') === $value;
    }

    private static function isValidTime(mixed $value): bool
    {
        if (!is_string($value)) return false;
        return (bool)preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $value);
    }

    private static function isValidTimestamp(mixed $value): bool
    {
        if (!is_string($value)) return false;
        if (!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/', $value)) {
            return false;
        }

        try {
            $dt = new \DateTimeImmutable($value);
            $errors = \DateTimeImmutable::getLastErrors();
            if ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0)) {
                return false;
            }
            $dtUtc = $dt->setTimezone(new DateTimeZone('UTC'));
            $year = (int)$dtUtc->format('Y');
            if ($year < 1000 || $year > 9999) return false;
            return true;
        } catch (\Throwable $e) {
            return false;
        }
    }

    private static function validateUser(mixed $user): void
    {
        if (!is_array($user)) throw new WorkspaceValidationException('Workspace sem usuário válido.');
        if (!isset($user['name']) || !is_string($user['name'])) throw new WorkspaceValidationException('Nome de usuário inválido.');
        if (mb_strlen($user['name']) > 60) {
            throw new WorkspaceValidationException('Nome de usuário excede limite.');
        }
    }

    private static function validateSettings(mixed $settings): void
    {
        if (!is_array($settings)) {
            throw new WorkspaceValidationException('Workspace sem configurações válidas.');
        }
        if (isset($settings['collapsed']) && !is_bool($settings['collapsed'])) throw new WorkspaceValidationException('Invalid setting: collapsed.');
        if (isset($settings['reducedMotion']) && !is_bool($settings['reducedMotion'])) throw new WorkspaceValidationException('Invalid setting: reducedMotion.');
        if (!isset($settings['theme']) || !in_array($settings['theme'], ['Dark', 'Light', 'Black', 'System'], true)) throw new WorkspaceValidationException('Invalid setting: theme.');
        if (!isset($settings['accent']) || !in_array($settings['accent'], ['Green', 'Blue', 'Violet'], true)) throw new WorkspaceValidationException('Invalid setting: accent.');
        if (!isset($settings['density']) || !in_array($settings['density'], ['Compact', 'Comfortable'], true)) throw new WorkspaceValidationException('Invalid setting: density.');
        if (!isset($settings['language']) || !in_array($settings['language'], ['pt-BR', 'en'], true)) throw new WorkspaceValidationException('Invalid setting: language.');
        if (isset($settings['highContrast']) && !is_bool($settings['highContrast'])) throw new WorkspaceValidationException('Invalid setting: highContrast.');
    }

    private static function validateRecentlyViewed(mixed $recentlyViewed): void
    {
        if (!is_array($recentlyViewed)) throw new WorkspaceValidationException('Coleção inválida: recentlyViewed.');
        if (count($recentlyViewed) > 24) throw new WorkspaceValidationException('recentlyViewed excede o limite.');
        foreach ($recentlyViewed as $rv) {
            if (!is_array($rv) || empty($rv['entityId']) || !is_string($rv['entityId']) || empty($rv['timestamp']) || !self::isValidTimestamp($rv['timestamp'])) {
                throw new WorkspaceValidationException('Item inválido em recentlyViewed.');
            }
        }
    }

    private static function validateInsightRegistry(mixed $insightRegistry): void
    {
        if (!is_array($insightRegistry)) throw new WorkspaceValidationException('Coleção inválida: insightRegistry.');
        foreach ($insightRegistry as $k => $v) {
            if (!is_array($v)) throw new WorkspaceValidationException('Valor inválido no insightRegistry.');
            if (isset($v['firstSeen']) && !self::isValidTimestamp($v['firstSeen'])) throw new WorkspaceValidationException('Invalid firstSeen no insightRegistry.');
            if (isset($v['lastSeen']) && !self::isValidTimestamp($v['lastSeen'])) throw new WorkspaceValidationException('Invalid lastSeen no insightRegistry.');
        }
    }

    private static function validateEntityBase(array $entity, string $expectedType): void
    {
        if (($entity['type'] ?? '') !== $expectedType) throw new WorkspaceValidationException("Invalid entity type. Expected {$expectedType}.");
        $name = $entity['name'] ?? $entity['title'] ?? null;
        if (!is_string($name) || mb_strlen($name, 'UTF-8') > 255) throw new WorkspaceValidationException("Invalid entity name for type {$expectedType}.");
        if (!isset($entity['tags']) || !is_array($entity['tags'])) throw new WorkspaceValidationException("Invalid tags for type {$expectedType}.");
        foreach ($entity['tags'] as $t) {
            if (!is_string($t)) throw new WorkspaceValidationException("Tag deve ser string em {$expectedType}.");
        }
        if (!isset($entity['status']) || !is_string($entity['status']) || mb_strlen($entity['status'], 'UTF-8') > 64) throw new WorkspaceValidationException("Invalid status for type {$expectedType}.");
        if (empty($entity['createdAt']) || !self::isValidTimestamp($entity['createdAt'])) throw new WorkspaceValidationException("Invalid createdAt for type {$expectedType}.");
        if (empty($entity['updatedAt']) || !self::isValidTimestamp($entity['updatedAt'])) throw new WorkspaceValidationException("Invalid updatedAt for type {$expectedType}.");
    }

    private static function validateTask(array $task, array $projectIds): void
    {
        if (!in_array($task['status'], self::TASK_STATUSES, true)) {
            throw new WorkspaceValidationException('Invalid task status.');
        }
        if (!empty($task['project']) && !isset($projectIds[$task['project']])) {
            throw new WorkspaceValidationException('Invalid task project reference.');
        }
    }

    private static function validateGoal(array $goal): void
    {
        if (!isset($goal['progress']) || (!is_int($goal['progress']) && !is_float($goal['progress'])) || is_nan((float)$goal['progress']) || is_infinite((float)$goal['progress']) || $goal['progress'] < 0 || $goal['progress'] > 100) {
            throw new WorkspaceValidationException('Invalid goal progress.');
        }
    }

    private static function validateBills(array $bills): void
    {
        foreach ($bills as $bill) {
            if (!is_array($bill)) throw new WorkspaceValidationException('Bill malformado.');
            if (empty($bill['id']) || !is_string($bill['id'])) throw new WorkspaceValidationException('Invalid bill id.');
            if (empty($bill['title']) || !is_string($bill['title']) || mb_strlen($bill['title']) < 1 || mb_strlen($bill['title']) > 100) throw new WorkspaceValidationException('Invalid bill title.');
            if (!isset($bill['amount']) || (!is_int($bill['amount']) && !is_float($bill['amount'])) || is_nan((float)$bill['amount']) || is_infinite((float)$bill['amount']) || $bill['amount'] < 0) throw new WorkspaceValidationException('Invalid bill amount.');
            if (empty($bill['currency']) || !in_array($bill['currency'], self::BILL_CURRENCIES, true)) throw new WorkspaceValidationException('Invalid bill currency.');
            if (empty($bill['dueDate']) || !self::isValidDate($bill['dueDate'])) throw new WorkspaceValidationException('Invalid bill dueDate.');
            if (isset($bill['reminderDays'])) {
                if (!is_int($bill['reminderDays']) || $bill['reminderDays'] < 0 || $bill['reminderDays'] > 365) throw new WorkspaceValidationException('Invalid bill reminderDays.');
            }
            if (isset($bill['reminderTime']) && !self::isValidTime($bill['reminderTime'])) throw new WorkspaceValidationException('Invalid bill reminderTime.');
            if (isset($bill['notify']) && !is_bool($bill['notify'])) throw new WorkspaceValidationException('Invalid bill notify.');
            if (isset($bill['notes']) && (!is_string($bill['notes']) || mb_strlen($bill['notes']) > 500)) throw new WorkspaceValidationException('Invalid bill notes.');
            if (empty($bill['recurrence']) || !in_array($bill['recurrence'], self::BILL_RECURRENCES, true)) throw new WorkspaceValidationException('Invalid bill recurrence.');
            if (isset($bill['paid']) && !is_bool($bill['paid'])) throw new WorkspaceValidationException('Invalid bill paid.');
            if (isset($bill['paidAt']) && $bill['paidAt'] !== null && !self::isValidTimestamp($bill['paidAt'])) throw new WorkspaceValidationException('Invalid bill paidAt.');
            if (empty($bill['createdAt']) || !self::isValidTimestamp($bill['createdAt'])) throw new WorkspaceValidationException('Invalid bill createdAt.');
            if (empty($bill['updatedAt']) || !self::isValidTimestamp($bill['updatedAt'])) throw new WorkspaceValidationException('Invalid bill updatedAt.');
            if (isset($bill['lastNotifiedDate']) && $bill['lastNotifiedDate'] !== null && !self::isValidDate($bill['lastNotifiedDate'])) throw new WorkspaceValidationException('Invalid bill lastNotifiedDate.');
        }
    }

    private static function validateConstellations(array $constellations, array $entityIds): void
    {
        foreach ($constellations as $c) {
            if (empty($c['id']) || !is_string($c['id'])) throw new WorkspaceValidationException('Invalid constellation ID.');
            if (empty($c['name']) || !is_string($c['name'])) throw new WorkspaceValidationException('Invalid constellation name.');
            if (empty($c['color']) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $c['color'])) throw new WorkspaceValidationException('Invalid constellation color.');
            if (!isset($c['entities']) || !is_array($c['entities'])) throw new WorkspaceValidationException('Invalid constellation entities.');
            foreach ($c['entities'] as $ref) {
                if (!isset($entityIds[$ref])) throw new WorkspaceValidationException('Invalid constellation reference.');
            }
        }
    }

    private static function validateRelationships(array $relationships, array $entityIds): void
    {
        if (count($relationships) > 50000) throw new WorkspaceValidationException('Relacionamentos demais para esta versão.');
        $rels = [];
        $relationshipIds = [];
        foreach ($relationships as $r) {
            if (!is_string($r['id']) || $r['id'] === '' || mb_strlen($r['id'], 'UTF-8') > 128) throw new WorkspaceValidationException('Invalid relationship ID.');
            if (isset($relationshipIds[$r['id']])) throw new WorkspaceValidationException('Duplicate relationship ID.');
            $relationshipIds[$r['id']] = true;
            if (!is_string($r['source']) || $r['source'] === '') throw new WorkspaceValidationException('Invalid relationship source.');
            if (!is_string($r['target']) || $r['target'] === '') throw new WorkspaceValidationException('Invalid relationship target.');
            if (empty($r['type']) || !in_array($r['type'], self::RELATIONSHIP_TYPES, true)) throw new WorkspaceValidationException('Invalid relationship type.');
            if ($r['source'] === $r['target']) throw new WorkspaceValidationException('Invalid self relationship.');
            if (empty($r['createdAt']) || !self::isValidTimestamp($r['createdAt'])) throw new WorkspaceValidationException('Invalid relationship createdAt.');
            if (!isset($entityIds[$r['source']]) || !isset($entityIds[$r['target']])) throw new WorkspaceValidationException('Orphan relationship.');
            
            $key = json_encode([$r['source'], $r['target'], $r['type']], JSON_THROW_ON_ERROR);
            if (isset($rels[$key])) throw new WorkspaceValidationException('Duplicate relationship.');
            $rels[$key] = true;
        }
    }

    private static function validateEvents(array $events): void
    {
        foreach ($events as $e) {
            if (empty($e['id']) || !is_string($e['id'])) throw new WorkspaceValidationException('Invalid event ID.');
            if (empty($e['type']) || !is_string($e['type'])) throw new WorkspaceValidationException('Invalid event type.');
            if (!isset($e['description']) || !is_string($e['description'])) throw new WorkspaceValidationException('Invalid event description.');
            if (!isset($e['importance']) || !in_array($e['importance'], self::EVENT_IMPORTANCES, true)) throw new WorkspaceValidationException('Invalid event importance.');
            if (empty($e['timestamp']) || !self::isValidTimestamp($e['timestamp'])) throw new WorkspaceValidationException('Invalid event timestamp.');
            if (isset($e['entityId']) && $e['entityId'] !== null && !is_string($e['entityId'])) throw new WorkspaceValidationException('Invalid event entityId.');
        }
    }

    private static function validateFlows(array $flows): void
    {
        foreach ($flows as $f) {
            if (empty($f['id']) || !is_string($f['id'])) throw new WorkspaceValidationException('Invalid flow ID.');
            if (empty($f['name']) || !is_string($f['name'])) throw new WorkspaceValidationException('Invalid flow name.');
            if (empty($f['trigger']) || !in_array($f['trigger'], self::FLOW_TRIGGERS, true)) throw new WorkspaceValidationException('Invalid flow trigger.');
            if (empty($f['condition']) || !in_array($f['condition'], self::FLOW_CONDITIONS, true)) throw new WorkspaceValidationException('Invalid flow condition.');
            if (empty($f['action']) || !in_array($f['action'], self::FLOW_ACTIONS, true)) throw new WorkspaceValidationException('Invalid flow action.');
            if (!isset($f['enabled']) || !is_bool($f['enabled'])) throw new WorkspaceValidationException('Invalid flow enabled.');
            
            if (isset($f['graph'])) {
                if (!is_array($f['graph'])) throw new WorkspaceValidationException('Invalid flow graph type.');
                $nodes = $f['graph']['nodes'] ?? null;
                $edges = $f['graph']['edges'] ?? null;
                if (!is_array($nodes) || count($nodes) > 100) throw new WorkspaceValidationException('Invalid flow graph nodes.');
                if (!is_array($edges) || count($edges) > 300) throw new WorkspaceValidationException('Invalid flow graph edges.');
                
                $nodeMap = [];
                $triggerCount = 0;
                
                foreach ($nodes as $n) {
                    if (!is_array($n)) throw new WorkspaceValidationException('Invalid flow graph node.');
                    if (empty($n['id']) || !is_string($n['id'])) throw new WorkspaceValidationException('Invalid flow graph node id.');
                    if (empty($n['type']) || !in_array($n['type'], ['trigger', 'condition', 'action'], true)) throw new WorkspaceValidationException('Invalid flow graph node type.');
                    if (!isset($n['label']) || !is_string($n['label'])) throw new WorkspaceValidationException('Invalid flow graph node label.');
                    if (!isset($n['x']) || (!is_int($n['x']) && !is_float($n['x'])) || is_nan((float)$n['x']) || is_infinite((float)$n['x'])) throw new WorkspaceValidationException('Invalid flow graph node x.');
                    if (!isset($n['y']) || (!is_int($n['y']) && !is_float($n['y'])) || is_nan((float)$n['y']) || is_infinite((float)$n['y'])) throw new WorkspaceValidationException('Invalid flow graph node y.');
                    
                    if ($n['type'] === 'trigger') {
                        $triggerCount++;
                        if (empty($n['value']) || !in_array($n['value'], self::FLOW_TRIGGERS, true)) throw new WorkspaceValidationException('Invalid flow trigger node value.');
                    } elseif ($n['type'] === 'condition') {
                        if (empty($n['value']) || !in_array($n['value'], self::FLOW_CONDITIONS, true)) throw new WorkspaceValidationException('Invalid flow condition node value.');
                    } elseif ($n['type'] === 'action') {
                        if (empty($n['value']) || !in_array($n['value'], ['pulse', 'timeline', 'none'], true)) throw new WorkspaceValidationException('Invalid flow action node value.');
                        if (isset($n['importance']) && !in_array($n['importance'], self::EVENT_IMPORTANCES, true)) throw new WorkspaceValidationException('Invalid flow action node importance.');
                    }
                    
                    if (isset($nodeMap[$n['id']])) throw new WorkspaceValidationException('Duplicate flow graph node.');
                    $nodeMap[$n['id']] = $n['type'];
                }
                
                if ($triggerCount !== 1) throw new WorkspaceValidationException('Graph must have exactly 1 trigger node.');
                
                $adj = [];
                foreach ($nodeMap as $id => $t) {
                    $adj[$id] = [];
                }
                
                $outgoingCount = [];
                $outgoingPorts = [];
                
                foreach ($edges as $edge) {
                    if (!is_array($edge)) throw new WorkspaceValidationException('Invalid flow graph edge.');
                    if (empty($edge['source']) || !isset($nodeMap[$edge['source']])) throw new WorkspaceValidationException('Invalid flow graph edge source.');
                    if (empty($edge['target']) || !isset($nodeMap[$edge['target']])) throw new WorkspaceValidationException('Invalid flow graph edge target.');
                    if ($edge['source'] === $edge['target']) throw new WorkspaceValidationException('Self-edge is invalid.');
                    if (empty($edge['port']) || !is_string($edge['port'])) throw new WorkspaceValidationException('Invalid flow graph edge port.');
                    
                    if ($nodeMap[$edge['target']] === 'trigger') throw new WorkspaceValidationException('No edge can target a trigger.');
                    
                    $adj[$edge['source']][] = $edge['target'];
                    $outgoingCount[$edge['source']] = ($outgoingCount[$edge['source']] ?? 0) + 1;
                    $outgoingPorts[$edge['source']][] = $edge['port'];
                }
                
                foreach ($nodeMap as $id => $type) {
                    $outCount = $outgoingCount[$id] ?? 0;
                    $ports = $outgoingPorts[$id] ?? [];
                    if ($type === 'trigger') {
                        if ($outCount !== 1 || $ports[0] !== 'next') throw new WorkspaceValidationException('Trigger must have exactly 1 outgoing edge with port next.');
                    } elseif ($type === 'condition') {
                        if ($outCount !== 2 || !in_array('yes', $ports, true) || !in_array('no', $ports, true)) throw new WorkspaceValidationException('Condition must have exactly 2 outgoing edges (yes and no).');
                    } elseif ($type === 'action') {
                        if ($outCount !== 0) throw new WorkspaceValidationException('Action must have zero outgoing edges.');
                    }
                }
                
                // Reachability and Cycle Detection
                $visited = [];
                $recStack = [];
                $hasAction = false;
                
                $triggerId = null;
                foreach ($nodeMap as $id => $type) {
                    if ($type === 'trigger') {
                        $triggerId = $id;
                        break;
                    }
                }
                
                $dfs = function($u) use (&$dfs, &$visited, &$recStack, &$hasAction, &$adj, &$nodeMap) {
                    $visited[$u] = true;
                    $recStack[$u] = true;
                    
                    if ($nodeMap[$u] === 'action') $hasAction = true;
                    
                    foreach ($adj[$u] as $v) {
                        if (!isset($visited[$v])) {
                            if ($dfs($v)) return true; // Cycle found
                        } elseif (isset($recStack[$v]) && $recStack[$v]) {
                            return true; // Cycle found
                        }
                    }
                    $recStack[$u] = false;
                    return false;
                };
                
                if ($dfs($triggerId)) throw new WorkspaceValidationException('Graph must not contain cycles.');
                
                if (count($visited) !== count($nodeMap)) throw new WorkspaceValidationException('All nodes must be reachable from the trigger.');
                if (!$hasAction) throw new WorkspaceValidationException('Graph must reach at least one action.');
            }
        }
    }

    private static function validateHistory(mixed $history): void
    {
        if (!is_array($history)) throw new WorkspaceValidationException('Histórico ausente.');
        if (empty($history['baselineAt']) || !self::isValidTimestamp($history['baselineAt'])) throw new WorkspaceValidationException('Invalid baselineAt.');
        if (!isset($history['baseline']) || !is_array($history['baseline'])) throw new WorkspaceValidationException('Histórico sem baseline.');
        if (!isset($history['changes']) || !is_array($history['changes'])) throw new WorkspaceValidationException('Histórico sem changes.');
        if (count($history['changes']) > 50000) throw new WorkspaceValidationException('Histórico excede o limite.');
        
        $domainKeys = array_keys(self::ENTITY_COLLECTION_MAP);
        $domainKeys[] = 'relationships';
        $domainKeys[] = 'constellations';
        $domainKeys[] = 'flows';
        
        foreach ($domainKeys as $dk) {
            if (!isset($history['baseline'][$dk]) || !is_array($history['baseline'][$dk])) {
                throw new WorkspaceValidationException("Baseline missing domain collection: {$dk}.");
            }
        }
        
        $lastSeq = 0;
        foreach ($history['changes'] as $c) {
            if (!isset($c['sequence']) || !is_int($c['sequence']) || $c['sequence'] <= 0) throw new WorkspaceValidationException('Invalid history sequence.');
            if ($c['sequence'] <= $lastSeq) throw new WorkspaceValidationException('History sequence not strictly increasing.');
            $lastSeq = $c['sequence'];
            
            if (empty($c['eventType']) || !is_string($c['eventType'])) throw new WorkspaceValidationException('Invalid history eventType.');
            if (empty($c['collection']) || !in_array($c['collection'], $domainKeys, true)) throw new WorkspaceValidationException('Invalid history collection.');
            if (empty($c['entityId']) || !is_string($c['entityId'])) throw new WorkspaceValidationException('Invalid history entityId.');
            
            $hasBefore = isset($c['before']);
            $hasAfter = isset($c['after']);
            if (!$hasBefore && !$hasAfter) throw new WorkspaceValidationException('History change requires before or after.');
            
            if ($hasBefore) {
                if (!is_array($c['before']) || array_is_list($c['before'])) throw new WorkspaceValidationException('History before must be object.');
                if (($c['before']['id'] ?? '') !== $c['entityId']) throw new WorkspaceValidationException('History identity mismatch (before).');
            }
            if ($hasAfter) {
                if (!is_array($c['after']) || array_is_list($c['after'])) throw new WorkspaceValidationException('History after must be object.');
                if (($c['after']['id'] ?? '') !== $c['entityId']) throw new WorkspaceValidationException('History identity mismatch (after).');
            }
            if (empty($c['timestamp']) || !self::isValidTimestamp($c['timestamp'])) throw new WorkspaceValidationException('Invalid history timestamp.');
        }
    }

    /**
     * Values interpolated into SVG/CSS must be validated server-side.
     * These checks also cover historical snapshots and arbitrary nested modules.
     */
    private static function validateRenderSensitiveFields(array $state): void
    {
        self::validateNestedRenderFields($state, 0);
    }

    private static function validateNestedRenderFields(mixed $value, int $depth): void
    {
        if ($depth > 20) {
            throw new WorkspaceValidationException('Estrutura do workspace profunda demais.');
        }
        if (!is_array($value)) {
            return;
        }
        foreach ($value as $key => $child) {
            if (is_string($key) && $key === 'color' && $child !== null) {
                if (!is_string($child) || !preg_match('/^#[0-9a-fA-F]{6}$/D', $child)) {
                    throw new WorkspaceValidationException('Cor inválida: use #RRGGBB.');
                }
            }
            if (is_string($key) && in_array($key, ['__proto__', 'prototype', 'constructor'], true)) {
                throw new WorkspaceValidationException('Chave reservada no workspace.');
            }
            self::validateNestedRenderFields($child, $depth + 1);
        }
    }

    private static function walk(mixed $value, int $depth): void
    {
        if ($depth > 20) {
            throw new WorkspaceValidationException('Estrutura do workspace profunda demais.');
        }
        if (is_string($value) && strlen($value) > 500000) {
            throw new WorkspaceValidationException('Campo de texto excede o limite permitido.');
        }
        if (is_array($value)) {
            foreach ($value as $child) {
                self::walk($child, $depth + 1);
            }
        }
    }
}


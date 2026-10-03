<?php
declare(strict_types=1);

class WorkspaceValidationException extends InvalidArgumentException {}

final class WorkspaceValidator
{
    private const REQUIRED_ARRAYS = [
        'projects','tasks','goals','files','people','decisions','ideas','organizations',
        'documents','calendar','constellations','relationships','events','flows','bills'
    ];

    private const TASK_STATUSES = ['Backlog', 'Planned', 'In Progress', 'Blocked', 'Done'];
    private const EVENT_IMPORTANCES = ['Low', 'Medium', 'High', 'Critical'];
    private const BILL_CURRENCIES = ['BRL', 'USD', 'EUR'];
    private const BILL_RECURRENCES = ['none', 'weekly', 'monthly', 'yearly'];
    
    public static function validate(array $state): void
    {
        if (!isset($state['schemaVersion']) || $state['schemaVersion'] !== 3) {
            throw new WorkspaceValidationException('Invalid workspace schema.');
        }
        
        self::validateUser($state['user'] ?? null);
        self::validateSettings($state['settings'] ?? null);

        $total = 0;
        foreach (self::REQUIRED_ARRAYS as $key) {
            if (!isset($state[$key]) || !is_array($state[$key])) {
                throw new WorkspaceValidationException("Coleção inválida: {$key}.");
            }
            $total += count($state[$key]);
        }
        if ($total > 100000) {
            throw new WorkspaceValidationException('Workspace excede o limite de registros desta versão.');
        }

        if (!isset($state['recentlyViewed']) || !is_array($state['recentlyViewed'])) {
            throw new WorkspaceValidationException('Coleção inválida: recentlyViewed.');
        }
        if (!isset($state['insightRegistry']) || !is_array($state['insightRegistry'])) {
            throw new WorkspaceValidationException('Coleção inválida: insightRegistry.');
        }

        $ids = [];
        foreach (self::REQUIRED_ARRAYS as $key) {
            if (in_array($key, ['relationships', 'events', 'flows', 'constellations', 'history'], true)) continue;
            
            foreach ($state[$key] as $entity) {
                if (!is_array($entity)) throw new WorkspaceValidationException("Entidade malformada em {$key}.");
                if (empty($entity['id']) || !is_string($entity['id'])) throw new WorkspaceValidationException('Invalid entity ID.');
                if (isset($ids[$entity['id']])) throw new WorkspaceValidationException('Duplicate entity ID.');
                $ids[$entity['id']] = true;
                
                self::validateEntityBase($entity, $key);
                
                if ($key === 'tasks') self::validateTask($entity);
                if ($key === 'goals') self::validateGoal($entity);
                if ($key === 'bills') self::validateBill($entity);
            }
        }
        
        foreach ($state['tasks'] as $task) {
            if (!empty($task['project']) && !isset($ids[$task['project']])) {
                throw new WorkspaceValidationException('Invalid task project reference.');
            }
        }

        self::validateConstellations($state['constellations'], $ids);
        self::validateRelationships($state['relationships'], $ids);
        self::validateEvents($state['events']);
        self::validateHistory($state['history'] ?? null);

        self::walk($state, 0);
    }

    private static function validateUser(mixed $user): void
    {
        if (!is_array($user) || empty($user['name']) || !is_string($user['name'])) {
            throw new WorkspaceValidationException('Workspace sem usuário válido.');
        }
        if (mb_strlen($user['name']) > 60) {
            throw new WorkspaceValidationException('Nome de usuário excede limite.');
        }
    }

    private static function validateSettings(mixed $settings): void
    {
        if (!is_array($settings)) {
            throw new WorkspaceValidationException('Workspace sem configurações válidas.');
        }
    }

    private static function validateEntityBase(array $entity, string $collection): void
    {
        $name = $entity['name'] ?? $entity['title'] ?? null;
        if (!is_string($name)) throw new WorkspaceValidationException("Invalid entity name in {$collection}.");
        if (!isset($entity['type']) || !is_string($entity['type'])) throw new WorkspaceValidationException("Invalid entity type in {$collection}.");
        if (!isset($entity['tags']) || !is_array($entity['tags'])) throw new WorkspaceValidationException("Invalid tags in {$collection}.");
        if (!isset($entity['status']) || !is_string($entity['status'])) throw new WorkspaceValidationException("Invalid status in {$collection}.");
    }

    private static function validateTask(array $task): void
    {
        if (!in_array($task['status'], self::TASK_STATUSES, true)) {
            throw new WorkspaceValidationException('Invalid task status.');
        }
    }

    private static function validateGoal(array $goal): void
    {
        if (isset($goal['progress'])) {
            if (!is_numeric($goal['progress']) || $goal['progress'] < 0 || $goal['progress'] > 100) {
                throw new WorkspaceValidationException('Invalid goal progress.');
            }
        }
    }

    private static function validateBill(array $bill): void
    {
        if (!isset($bill['amount']) || !is_numeric($bill['amount']) || $bill['amount'] < 0) throw new WorkspaceValidationException('Invalid bill amount.');
        if (!isset($bill['currency']) || !in_array($bill['currency'], self::BILL_CURRENCIES, true)) throw new WorkspaceValidationException('Invalid bill currency.');
        if (isset($bill['reminderDays'])) {
            if (!is_numeric($bill['reminderDays']) || $bill['reminderDays'] < 0 || $bill['reminderDays'] > 365) throw new WorkspaceValidationException('Invalid bill reminderDays.');
        }
        if (!isset($bill['recurrence']) || !in_array($bill['recurrence'], self::BILL_RECURRENCES, true)) throw new WorkspaceValidationException('Invalid bill recurrence.');
    }

    private static function validateConstellations(array $constellations, array $ids): void
    {
        foreach ($constellations as $c) {
            if (empty($c['id']) || !is_string($c['id'])) throw new WorkspaceValidationException('Invalid constellation ID.');
            if (empty($c['name']) || !is_string($c['name'])) throw new WorkspaceValidationException('Invalid constellation name.');
            if (empty($c['color']) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $c['color'])) throw new WorkspaceValidationException('Invalid constellation color.');
            if (!isset($c['entities']) || !is_array($c['entities'])) throw new WorkspaceValidationException('Invalid constellation entities.');
            foreach ($c['entities'] as $ref) {
                if (!isset($ids[$ref])) throw new WorkspaceValidationException('Invalid constellation reference.');
            }
        }
    }

    private static function validateRelationships(array $relationships, array $ids): void
    {
        if (count($relationships) > 50000) throw new WorkspaceValidationException('Relacionamentos demais para esta versão.');
        $rels = [];
        foreach ($relationships as $r) {
            if (empty($r['id']) || !is_string($r['id'])) throw new WorkspaceValidationException('Invalid relationship ID.');
            if (empty($r['source']) || !is_string($r['source'])) throw new WorkspaceValidationException('Invalid relationship source.');
            if (empty($r['target']) || !is_string($r['target'])) throw new WorkspaceValidationException('Invalid relationship target.');
            if (empty($r['type']) || !is_string($r['type'])) throw new WorkspaceValidationException('Invalid relationship type.');
            if ($r['source'] === $r['target']) throw new WorkspaceValidationException('Invalid self relationship.');
            if (!isset($ids[$r['source']]) || !isset($ids[$r['target']])) throw new WorkspaceValidationException('Orphan relationship.');
            
            $key = $r['source'] . '|' . $r['target'] . '|' . $r['type'];
            if (isset($rels[$key])) throw new WorkspaceValidationException('Duplicate relationship.');
            $rels[$key] = true;
        }
    }

    private static function validateEvents(array $events): void
    {
        foreach ($events as $e) {
            if (!empty($e['importance']) && !in_array($e['importance'], self::EVENT_IMPORTANCES, true)) {
                throw new WorkspaceValidationException('Invalid event importance.');
            }
        }
    }

    private static function validateHistory(mixed $history): void
    {
        if (!is_array($history) || !isset($history['changes']) || !is_array($history['changes'])) {
            throw new WorkspaceValidationException('Histórico ausente ou inválido.');
        }
        if (count($history['changes']) > 50000) {
            throw new WorkspaceValidationException('Histórico excede o limite desta versão.');
        }
        
        $lastSeq = -1;
        foreach ($history['changes'] as $c) {
            if (!isset($c['sequence']) || !is_int($c['sequence'])) throw new WorkspaceValidationException('Invalid history sequence.');
            if ($c['sequence'] <= $lastSeq) throw new WorkspaceValidationException('History sequence not strictly increasing.');
            $lastSeq = $c['sequence'];
            
            if (empty($c['entityId']) || !is_string($c['entityId'])) throw new WorkspaceValidationException('Invalid history entityId.');
            if (isset($c['before']) && is_array($c['before'])) {
                if (($c['before']['id'] ?? '') !== $c['entityId']) throw new WorkspaceValidationException('History identity mismatch (before).');
            }
            if (isset($c['after']) && is_array($c['after'])) {
                if (($c['after']['id'] ?? '') !== $c['entityId']) throw new WorkspaceValidationException('History identity mismatch (after).');
            }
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

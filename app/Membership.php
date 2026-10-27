<?php
declare(strict_types=1);

/** Membership is calculated from authenticated server state, never client flags. */
final class Membership
{
    public const PREMIUM_PRICE_BRL = 25;

    /** Controlled by the server operator; no checkout or public enrollment. */
    public static function earlyAccessForUser(array $user): bool
    {
        $publicId = strtolower((string)($user['public_id'] ?? ''));
        if (!preg_match('/^[a-f0-9]{32}$/D', $publicId)) return false;
        $entries = explode(',', Env::get('PREMIUM_EARLY_ACCESS_PUBLIC_IDS', '') ?? '');
        foreach ($entries as $entry) {
            $allowed = strtolower(trim($entry));
            if (preg_match('/^[a-f0-9]{32}$/D', $allowed) && hash_equals($allowed, $publicId)) return true;
        }
        return false;
    }

    public static function describe(array $state, bool $premiumEntitled = false): array
    {
        $active = static fn(string $key): array => array_values(array_filter($state[$key] ?? [], static fn(array $item): bool => empty($item['archived'])));
        $tasks = $active('tasks');
        $milestones = [
            ['label' => 'Organizar um projeto', 'done' => count($active('projects')) >= 1],
            ['label' => 'Planejar cinco tarefas', 'done' => count($tasks) >= 5],
            ['label' => 'Concluir três tarefas', 'done' => count(array_filter($tasks, static fn(array $t): bool => ($t['status'] ?? '') === 'Done')) >= 3],
            ['label' => 'Definir uma meta', 'done' => count($active('goals')) >= 1],
            ['label' => 'Criar três conexões', 'done' => count($state['relationships'] ?? []) >= 3],
            ['label' => 'Organizar uma constelação', 'done' => count($active('constellations')) >= 1],
        ];
        $score = count(array_filter($milestones, static fn(array $m): bool => $m['done']));
        $level = $premiumEntitled ? 3 : ($score >= 3 ? 2 : 1);
        return [
            'level' => $level,
            'name' => [1 => 'Membro Explorer', 2 => 'Membro Orbit', 3 => 'Membro One Premium'][$level],
            'score' => $score,
            'milestones' => $milestones,
            'nextAt' => $level === 1 ? 3 : null,
            'premium' => [
                'price' => self::PREMIUM_PRICE_BRL,
                'currency' => 'BRL',
                'period' => 'month',
                'checkoutAvailable' => false,
                'earlyAccessOnly' => true,
                'entitled' => $premiumEntitled,
                'message' => 'O One Premium está liberado apenas para alguns usuários selecionados. Ainda não está disponível para compra.',
            ],
            'features' => [
                'reports' => $level >= 2,
                'export' => $premiumEntitled,
                'encryptedBackup' => $premiumEntitled,
                'insights' => $premiumEntitled,
            ],
        ];
    }

    public static function report(array $state): array
    {
        $tasks = array_values(array_filter($state['tasks'] ?? [], static fn(array $t): bool => empty($t['archived'])));
        $projects = array_values(array_filter($state['projects'] ?? [], static fn(array $p): bool => empty($p['archived'])));
        $rows = [];
        foreach ($projects as $project) {
            $items = array_filter($tasks, static fn(array $t): bool => ($t['project'] ?? null) === $project['id']);
            $done = count(array_filter($items, static fn(array $t): bool => ($t['status'] ?? '') === 'Done'));
            $blocked = count(array_filter($items, static fn(array $t): bool => ($t['status'] ?? '') === 'Blocked'));
            $rows[] = ['name' => $project['name'], 'tasks' => count($items), 'done' => $done, 'blocked' => $blocked,
                'progress' => count($items) ? (int) round(100 * $done / count($items)) : 0];
        }
        usort($rows, static fn(array $a, array $b): int => $b['blocked'] <=> $a['blocked']);
        return ['projects' => $rows, 'tasks' => count($tasks),
            'done' => count(array_filter($tasks, static fn(array $t): bool => ($t['status'] ?? '') === 'Done')),
            'blocked' => count(array_filter($tasks, static fn(array $t): bool => ($t['status'] ?? '') === 'Blocked')),
            'generatedAt' => gmdate('c')];
    }

    /** Premium-only read-only insights. No fabricated predictions or AI claims. */
    public static function insights(array $state): array
    {
        $report = self::report($state);
        $tasks = array_values(array_filter($state['tasks'] ?? [], static fn(array $t): bool => empty($t['archived'])));
        $buckets = array_fill_keys(['Backlog', 'Planned', 'In Progress', 'Blocked', 'Done'], 0);
        foreach ($tasks as $task) {
            $status = (string)($task['status'] ?? '');
            if (array_key_exists($status, $buckets)) $buckets[$status]++;
        }
        $attention = array_values(array_filter($report['projects'], static fn(array $p): bool => $p['blocked'] > 0));
        $attention = array_slice($attention, 0, 5);
        $completion = $report['tasks'] ? (int)round(100 * $report['done'] / $report['tasks']) : 0;
        return [
            'taskStatuses' => $buckets,
            'completionPercent' => $completion,
            'activeProjects' => count($report['projects']),
            'blockedProjects' => count(array_filter($report['projects'], static fn(array $p): bool => $p['blocked'] > 0)),
            'attention' => $attention,
            'generatedAt' => gmdate('c'),
        ];
    }

    public static function csvCell(string $value): string
    {
        return preg_match('/^[\\x00-\\x20]*[=+@\\-]/u', $value) ? "'" . $value : $value;
    }
}

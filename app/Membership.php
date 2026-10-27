<?php
declare(strict_types=1);

/** Free workspace progression, computed only from the persisted workspace. */
final class Membership
{
    public static function describe(array $state, bool $premiumAuthorized = false): array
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
        $level = $premiumAuthorized ? 3 : ($score >= 3 ? 2 : 1);
        return ['level' => $level, 'name' => [1 => 'Membro Explorer', 2 => 'Membro Orbit', 3 => 'Membro One Premium'][$level],
            'score' => $score, 'milestones' => $milestones, 'nextAt' => $level === 1 ? 3 : null,
            'premium' => ['monthlyPrice' => 25, 'currency' => 'BRL', 'purchasesEnabled' => false, 'invitationOnly' => true, 'authorized' => $premiumAuthorized],
            'features' => ['reports' => $level >= 2, 'export' => $level >= 3, 'encryptedBackup' => $level >= 3, 'insights' => $level >= 3]];
    }

    /** Premium is granted only by a trusted, server-side allowlist (numeric account IDs). */
    public static function isPremiumAuthorized(int $userId): bool
    {
        if ($userId <= 0) return false;
        $configured = Env::get('PREMIUM_ALLOWED_USER_IDS', '') ?: '';
        foreach (explode(',', $configured) as $id) {
            $id = trim($id);
            if (ctype_digit($id) && (int) $id === $userId) return true;
        }
        return false;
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

    /** Premium read-only decision support derived from the current saved workspace. */
    public static function insights(array $state): array
    {
        $report = self::report($state);
        $rows = $report['projects'];
        $atRisk = array_values(array_filter($rows, static fn(array $p): bool => $p['blocked'] > 0));
        $unfinished = max(0, $report['tasks'] - $report['done']);
        $completion = $report['tasks'] ? (int) round(100 * $report['done'] / $report['tasks']) : 0;
        usort($atRisk, static fn(array $a, array $b): int => ($b['blocked'] <=> $a['blocked']) ?: strcmp($a['name'], $b['name']));
        return [
            'completionRate' => $completion,
            'unfinishedTasks' => $unfinished,
            'blockedTasks' => $report['blocked'],
            'projectsAtRisk' => array_slice($atRisk, 0, 5),
            'recommendation' => $report['blocked'] > 0
                ? 'Comece pelas tarefas bloqueadas para destravar seu portfólio.'
                : ($unfinished > 0 ? 'Priorize as tarefas abertas de seus projetos em andamento.' : 'Nenhuma pendência detectada nos dados salvos.'),
        ];
    }

    public static function csvCell(string $value): string
    {
        // Neutralize spreadsheet formulas, including leading control characters.
        return preg_match('/^[\x00-\x20]*[=+@\-]/u', $value) ? "'" . $value : $value;
    }
}

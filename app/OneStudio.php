<?php
declare(strict_types=1);

/**
 * Phase 1: read-only, deterministic insights. No modifications to the workspace,
 * no external AI provider, billing, webhook execution or background side effects.
 */
final class OneStudio
{
    private static function active(array $state, string $collection): array
    {
        return array_values(array_filter($state[$collection] ?? [], static fn($r): bool =>
            is_array($r) && empty($r['archived'])));
    }

    public static function overview(array $state): array
    {
        $tasks = self::active($state, 'tasks');
        $projects = self::active($state, 'projects');
        $statuses = array_fill_keys(['Backlog', 'Planned', 'In Progress', 'Blocked', 'Done'], 0);
        foreach ($tasks as $task) {
            $status = $task['status'] ?? 'Backlog';
            if (isset($statuses[$status])) $statuses[$status]++;
        }
        $done = $statuses['Done'];
        $count = count($tasks);
        $goals = self::active($state, 'goals');
        $goalProgress = count($goals) ? (int) round(array_sum(array_map(static fn($g): float =>
            (float)($g['progress'] ?? 0), $goals)) / count($goals)) : 0;
        $projectsSummary = [];
        foreach ($projects as $project) {
            $related = array_values(array_filter($tasks, static fn($task): bool =>
                ($task['project'] ?? null) === ($project['id'] ?? null)));
            $completed = count(array_filter($related, static fn($task): bool => ($task['status'] ?? '') === 'Done'));
            $blocked = count(array_filter($related, static fn($task): bool => ($task['status'] ?? '') === 'Blocked'));
            $projectsSummary[] = [
                'name' => (string)($project['name'] ?? ''),
                'total' => count($related), 'done' => $completed, 'blocked' => $blocked,
                'percentage' => count($related) ? (int) round($completed * 100 / count($related)) : 0,
            ];
        }
        usort($projectsSummary, static fn($a, $b): int => ($b['blocked'] <=> $a['blocked']) ?: ($a['percentage'] <=> $b['percentage']));
        return [
            'projects' => count($projects), 'tasks' => $count, 'done' => $done,
            'completion' => $count ? (int)round($done * 100 / $count) : 0,
            'goals' => count($goals), 'goalProgress' => $goalProgress,
            'relationships' => count(self::active($state, 'relationships')),
            'constellations' => count(self::active($state, 'constellations')),
            'documents' => count(self::active($state, 'documents')),
            'flows' => count(self::active($state, 'flows')),
            'statuses' => $statuses, 'projectSummary' => array_slice($projectsSummary, 0, 8),
        ];
    }

    public static function quests(array $state): array
    {
        $membership = Membership::describe($state);
        $base = array_map(static fn($m): array => ['title' => $m['label'], 'done' => $m['done']], $membership['milestones']);
        $overview = self::overview($state);
        $extra = [
            ['title' => 'Criar cinco projetos', 'done' => $overview['projects'] >= 5],
            ['title' => 'Concluir dez tarefas', 'done' => $overview['done'] >= 10],
            ['title' => 'Criar dois documentos', 'done' => $overview['documents'] >= 2],
            ['title' => 'Construir uma rede de dez conexões', 'done' => $overview['relationships'] >= 10],
            ['title' => 'Manter três metas ativas', 'done' => $overview['goals'] >= 3],
        ];
        return [
            'earned' => count(array_filter(array_merge($base, $extra), static fn($m): bool => $m['done'])),
            'total' => count($base) + count($extra), 'milestones' => array_merge($base, $extra),
            'orbitUnlocked' => $membership['level'] >= 2, 'orbitRequired' => 3,
            'orbitProgress' => min(3, $membership['score']),
        ];
    }

    public static function guidance(array $state): array
    {
        $o = self::overview($state);
        $tips = [];
        if ($o['statuses']['Blocked'] > 0) $tips[] = "Há {$o['statuses']['Blocked']} tarefas bloqueadas. Analise dependências antes de criar novas tarefas.";
        if ($o['tasks'] > 0 && $o['completion'] < 35) $tips[] = 'A taxa de conclusão está abaixo de 35%. Priorize uma tarefa pequena para recuperar o ritmo.';
        if ($o['projects'] > 0 && $o['goals'] === 0) $tips[] = 'Associe uma meta aos seus projetos para ter uma direção mensurável.';
        if ($o['projects'] > 0 && $o['relationships'] === 0) $tips[] = 'Conecte tarefas e projetos na galáxia para revelar relações.';
        if ($o['goals'] > 0 && $o['goalProgress'] < 25) $tips[] = 'Suas metas têm avanço médio baixo. Divida uma meta em etapas menores.';
        if (!$tips) $tips[] = $o['tasks'] === 0
            ? 'Comece criando um projeto e cinco tarefas. Isso ajuda a desbloquear o nível Orbit.'
            : 'Seu portfólio está organizado. Revise prioridades e acompanhe as entregas.';
        return ['mode' => 'rules', 'externalAI' => false, 'tips' => array_slice($tips, 0, 5),
            'summary' => "Você tem {$o['projects']} projetos, {$o['tasks']} tarefas e {$o['completion']}% de conclusão."];
    }

    public static function flowPreview(array $state): array
    {
        $o = self::overview($state);
        $suggestions = [];
        if ($o['statuses']['Blocked']) $suggestions[] = [
            'trigger' => 'task_blocked', 'action' => 'pulse',
            'matches' => $o['statuses']['Blocked'],
            'description' => 'Sinalizar tarefas bloqueadas no painel Pulse',
        ];
        if ($o['done']) $suggestions[] = [
            'trigger' => 'task_completed', 'action' => 'timeline',
            'matches' => $o['done'],
            'description' => 'Destacar tarefas concluídas na linha do tempo',
        ];
        return ['configuredFlows' => $o['flows'], 'mode' => 'dry-run',
            'executed' => false, 'suggestions' => $suggestions];
    }

    public static function templates(): array
    {
        return [
            ['id' => 'project', 'name' => 'Planejamento de projetos',
                'description' => 'Cronograma, responsáveis e prioridades para começar com clareza.'],
            ['id' => 'study', 'name' => 'Plano de estudos',
                'description' => 'Matérias, revisão, sessões de estudo e metas semanais.'],
            ['id' => 'finance', 'name' => 'Controle financeiro',
                'description' => 'Receitas, despesas e categorias em uma planilha simples.'],
            ['id' => 'habits', 'name' => 'Hábitos e rotina',
                'description' => 'Acompanhe rotina, frequência e pequenos avanços.'],
            ['id' => 'content', 'name' => 'Calendário de conteúdo',
                'description' => 'Ideias, canais, responsáveis e datas de publicação.'],
        ];
    }

    public static function templateRows(string $id): array
    {
        return match ($id) {
            'project' => [
                ['Projeto', 'Entrega', 'Responsável', 'Prioridade', 'Status', 'Prazo'],
                ['Meu projeto', 'Definir escopo', '', 'Alta', 'Planejado', ''],
                ['Meu projeto', 'Revisar entregas', '', 'Média', 'Planejado', ''],
            ],
            'study' => [
                ['Matéria', 'Tópico', 'Tempo (min)', 'Revisão', 'Status'],
                ['Exemplo', 'Introdução', '25', '', 'Pendente'],
            ],
            'finance' => [
                ['Data', 'Descrição', 'Categoria', 'Tipo', 'Valor (R$)'],
                ['', 'Exemplo', 'Outros', 'Despesa', '0'],
            ],
            'habits' => [
                ['Hábito', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
                ['Leitura', '', '', '', '', '', '', ''],
            ],
            'content' => [
                ['Ideia', 'Canal', 'Responsável', 'Data', 'Status'],
                ['Primeira publicação', '', '', '', 'Rascunho'],
            ],
            default => throw new InvalidArgumentException('Modelo desconhecido.'),
        };
    }
}

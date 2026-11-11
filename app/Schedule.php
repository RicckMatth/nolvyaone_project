<?php
declare(strict_types=1);

const SCHEDULE_ACTIONS = ['generateSchedule', 'publishSchedule', 'discardSchedule', 'startBreak', 'endBreak'];
const SCHEDULE_BREAKS = ['short'=>10, 'long'=>20, 'meal'=>60];

function scheduleDate(mixed $value): DateTimeImmutable {
    $zone = new DateTimeZone('America/Sao_Paulo');
    $date = is_string($value) ? DateTimeImmutable::createFromFormat('!Y-m-d', $value, $zone) : false;
    if (!$date || $date->format('Y-m-d') !== $value || $value < '2000-01-01' || $value > '2100-12-31') {
        throw new InvalidArgumentException('Data inválida.');
    }
    return $date;
}

function scheduleView(array $state, array $modules, array $context, string $role): array {
    $visible = array_fill_keys(array_column($modules, 'id'), true);
    $rows = array_values(array_filter($state['shifts'] ?? [], static fn($row) =>
        isset($visible[$row['moduleId']]) && isset($context['members'][$row['employee']]) &&
        (in_array($role,['manager','ti_admin'],true) || ($row['employee'] === $context['email'] && $row['status'] === 'published'))
    ));
    return ['shifts'=>$rows];
}

function scheduleGenerate(array $input, array $context, array $module): array {
    $from = scheduleDate($input['from'] ?? null);
    $to = scheduleDate($input['to'] ?? null);
    $days = (int)$from->diff($to)->format('%r%a');
    $employees = $input['employees'] ?? [];
    if ($days < 0 || $days > 61 || !is_array($employees) || !array_is_list($employees) || !$employees || count($employees) > 100) {
        throw new InvalidArgumentException('Escolha até 100 colaboradores e um período de até 62 dias.');
    }
    foreach ($employees as $employee) {
        if (!is_string($employee) || !isset($context['members'][$employee])) throw new InvalidArgumentException('Colaborador fora do espaço.');
    }
    $employees = array_unique($employees);
    if (count($employees) * ($days + 1) > 1500) throw new InvalidArgumentException('Gere até 1.500 registros por vez.');
    $pattern = $input['pattern'] ?? '';
    $cycles = ['5x2'=>[5,7], '6x1'=>[6,7], '12x36'=>[1,2], 'work'=>[1,1], 'off'=>[0,1], 'vacation'=>[0,1]];
    if (!is_string($pattern) || !isset($cycles[$pattern])) throw new InvalidArgumentException('Modelo de escala inválido.');
    [$workDays, $cycle] = $cycles[$pattern];
    $clock = $input['start'] ?? '';
    $minutes = $pattern === '12x36' ? 720 : ($input['minutes'] ?? 480);
    $balance = $input['balance'] ?? 0;
    if ($workDays && (!is_string($clock) || !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D', $clock) ||
        !is_int($minutes) || $minutes < 30 || $minutes > 960)) throw new InvalidArgumentException('Informe o início e uma duração entre 30 e 960 minutos.');
    if (!is_int($balance) || abs($balance) > 960) throw new InvalidArgumentException('Ajuste de banco de horas inválido.');
    $windows = $input['breaks'] ?? [];
    $stagger = $input['stagger'] ?? 0;
    if (!is_array($windows) || !array_is_list($windows) || count($windows) > 3 || !is_int($stagger) || $stagger < 0 || $stagger > 60) {
        throw new InvalidArgumentException('Programação de pausas inválida.');
    }
    foreach ($windows as $window) {
        if (!is_array($window) || !is_string($window['kind'] ?? null) || !isset(SCHEDULE_BREAKS[$window['kind']]) ||
            !is_int($window['offset'] ?? null) || $window['offset'] < 0) throw new InvalidArgumentException('Informe o tipo e os minutos após o início do turno.');
    }
    $rows = [];
    foreach (array_values($employees) as $index => $employee) {
        for ($day = 0; $day <= $days; $day++) {
            $date = $from->modify("+$day days");
            $working = $day % $cycle < $workDays;
            $start = $end = null;
            $breaks = [];
            if ($working) {
                [$hour, $minute] = array_map('intval', explode(':', $clock));
                $start = $date->setTime($hour, $minute)->getTimestamp() * 1000;
                $end = $start + $minutes * 60000;
                foreach ($windows as $window) {
                    $begin = $start + ($window['offset'] + $index * $stagger) * 60000;
                    $finish = $begin + SCHEDULE_BREAKS[$window['kind']] * 60000;
                    if ($finish > $end) throw new InvalidArgumentException('Uma pausa escalonada ultrapassa o fim do turno.');
                    foreach ($breaks as $other) {
                        if ($begin < $other['end'] && $finish > $other['start']) throw new InvalidArgumentException('As pausas do mesmo colaborador se sobrepõem.');
                    }
                    $breaks[] = ['id'=>bin2hex(random_bytes(12)), 'kind'=>$window['kind'], 'start'=>$begin, 'end'=>$finish, 'startedAt'=>null, 'endedAt'=>null];
                }
            }
            $rows[] = ['id'=>bin2hex(random_bytes(12)), 'moduleId'=>$module['id'], 'employee'=>$employee,
                'date'=>$date->format('Y-m-d'), 'kind'=>$working?'work':($pattern==='vacation'?'vacation':'off'),
                'start'=>$start, 'end'=>$end, 'balance'=>$working?$balance:0, 'breaks'=>$breaks, 'status'=>'draft'];
        }
    }
    return $rows;
}

function scheduleKey(array $row): string {
    return $row['moduleId'].'|'.$row['employee'].'|'.$row['date'];
}

function scheduleTransition(array $state, array $context, array $input, int $now): array {
    $module = helpdeskModule($state, validId($input['moduleId'] ?? null));
    $role = enterpriseRole($context, $state);
    if (!$module || $module['template'] !== 'schedules' || $module['status'] === 'archived' ||
        !enterpriseAllowed($module, $role, 'view') ||
        ($module['projectId'] !== null && !in_array($module['projectId'], array_column($context['projects'], 'id'), true))) {
        throw new DomainException('Escala indisponível.');
    }
    $action = $input['action'];
    $state['shifts'] ??= [];
    if (in_array($action, ['startBreak','endBreak'], true)) {
        foreach ($state['shifts'] as &$row) {
            if ($row['moduleId'] !== $module['id'] || $row['id'] !== ($input['shiftId'] ?? '') ||
                $row['employee'] !== $context['email'] || $row['status'] !== 'published' || $module['status'] !== 'published') continue;
            foreach ($row['breaks'] as &$break) {
                if ($break['id'] !== ($input['breakId'] ?? '')) continue;
                if ($action === 'startBreak') {
                    if ($break['startedAt'] !== null || $now < $break['start'] || $now >= $break['end']) throw new DomainException('Esta pausa está fora da janela de início ou já foi registrada.');
                    foreach ($state['shifts'] as $other) {
                        if ($other['employee'] !== $context['email']) continue;
                        foreach ($other['breaks'] as $active) {
                            if ($active['startedAt'] !== null && $active['endedAt'] === null) throw new DomainException('Encerre a pausa em andamento primeiro.');
                        }
                    }
                    $break['startedAt'] = $now;
                } else {
                    if ($break['startedAt'] === null || $break['endedAt'] !== null) throw new DomainException('Esta pausa não está em andamento.');
                    $break['endedAt'] = $now;
                }
                unset($break, $row);
                return $state;
            }
            unset($break);
        }
        throw new DomainException('Pausa indisponível.');
    }
    if (!in_array($role,['manager','ti_admin'],true)) throw new DomainException('Apenas Gestores geram e publicam escalas.');
    if ($action === 'generateSchedule') {
        $generated = scheduleGenerate($input, $context, $module);
        $keys = array_fill_keys(array_map('scheduleKey', $generated), true);
        $state['shifts'] = array_merge(array_values(array_filter($state['shifts'], static fn($row) =>
            $row['status'] !== 'draft' || !isset($keys[scheduleKey($row)]))), $generated);
        if (count($state['shifts']) > 12000) throw new InvalidArgumentException('Limite de 12.000 registros de escala por espaço.');
        return $state;
    }
    $drafts = array_values(array_filter($state['shifts'], static fn($row) => $row['moduleId'] === $module['id'] && $row['status'] === 'draft'));
    if ($action === 'discardSchedule') {
        $state['shifts'] = array_values(array_filter($state['shifts'], static fn($row) => $row['moduleId'] !== $module['id'] || $row['status'] !== 'draft'));
        return $state;
    }
    if (!$drafts || $module['status'] !== 'published') throw new InvalidArgumentException('Publique a ferramenta e gere um rascunho primeiro.');
    $keys = array_fill_keys(array_map('scheduleKey', $drafts), true);
    $remaining = [];
    foreach ($state['shifts'] as $row) {
        if ($row['moduleId'] === $module['id'] && $row['status'] === 'draft') continue;
        if (isset($keys[scheduleKey($row)])) {
            foreach ($row['breaks'] as $break) {
                if ($break['startedAt'] !== null) throw new DomainException('Uma escala com pausa registrada não pode ser substituída.');
            }
            continue;
        }
        $remaining[] = $row;
    }
    $byEmployee = [];
    foreach (array_merge($remaining, $drafts) as $row) {
        if ($row['moduleId'] === $module['id'] && $row['kind'] === 'work') $byEmployee[$row['employee']][] = $row;
    }
    foreach ($byEmployee as $rows) {
        usort($rows, static fn($a,$b) => $a['start'] <=> $b['start']);
        for ($i = 1; $i < count($rows); $i++) {
            if ($rows[$i]['start'] < $rows[$i-1]['end']) throw new InvalidArgumentException('Há turnos sobrepostos para o mesmo colaborador.');
        }
    }
    $employees = [];
    foreach ($drafts as $row) {
        if (!isset($context['members'][$row['employee']])) throw new DomainException('Um colaborador saiu do espaço. Revise o rascunho.');
        $employeeContext = ['email'=>$row['employee'], 'baseRole'=>$context['members'][$row['employee']] === 'manager' ? 'manager' : 'user', 'tiAdmin'=>($row['employee']===$context['email'] && ($context['tiAdmin']??false)===true) || enterpriseIsPrimaryTiAdminEmail($row['employee'])];
        if (!enterpriseAllowed($module, enterpriseRole($employeeContext, $state), 'view')) {
            throw new DomainException('Há colaboradores sem acesso à ferramenta. Revise as permissões da aba antes de publicar.');
        }
        $row['status'] = 'published';
        $remaining[] = $row;
        $employees[$row['employee']] = true;
    }
    if (count($employees) > 100) throw new InvalidArgumentException('Publique escalas para até 100 colaboradores por vez.');
    $state['shifts'] = $remaining;
    foreach (array_keys($employees) as $employee) {
        helpdeskNotice($state, $module, 'Sua escala foi atualizada', $module['name'].' · Confira seus turnos e pausas.', $now, null, $employee);
    }
    return $state;
}

<?php
declare(strict_types=1);

function deckString(mixed $value, int $max, ?string $pattern = null): string
{
    if (!is_string($value) || ($value = trim($value)) === '' || strlen($value) > $max
        || ($pattern !== null && !preg_match($pattern, $value))) {
        throw new InvalidArgumentException('Campo inválido no layout.');
    }
    return $value;
}

function deckList(mixed $value, int $min, int $max): array
{
    if (!is_array($value) || !array_is_list($value) || count($value) < $min || count($value) > $max) {
        throw new InvalidArgumentException('Quantidade de itens inválida no layout.');
    }
    return $value;
}

function deckImageURL(mixed $value): string
{
    if (!is_string($value) || strlen($value) > 500 || $value !== trim($value)
        || preg_match('/[\x00-\x20\x7f]/', $value) || str_contains($value, chr(92))) {
        throw new InvalidArgumentException('Use um link HTTPS válido para o ícone.');
    }
    if ($value === '') return '';
    $u = parse_url($value);
    $host = strtolower($u['host'] ?? '');
    if (!filter_var($value, FILTER_VALIDATE_URL) || ($u['scheme'] ?? '') !== 'https'
        || isset($u['user']) || isset($u['pass']) || isset($u['port'])
        || !preg_match('/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/D', $host)
        || preg_match('/\.(local|localhost|internal|test|invalid|onion|lan)$/D', $host)) {
        throw new InvalidArgumentException('Use um link HTTPS público para o ícone.');
    }
    return $value;
}

function deckLayout(mixed $layout): array
{
    if (!is_array($layout) || !is_bool($layout['pinned'] ?? null)) {
        throw new InvalidArgumentException('Layout inválido.');
    }
    $idPattern = '/^[a-zA-Z0-9_-]{1,64}$/D';
    $profiles = [];
    $profileIds = [];
    foreach (deckList($layout['profiles'] ?? null, 1, 10) as $p) {
        if (!is_array($p)) throw new InvalidArgumentException('Perfil inválido.');
        $pid = deckString($p['id'] ?? null, 64, $idPattern);
        if (isset($profileIds[$pid])) throw new InvalidArgumentException('Perfil duplicado.');
        $profileIds[$pid] = true;
        $pages = [];
        $pageIds = [];
        foreach (deckList($p['pages'] ?? null, 1, 12) as $g) {
            if (!is_array($g)) throw new InvalidArgumentException('Página inválida.');
            $gid = deckString($g['id'] ?? null, 64, $idPattern);
            if (isset($pageIds[$gid])) throw new InvalidArgumentException('Página duplicada.');
            $pageIds[$gid] = true;
            $keys = [];
            $keyIds = [];
            foreach (deckList($g['keys'] ?? null, 0, 24) as $k) {
                if (!is_array($k)) throw new InvalidArgumentException('Botão inválido.');
                $kid = deckString($k['id'] ?? null, 64, $idPattern);
                if (isset($keyIds[$kid])) throw new InvalidArgumentException('Botão duplicado.');
                $keyIds[$kid] = true;
                $kind = $k['kind'] ?? null;
                $color = $k['color'] ?? null;
                if (!in_array($kind, ['web', 'app', 'key', 'page', 'native', 'winapp'], true) || !in_array($color, ['lime', 'cyan', 'violet', 'amber', 'slate'], true)) {
                    throw new InvalidArgumentException('Tipo ou cor de botão inválidos.');
                }
                $target = deckString($k['target'] ?? null, $kind === 'web' ? 500 : 65, in_array($kind,['native','winapp'],true) ? '/^[0-9a-f]{32}:[0-9a-f]{32}$/D' : (in_array($kind, ['app', 'page'], true) ? $idPattern : null));
                if ($kind === 'web') {
                    $u = parse_url($target);
                    if (!filter_var($target, FILTER_VALIDATE_URL) || !$u || !in_array(strtolower($u['scheme'] ?? ''), ['http','https'], true)
                        || isset($u['user']) || isset($u['pass'])) throw new InvalidArgumentException('Use uma URL HTTP ou HTTPS sem credenciais.');
                }
                if ($kind === 'key' && !preg_match('/^[a-zA-Z0-9+ _.-]+$/D', $target)) throw new InvalidArgumentException('Atalho inválido.');
                $key = ['id'=>$kid, 'label'=>deckString($k['label'] ?? null, 160), 'kind'=>$kind, 'target'=>$target, 'color'=>$color];
                if (isset($k['icon']) && $k['icon'] !== '') $key['icon'] = deckImageURL($k['icon']);
                $keys[] = $key;
            }
            $pages[] = ['id'=>$gid, 'name'=>deckString($g['name'] ?? null, 160), 'keys'=>$keys];
        }
        foreach ($pages as $g) {
            foreach ($g['keys'] as $k) {
                if ($k['kind'] === 'page' && (!isset($pageIds[$k['target']]) || $k['target'] === $g['id'])) {
                    throw new InvalidArgumentException('Página de destino inválida.');
                }
            }
        }
        $profiles[] = ['id'=>$pid, 'name'=>deckString($p['name'] ?? null, 160), 'pages'=>$pages];
    }
    $result = ['pinned'=>$layout['pinned'], 'profiles'=>$profiles];
    if (array_key_exists('theme', $layout)) {
        if (!in_array($layout['theme'], ['graphite', 'paper', 'ocean', 'studio', 'carbon'], true)) {
            throw new InvalidArgumentException('Tema inválido.');
        }
        $result['theme'] = $layout['theme'];
    }
    if (array_key_exists('touchBar', $layout)) {
        if (!is_bool($layout['touchBar'])) throw new InvalidArgumentException('Opção de barra touch inválida.');
        $result['touchBar'] = $layout['touchBar'];
    }
    return $result;
}
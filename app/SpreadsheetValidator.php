<?php
declare(strict_types=1);

final class SpreadsheetValidator
{
    public const MAX_BYTES = 1048576;
    public static function validate(array $book): array
    {
        if (strlen(json_encode($book, JSON_THROW_ON_ERROR)) > self::MAX_BYTES) throw new LengthException('Planilha excede 1 MiB.');
        if (($book['schemaVersion'] ?? null) !== 1) throw new InvalidArgumentException('Versão de planilha inválida.');
        self::text($book['name'] ?? null, 120);
        if (!is_bool($book['favorite'] ?? null)) throw new InvalidArgumentException('Favorito inválido.');
        $projects = $book['projects'] ?? null;
        if (!is_array($projects) || !array_is_list($projects) || count($projects) > 100) throw new InvalidArgumentException('Vínculos inválidos.');
        foreach ($projects as $id) self::text($id, 128);
        if (count(array_unique($projects)) !== count($projects)) throw new InvalidArgumentException('Vínculo duplicado.');
        $sheets = $book['sheets'] ?? null;
        if (!is_array($sheets) || !array_is_list($sheets) || count($sheets) < 1 || count($sheets) > 10) throw new InvalidArgumentException('Use de 1 a 10 folhas.');
        $ids = []; $names = []; $total = 0;
        foreach ($sheets as $sheet) {
            if (!is_array($sheet)) throw new InvalidArgumentException('Folha inválida.');
            self::text($sheet['id'] ?? null, 64); self::text($sheet['name'] ?? null, 60);
            if (in_array($sheet['id'], $ids, true) || in_array(mb_strtolower($sheet['name']), $names, true)) throw new InvalidArgumentException('Folha duplicada.');
            $ids[] = $sheet['id']; $names[] = mb_strtolower($sheet['name']);
            foreach (['rows' => 500, 'cols' => 50] as $key => $max) {
                if (!is_int($sheet[$key] ?? null) || $sheet[$key] < 1 || $sheet[$key] > $max) throw new InvalidArgumentException('Dimensões inválidas.');
            }
            if (!is_array($sheet['cells'] ?? null)) throw new InvalidArgumentException('Células inválidas.');
            foreach ($sheet['cells'] as $ref => $value) {
                if (!preg_match('/^([A-Z]{1,2})([1-9][0-9]{0,2})$/D', (string)$ref, $m)) throw new InvalidArgumentException('Referência inválida.');
                $col = 0; foreach (str_split($m[1]) as $c) $col = $col * 26 + ord($c) - 64;
                if ($col > $sheet['cols'] || (int)$m[2] > $sheet['rows']) throw new InvalidArgumentException('Célula fora da folha.');
                if (!is_string($value) || mb_strlen($value) > 2000) throw new InvalidArgumentException('Conteúdo de célula inválido.');
                if (++$total > 25000) throw new LengthException('Limite de 25.000 células preenchidas.');
            }
        }
        // Persist only the documented schema. Values are text; never executable expressions.
        return ['schemaVersion' => 1, 'name' => $book['name'], 'favorite' => $book['favorite'], 'projects' => $projects,
            'sheets' => array_map(fn($s) => ['id'=>$s['id'],'name'=>$s['name'],'rows'=>$s['rows'],'cols'=>$s['cols'],'cells'=>(object)$s['cells']], $sheets)];
    }
    private static function text(mixed $value, int $max): void
    {
        if (!is_string($value) || trim($value) === '' || mb_strlen($value) > $max || str_contains($value, "\0")) throw new InvalidArgumentException('Texto inválido.');
    }
}

<?php
declare(strict_types=1);

final class WorkspaceValidator
{
    private const REQUIRED_ARRAYS = [
        'projects','tasks','goals','files','people','decisions','ideas','organizations',
        'documents','calendar','constellations','relationships','events','flows','bills'
    ];

    public static function validate(array $state): void
    {
        if (!isset($state['user']) || !is_array($state['user'])) {
            throw new InvalidArgumentException('Workspace sem usuário válido.');
        }
        if (!isset($state['settings']) || !is_array($state['settings'])) {
            throw new InvalidArgumentException('Workspace sem configurações válidas.');
        }

        $total = 0;
        foreach (self::REQUIRED_ARRAYS as $key) {
            if (!isset($state[$key]) || !is_array($state[$key])) {
                throw new InvalidArgumentException("Coleção inválida: {$key}.");
            }
            $total += count($state[$key]);
        }
        if ($total > 100000) {
            throw new InvalidArgumentException('Workspace excede o limite de registros desta versão.');
        }
        if (count($state['relationships']) > 50000) {
            throw new InvalidArgumentException('Relacionamentos demais para esta versão.');
        }
        if (isset($state['history']['changes']) && is_array($state['history']['changes']) && count($state['history']['changes']) > 50000) {
            throw new InvalidArgumentException('Histórico excede o limite desta versão.');
        }

        self::walk($state, 0);
    }

    private static function walk(mixed $value, int $depth): void
    {
        if ($depth > 20) {
            throw new InvalidArgumentException('Estrutura do workspace profunda demais.');
        }
        if (is_string($value) && strlen($value) > 500000) {
            throw new InvalidArgumentException('Campo de texto excede o limite permitido.');
        }
        if (is_array($value)) {
            foreach ($value as $child) {
                self::walk($child, $depth + 1);
            }
        }
    }
}

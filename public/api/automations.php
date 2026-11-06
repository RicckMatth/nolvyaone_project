<?php
declare(strict_types=1);

/**
 * Automações Beta funciona exclusivamente no navegador desde novembro/2026.
 * Mantemos a URL antiga para recusar explicitamente qualquer gravação ou busca.
 * Não carrega bootstrap e não conecta com o banco.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private, max-age=0');
header('X-Content-Type-Options: nosniff');
http_response_code(410);
echo json_encode([
    'error' => 'AUTOMATIONS_API_DISABLED',
    'message' => 'O gerador de scripts funciona localmente, sem armazenamento. Abra a aba Automações Beta.'
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

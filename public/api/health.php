<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
try {
    Auth::requireUser();
    Response::json(['ok' => true, 'time' => gmdate('c')]);
} catch (Throwable $e) {
    $requestId = Security::logException('health', $e);
    Response::json(['error' => 'Erro interno de saúde. Código: ' . $requestId], 500);
}

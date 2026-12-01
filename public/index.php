<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Auth.php';
require_once dirname(__DIR__) . '/app/Team.php';
$uid = currentUserId();
if ($uid === null) {
    secureHeaders();
    $nonce = (string)$GLOBALS['next_csp_nonce'];
    $allowRegistration = true; // matches the existing public registration route
    require dirname(__DIR__) . '/resources/welcome.php';
    exit;
}
try {
    $saved = getVisibleState($uid);
    $name = currentDisplayName($uid);
} catch (Throwable $e) {
    error_log('[nolvya] Falha ao iniciar workspace: ' . $e->getMessage());
    errorPage('Não foi possível carregar seus dados com segurança. Nenhuma alteração foi feita.');
}
secureHeaders();
$html = file_get_contents(dirname(__DIR__) . '/resources/app-shell.html');
if ($html === false) errorPage('Interface não encontrada.');
$boot = json_encode(['csrf' => csrf(), 'state' => $saved['state'], 'version' => $saved['version'], 'shareVersions' => $saved['shareVersions'], 'name' => $name], JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
$bootstrapScript = '<script nonce="' . htmlspecialchars((string)$GLOBALS['next_csp_nonce'], ENT_QUOTES) . '">window.__NEXT_BOOTSTRAP__=' . $boot . ';</script>';
$html = str_replace('__USER_DISPLAY__', htmlspecialchars($name, ENT_QUOTES, 'UTF-8'), $html);
$html = str_replace('__CSRF_INPUT__', htmlspecialchars(csrf(), ENT_QUOTES, 'UTF-8'), $html);
$html = str_replace('</head>', $bootstrapScript . "\n</head>", $html);
echo $html;



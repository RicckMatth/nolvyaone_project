<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Env.php';
require_once dirname(__DIR__) . '/app/AutomationLibrary.php';
function verifyAutomation(bool $ok, string $msg): void {
    if (!$ok) throw new RuntimeException('Automações Beta: ' . $msg);
}
putenv('AUTOMATIONS_ADMIN_EMAILS=admin@example.com, outro@example.com');
verifyAutomation(AutomationLibrary::isAdmin(['email' => 'ADMIN@EXAMPLE.COM']), 'allowlist válida');
verifyAutomation(!AutomationLibrary::isAdmin(['email' => 'visitor@example.com']), 'usuário normal sem moderação');
verifyAutomation(AutomationLibrary::normalizeMatch('example.com') === '*://example.com/*', 'normalização compatível com extensão');
verifyAutomation(AutomationLibrary::normalizeMatch('https://*.example.com/painel/*') === 'https://*.example.com/painel/*', 'subdomínios');
verifyAutomation(AutomationLibrary::normalizeMatch('http://localhost/*') === 'http://localhost/*', 'teste local autorizado');
foreach (['*://localhost/*', 'file:///tmp/a', 'https://*/*', 'https://example.com/path?x=1', 'https://example..com/*', 'javascript:alert(1)'] as $pattern) {
    try {
        AutomationLibrary::normalizeMatch($pattern);
        throw new RuntimeException('Padrão inseguro aceito: ' . $pattern);
    } catch (InvalidArgumentException $e) { /* esperado */ }
}
echo "AutomationLibrary tests passed\n";

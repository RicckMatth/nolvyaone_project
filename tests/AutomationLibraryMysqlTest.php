<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/bootstrap.php';
function testAutomation(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException('Automation MySQL: ' . $message);
}
$pdo = Database::connection();
testAutomation(AutomationLibrary::schemaReady(), 'schema');
function createAutomationTestUser(PDO $pdo, string $name): int {
    $stmt = $pdo->prepare(
        'INSERT INTO users (public_id,name,email,password_hash,created_at,updated_at)
         VALUES (:p,:n,:e,:h,NOW(),NOW())'
    );
    $stmt->execute([
        ':p' => Security::randomPublicId(), ':n' => $name,
        ':e' => 'autotest-' . bin2hex(random_bytes(7)) . '@example.test',
        ':h' => password_hash(bin2hex(random_bytes(12)), PASSWORD_DEFAULT)
    ]);
    return (int)$pdo->lastInsertId();
}
$author = createAutomationTestUser($pdo, 'Author');
$admin = createAutomationTestUser($pdo, 'Moderator');
$visitor = createAutomationTestUser($pdo, 'Visitor');
$payload = ['title' => 'Teste de automação', 'description' => 'Demonstração segura.',
    'match' => 'https://example.com/*', 'code' => "(() => { console.log('ready'); })();"];
$item = AutomationLibrary::save($author, $payload);
testAutomation($item['status'] === 'draft' && $item['revision'] === 1, 'rascunho');
testAutomation(count(AutomationLibrary::browse($visitor, false)['catalog']) === 0, 'rascunho privado');
try {
    AutomationLibrary::detail($item['id'], $visitor, false);
    throw new RuntimeException('Draft leaked');
} catch (DomainException $e) { /* privado */ }
[$file, $source] = AutomationLibrary::download($item['id'], $author, false);
testAutomation(str_ends_with($file,'.user.js') && str_contains($source,'@match https://example.com/*'), 'export');
AutomationLibrary::submit($author, $item['id'], 1);
$queue = AutomationLibrary::browse($admin, true)['queue'];
testAutomation(count($queue) === 1 && $queue[0]['id'] === $item['id'], 'fila');
try {
    AutomationLibrary::review($author, $item['id'], 1, 'approved', '');
    throw new RuntimeException('self approval');
} catch (DomainException $e) { /* requer segundo moderador */ }
AutomationLibrary::review($admin, $item['id'], 1, 'approved', 'Conferido.');
$catalog = AutomationLibrary::browse($visitor, false)['catalog'];
testAutomation(count($catalog) === 1 && $catalog[0]['id'] === $item['id'], 'catálogo público');
$update = AutomationLibrary::save($author, $payload + ['id'=>$item['id'],'revision'=>1]);
testAutomation($update['status'] === 'draft' && $update['revision'] === 2, 'nova revisão revoga aprovação');
testAutomation(count(AutomationLibrary::browse($visitor, false)['catalog']) === 0, 'revisão removida da biblioteca');
AutomationLibrary::submit($author, $item['id'], 2);
AutomationLibrary::review($admin, $item['id'], 2, 'rejected', 'Código requer mais explicações.');
$rejected = AutomationLibrary::detail($item['id'], $author, false);
testAutomation($rejected['status'] === 'rejected' && str_contains($rejected['reviewNotes'], 'explicações'), 'rejeição com parecer');
$logs = (int)$pdo->query('SELECT COUNT(*) FROM community_automation_reviews')->fetchColumn();
testAutomation($logs === 2, 'histórico de moderação');
echo "AutomationLibrary MySQL integration passed\n";

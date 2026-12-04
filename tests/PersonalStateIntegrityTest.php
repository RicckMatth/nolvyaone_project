<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/State.php';
function expectPersonal(bool $ok, string $message): void { if (!$ok) throw new RuntimeException($message); }
expectPersonal(validatePersonalData(null) === emptyPersonalData(), 'Legacy states must remain readable');
foreach (['corrupt', false, 42] as $bad) {
    try { validatePersonalData($bad); throw new RuntimeException('Invalid data accepted'); }
    catch (InvalidArgumentException $e) { /* expected */ }
}
$raw = emptyPersonalData();
$raw['notes'][] = ['id'=>'note-test','title'=>'Test','content'=>'Body','createdAt'=>1700000000000,'updatedAt'=>1700000001000];
$validated = validatePersonalData($raw);
expectPersonal($validated['notes'][0]['createdAt'] === 1700000000000, 'Creation timestamp changed');
expectPersonal($validated['notes'][0]['updatedAt'] === 1700000001000, 'Update timestamp changed');
echo "Personal state integrity: PASS\n";

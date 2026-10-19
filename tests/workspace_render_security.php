<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/WorkspaceValidator.php';

$method = new ReflectionMethod(WorkspaceValidator::class, 'validateNestedRenderFields');

$valid = [
    'constellations' => [['color' => '#A1b2C3']],
    'study' => ['subjects' => [['color' => '#00ff87']]],
    'notes' => [['title' => '<img src=x onerror=alert(1)>']],
];
$method->invoke(null, $valid, 0);

$invalid = [
    ['color' => 'red'],
    ['color' => '";onload="alert(1)'],
    ['color' => '#12345g'],
    ['color' => ['nested' => 'not a color']],
    ['__proto__' => ['polluted' => true]],
    ['notes' => [['constructor' => ['prototype' => ['polluted' => true]]]]],
];

foreach ($invalid as $index => $payload) {
    try {
        $method->invoke(null, $payload, 0);
        fwrite(STDERR, "FAIL: invalid case {$index} was accepted\n");
        exit(1);
    } catch (WorkspaceValidationException) {
        // Expected.
    }
}
echo "Workspace render-field security checks passed.\n";

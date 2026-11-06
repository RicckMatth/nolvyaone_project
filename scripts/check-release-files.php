<?php
declare(strict_types=1);

// Read-only pre-release gate. Never connects to the database or deploys.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$root = dirname(__DIR__);
$required = [
    'app/Membership.php',
    'app/AutomationLibrary.php',
    'public/api/automations.php',
    'public/assets/automations.js',
    'public/assets/automations.css',
    'public/assets/galaxias-vivas.js',
    'public/assets/galaxias-vivas.css',
    'database/upgrade_2026_11_automations.sql',
    'public/api/membership.php',
    'public/assets/one-universe.js',
    'public/assets/one-universe.css',
    'public/assets/one-crypto.js',
    'app/WorkspaceSnapshotService.php',
    'app/WorkspaceValidator.php',
    'app/RateLimiter.php',
    'app/GoogleOAuth.php',
    'public/api/snapshot.php',
    'public/api/save.php',
    'public/auth/google.php',
    'public/auth/google-callback.php',
    'public/assets/welcome.css',
    'resources/welcome.php',
    'resources/NolvyaOne.server.html',
    'database/schema.sql',
    '.github/workflows/preproduction-checks.yml',
];
$errors = [];
foreach ($required as $path) {
    if (!is_file($root . '/' . $path)) $errors[] = "Required file missing: {$path}";
}
if (is_file($root . '/.env')) {
    $errors[] = 'A real .env exists in this release tree. Keep secrets outside release artifacts.';
}
foreach (['public/.env', 'public/config.php', 'public/backup.sql', 'public/database.sql'] as $path) {
    if (is_file($root . '/' . $path)) $errors[] = "Potential private file in web root: {$path}";
}
$schema = @file_get_contents($root . '/database/schema.sql');
if (!is_string($schema) || strpos($schema, 'workspace_server_snapshots') === false) {
    $errors[] = 'Snapshot database table is not declared.';
}
$frontend = @file_get_contents($root . '/resources/NolvyaOne.server.html');
if (!is_string($frontend) || strpos($frontend, 'captureBeforeReplacement') === false) {
    $errors[] = 'Frontend recovery guard is missing.';
}
foreach ($errors as $error) fwrite(STDERR, "[ERROR] {$error}\n");
if ($errors) exit(1);
fwrite(STDOUT, "Release file gate passed. This does not validate runtime, database migrations, or browser behavior.\n");


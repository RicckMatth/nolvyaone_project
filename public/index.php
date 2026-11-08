<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/bootstrap.php';
try {
    $user = Auth::user();
    if ($user === null) {
        $nonce = Security::nonce();
        Security::sendHeaders($nonce);
        $allowRegistration = Env::bool('ALLOW_REGISTRATION', false);
        require dirname(__DIR__) . '/resources/welcome.php';
        exit;
    }
    $workspace = WorkspaceRepository::currentWorkspace((int)$user['id']);
    $state = WorkspaceRepository::state((int)$workspace['id']);
    $onboarding = WorkspaceRepository::onboarding((int)$workspace['id']);
    $tutorialProgress = WorkspaceRepository::tutorialPreferences((int)$workspace['id'], (int)$user['id']);
    // Read-only release gate: do not expose native spreadsheets until the DBA has
    // installed BOTH tables. Never run DDL or mutate production data during boot.
    $spreadsheetSchemaReady = false;
    try {
        $check = Database::connection()->query(
            "SELECT COUNT(*) FROM information_schema.tables
             WHERE table_schema = DATABASE()
             AND table_name IN ('workspace_spreadsheets', 'workspace_spreadsheet_revisions')"
        );
        $spreadsheetSchemaReady = ((int) $check->fetchColumn()) === 2;
    } catch (PDOException $e) {
        // Fail closed: existing workspace remains available if feature probing fails.
        Security::logException('spreadsheet_schema_probe', $e);
    }

    $nonce = Security::nonce();
    Security::sendHeaders($nonce);

    $bootstrap = [
        'user' => ['publicId' => $user['public_id'], 'name' => $user['name'], 'email' => $user['email']],
        'workspace' => ['publicId' => $workspace['public_id'], 'name' => $workspace['name'], 'role' => $workspace['role']],
        'workspaceState' => $state['state'],
        'workspaceVersion' => $state['version'],
        'features' => ['spreadsheets' => $spreadsheetSchemaReady],
        'membership' => Membership::describe($state['state'] ?? [], Membership::isPremiumAuthorized((int)$user['id'])),
        'appPreview' => ['installable' => false, 'preview' => true],
        'onboarding' => $onboarding,
        'tutorialProgress' => $tutorialProgress,
        'csrf' => Csrf::token(),
        'endpoints' => [
            'save' => '/api/save.php',
            'snapshot' => '/api/snapshot.php',
            'snapshotRestore' => '/api/snapshot-restore.php',
            'onboarding' => '/api/onboarding.php',
            'tutorial' => '/api/tutorial.php',
            'health' => '/api/health.php',
            'logout' => '/logout.php',
        ],
    ];

    $template = file_get_contents(dirname(__DIR__) . '/resources/NolvyaOne.server.html');
    if ($template === false) {
        throw new RuntimeException('Template não encontrado.');
    }
    $template = str_replace('<style>', '<style nonce="' . htmlspecialchars($nonce, ENT_QUOTES) . '">', $template);
    $template = str_replace('<script>', '<script nonce="' . htmlspecialchars($nonce, ENT_QUOTES) . '">', $template);
    $bootstrapScript = '<script nonce="' . htmlspecialchars($nonce, ENT_QUOTES) . '">window.__NOLVYA_BOOTSTRAP__=' . json_encode($bootstrap, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';</script>';
    // Local, CSP-compatible assets. Bootstrap executes before spreadsheet scripts.
    $assets = '<link rel="stylesheet" href="/assets/spreadsheets.css">'
        . '<script src="/assets/spreadsheet-formulas.js"></script>'
        . '<script src="/assets/spreadsheets.js"></script>'
        . '<link rel="stylesheet" href="/assets/mobile-layout.css?v=20261108-mobile-clean"><link rel="stylesheet" href="/assets/mobile-app.css?v=20261108-one-mobile-scale2"><script defer src="/assets/mobile-app.js?v=20261108-one-mobile-logout"></script>'
        . '<link rel="stylesheet" href="/assets/one-universe.css?v=20261108-intelligence-orb">'
        . '<link rel="stylesheet" href="/assets/idle-screensaver.css?v=20261108-a">'
        . '<script defer src="/assets/one-crypto.js?v=20261027"></script>'
        . '<script defer src="/assets/one-universe.js?v=20261106-galaxies"></script>'
        . '<script defer src="/assets/one-universe-v2.js?v=20261027-b"></script>'
        . '<link rel="stylesheet" href="/assets/one-studio.css?v=20261027-b">'
        . '<script defer src="/assets/one-studio.js?v=20261027-b"></script>'
        . '<link rel="stylesheet" href="/assets/automations.css?v=20261106-b">'
        . '<script defer src="/assets/automations.js?v=20261106-galaxies"></script>'
        . '<link rel="stylesheet" href="/assets/galaxias-vivas.css?v=20261106-a">'
        . '<script defer src="/assets/galaxias-vivas.js?v=20261106-a"></script>'
        . '<script defer src="/assets/idle-screensaver.js?v=20261108-a"></script>';
    $template = str_replace('value="" id="serverLogoutCsrf"', 'value="' . htmlspecialchars($bootstrap['csrf'], ENT_QUOTES) . '" id="serverLogoutCsrf"', $template);
    $template = str_replace('</head>', $bootstrapScript . '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#10372e"><link rel="icon" type="image/png" href="/assets/one-app-icon.svg">' . $assets . '</head>', $template);

    echo $template;
} catch (Throwable $e) {
    $requestId = Security::logException('index', $e);
    http_response_code(500);
    header('Cache-Control: no-store, private, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
    header('X-Content-Type-Options: nosniff');
    header('X-Request-ID: ' . $requestId);
    echo "Um erro interno ocorreu. Código: " . htmlspecialchars($requestId, ENT_QUOTES, 'UTF-8');
}


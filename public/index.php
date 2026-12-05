<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Auth.php';
// Keep the existing welcome page and authentication intact. Enable Pulse only
// after the additive migration and an authenticated preview have been verified.
if (currentUserId() !== null && config('NOLVYA_PULSE_ENABLED','0') === '1') {
    try {
        foreach (['pulse_spaces','pulse_preferences','pulse_members','pulse_invites','pulse_files'] as $table) {
            db()->query('SELECT 1 FROM '.$table.' LIMIT 0');
        }
        $pulseReady=true;
    } catch (Throwable $e) {
        error_log('[pulse] migration not ready: '.$e->getMessage());
        $pulseReady=false;
    }
    if ($pulseReady) { require __DIR__.'/pulse.php'; exit; }
}
require __DIR__.'/legacy.php';

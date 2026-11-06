<?php
declare(strict_types=1);

$root = dirname(__DIR__);
require_once $root . '/app/Env.php';
Env::load($root . '/.env');

$debugRequested = Env::bool('APP_DEBUG', false);
$effectiveDebug = Env::isDevelopmentEnvironment() && $debugRequested;
ini_set('display_errors', $effectiveDebug ? '1' : '0');
error_reporting(E_ALL);

require_once $root . '/app/Database.php';
require_once $root . '/app/Response.php';
require_once $root . '/app/Security.php';
require_once $root . '/app/Csrf.php';
require_once $root . '/app/RateLimiter.php';
require_once $root . '/app/WorkspaceValidator.php';
require_once $root . '/app/WorkspaceVersionConflictException.php';
require_once $root . '/app/WorkspaceAccessDeniedException.php';
require_once $root . '/app/WorkspacePolicy.php';
require_once $root . '/app/Membership.php';
require_once $root . '/app/OneStudio.php';
require_once $root . '/app/AutomationLibrary.php';
require_once $root . '/app/DomainProjectionMapper.php';
require_once $root . '/app/DomainProjectionRepository.php';
require_once $root . '/app/WorkspaceRepository.php';
require_once $root . '/app/SpreadsheetRepository.php';
require_once $root . '/app/WorkspaceSnapshotService.php';
require_once $root . '/app/GoogleOAuth.php';
require_once $root . '/app/AuthTestBypass.php';
require_once $root . '/app/Auth.php';

Security::bootstrapSession();


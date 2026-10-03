<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/app/bootstrap.php';
Auth::requireUser();
Response::json(['ok' => true, 'time' => gmdate('c')]);

<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {header('Location: /',true,303);exit;}
try {assertCsrf($_POST['csrf'] ?? null);} catch (Throwable $e) {http_response_code(403);exit('Sessão inválida.');}
$_SESSION = [];
$params = session_get_cookie_params();
setcookie(session_name(),'',time()-3600,$params['path'],'',$params['secure'],$params['httponly']);
session_destroy();
header('Location: /login.php',true,303);
exit;



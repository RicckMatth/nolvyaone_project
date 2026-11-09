<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Auth.php';
if (currentUserId()!==null) {header('Location: /',true,303);exit;}
$feedback='';$values=['display_name'=>'','email'=>''];
if (requestIsPost()) {
    $values=['display_name'=>trim((string)($_POST['display_name']??'')),'email'=>trim((string)($_POST['email']??''))];
    try {
        assertCsrf($_POST['csrf']??null);
        registerUser($values['display_name'],$values['email'],(string)($_POST['password']??''));
        header('Location: /',true,303);exit;
    } catch (InvalidArgumentException|DomainException $e) { $feedback=$e->getMessage(); }
    catch (Throwable $e) {error_log('[nolvya] register: '.$e->getMessage());$feedback='Cadastro indisponível no momento. Tente novamente.';}
}
secureHeaders();$title='Crie seu universo';$mode='register';require dirname(__DIR__).'/resources/auth-layout.php';



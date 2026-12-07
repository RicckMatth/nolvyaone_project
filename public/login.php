<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Auth.php';
$deckReturn = isset($_SESSION['next_deck_pair']['expiry']);
$loginDestination = $deckReturn ? '/deck-pair.php' : '/';
if (currentUserId()!==null) {header('Location: '.$loginDestination,true,303);exit;}
$feedback=''; $values=['email'=>''];
if (requestIsPost()) {
    $values['email']=trim((string)($_POST['email']??''));
    try {
        assertCsrf($_POST['csrf']??null);
        loginUser($values['email'],(string)($_POST['password']??''));
        header('Location: '.$loginDestination,true,303); exit;
    } catch (InvalidArgumentException|DomainException $e) { $feedback=$e->getMessage(); }
    catch (Throwable $e) { error_log('[nolvya] login: '.$e->getMessage()); $feedback='Não foi possível entrar agora. Tente novamente.'; }
}
secureHeaders();$title='Bem-vindo de volta';$mode='login';require dirname(__DIR__).'/resources/auth-layout.php';



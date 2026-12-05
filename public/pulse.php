<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Auth.php';
require_once dirname(__DIR__).'/app/Pulse.php';
$uid=requireUser();
try{$registry=pulseRegistry(db(),$uid);$boot=json_encode(['registry'=>$registry,'csrf'=>csrf(),'name'=>currentDisplayName($uid)],JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);$html=file_get_contents(dirname(__DIR__).'/resources/pulse-shell.html');if($html===false)throw new RuntimeException('Shell ausente');}catch(Throwable $e){error_log('[pulse] '.$e->getMessage());errorPage('Não foi possível iniciar a nova interface. Confirme a instalação da migração Pulse. Seus dados anteriores não foram alterados.');}
secureHeaders();
$nonce=htmlspecialchars((string)$GLOBALS['next_csp_nonce'],ENT_QUOTES,'UTF-8');
echo str_replace('<!--PULSE_BOOT-->', '<script nonce="'.$nonce.'">window.__PULSE__='.$boot.';</script>', $html);

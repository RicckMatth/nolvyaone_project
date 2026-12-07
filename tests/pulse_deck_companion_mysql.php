<?php
declare(strict_types=1);
define('NOLVYA_EXPLICIT_SESSION', true);
require __DIR__.'/../app/Bootstrap.php';
require __DIR__.'/../app/DeckCompanion.php';
function check(bool $ok, string $why): void { if (!$ok) throw new RuntimeException($why); }
function err(PDO $pdo, int $code, callable $op): void {
    try { $op(); throw new RuntimeException("Erro $code esperado"); }
    catch (DeckCompanionError $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        check($code === $e->getCode(), "Erro inesperado: ".$e->getMessage());
    }
}
$pdo = db();
$suffix = bin2hex(random_bytes(6));
$uids=[];
$add = $pdo->prepare('INSERT INTO users(email,display_name,password_hash) VALUES(?,?,?)');
foreach (['a','b'] as $who) { $add->execute([$who.$suffix.'@example.com',$who,'not-a-login']); $uids[] = (int)$pdo->lastInsertId(); }
[$alice,$bob]=$uids;
$now=time();
try {
    foreach ([['app','cmd'],['app','discord --other'],['key','Win+R'],['web','http://example.com'],['web','https://127.0.0.1'],['web','https://user@site.com'],['web','https://site.com\\x']] as [$kind,$target]) {
        err($pdo,422,fn()=>deckCompanionAction($kind,$target));
    }
    check(deckCompanionAction('web','https://example.com')===['web','https://example.com'],'URL HTTPS deveria funcionar');
    $issued=deckCompanionBrowser($pdo,$alice,'code',[],$now)['code'];
    $_SERVER['HTTP_X_NOLVYA_DEVICE']=bin2hex(random_bytes(32));
    $manualToken=$_SERVER['HTTP_X_NOLVYA_DEVICE'];
    $body=['code'=>$issued,'name'=>'PC manual'];
    $device=deckCompanionDevice($pdo,'redeem',$body,$now)['device'];
    check(deckCompanionDevice($pdo,'redeem',$body,$now)['device']===$device,'retry seguro');
    $_SERVER['HTTP_X_NOLVYA_DEVICE']=bin2hex(random_bytes(32));
    err($pdo,410,fn()=>deckCompanionDevice($pdo,'redeem',$body,$now));
    err($pdo,401,fn()=>deckCompanionDevice($pdo,'poll',[],$now));
    $_SERVER['HTTP_X_NOLVYA_DEVICE']=$manualToken;
    $shortcut = bin2hex(random_bytes(16));
    $entry = ['id'=>$shortcut,'name'=>'Meu Discord','kind'=>'program','icon'=>'https://example.org/icon.png','path'=>'C:/Private/discord.exe'];
    $catalog = ['entries'=>[$entry]];
    $_SERVER['HTTP_X_NOLVYA_DEVICE']=bin2hex(random_bytes(32));
    err($pdo,401,fn()=>deckCompanionDevice($pdo,'catalog_sync',$catalog,$now));
    $_SERVER['HTTP_X_NOLVYA_DEVICE']=$manualToken;
    err($pdo,422,fn()=>deckCompanionDevice($pdo,'catalog_sync',['entries'=>[array_replace($entry,['icon'=>'javascript:alert(1)'])]],$now));
    deckCompanionDevice($pdo,'catalog_sync',$catalog,$now);
    $visible=deckCompanionBrowser($pdo,$alice,'catalog',[],$now)['catalog'];
    check(count($visible)===1 && $visible[0]['entries'][0]['icon']===$entry['icon'] && !isset($visible[0]['entries'][0]['path']),'catálogo publica só metadados');
    check(deckCompanionBrowser($pdo,$bob,'catalog',[],$now)['catalog']===[],'catálogo isolado por conta');
    $custom=['device'=>$device,'kind'=>'native','target'=>$device.':'.$shortcut];
    err($pdo,409,fn()=>deckCompanionBrowser($pdo,$bob,'run',$custom,$now));
    err($pdo,422,fn()=>deckCompanionBrowser($pdo,$alice,'run',array_replace($custom,['target'=>str_repeat('a',32).':'.$shortcut]),$now));
    $customId=deckCompanionBrowser($pdo,$alice,'run',$custom,$now)['id'];
    $claimed=deckCompanionDevice($pdo,'poll',[],$now+1)['command'];
    check($claimed['id']===$customId && $claimed['target']===$shortcut && $claimed['kind']==='native','somente id local enviado ao PC certo');
    deckCompanionDevice($pdo,'ack',['id'=>$customId,'result'=>'done'],$now+1);
    deckCompanionDevice($pdo,'catalog_sync',['entries'=>[]],$now+1);
    err($pdo,404,fn()=>deckCompanionBrowser($pdo,$alice,'run',$custom,$now+1));
    $appId = bin2hex(random_bytes(16));
    $inventory = ['entries'=>[['id'=>$appId,'name'=>'OBS Studio','kind'=>'program','path'=>'C:/Windows/test.exe','args'=>'foo']]];
    err($pdo,422,fn()=>deckCompanionDevice($pdo,'inventory_sync',['entries'=>array_fill(0,401,$inventory['entries'][0])],$now+1));
    err($pdo,422,fn()=>deckCompanionDevice($pdo,'inventory_sync',['entries'=>[array_replace($inventory['entries'][0],['name'=>'C:/Windows/test.exe'])]],$now+1));
    deckCompanionDevice($pdo,'inventory_sync',$inventory,$now+1);
    $read=deckCompanionBrowser($pdo,$alice,'catalog',[],$now+1)['catalog'];
    check($read[0]['apps']===[['id'=>$appId,'name'=>'OBS Studio','kind'=>'program']], 'inventário só publica os metadados escolhidos');
    check(deckCompanionBrowser($pdo,$bob,'catalog',[],$now+1)['catalog']===[], 'inventário isolado por conta');
    $win=['device'=>$device,'kind'=>'winapp','target'=>$device.':'.$appId];
    err($pdo,409,fn()=>deckCompanionBrowser($pdo,$bob,'run',$win,$now+1));
    err($pdo,404,fn()=>deckCompanionBrowser($pdo,$alice,'run',array_replace($win,['target'=>$device.':'.str_repeat('9',32)]),$now+1));
    $winId=deckCompanionBrowser($pdo,$alice,'run',$win,$now+1)['id'];
    $appCommand=deckCompanionDevice($pdo,'poll',[],$now+2)['command'];
    check($appCommand['id']===$winId && $appCommand['kind']==='winapp' && $appCommand['target']===$appId, 'comando usa só o ID do app deste dispositivo');
    deckCompanionDevice($pdo,'ack',['id'=>$winId,'result'=>'done'],$now+2);
    deckCompanionBrowser($pdo,$alice,'run',$win,$now+2);
    deckCompanionDevice($pdo,'inventory_sync',['entries'=>[]],$now+2);
    check(deckCompanionDevice($pdo,'poll',[],$now+2)['command']===null, 'desativar sincronização limpa comandos de app pendentes');
    $cleared=deckCompanionBrowser($pdo,$alice,'catalog',[],$now+2)['catalog'];
    check($cleared[0]['apps']===[], 'desativar sincronização retira os programas');
    err($pdo,404,fn()=>deckCompanionBrowser($pdo,$alice,'run',$win,$now+2));
    $run=['device'=>$device,'kind'=>'app','target'=>'discord'];
    err($pdo,409,fn()=>deckCompanionBrowser($pdo,$bob,'run',$run,$now));
    $id=deckCompanionBrowser($pdo,$alice,'run',$run,$now)['id'];
    check(deckCompanionDevice($pdo,'poll',[],$now+1)['command']['id']===$id,'entrega inicial');
    check(deckCompanionDevice($pdo,'poll',[],$now+2)['command']===null,'não reentrega');
    deckCompanionDevice($pdo,'ack',['id'=>$id,'result'=>'done'],$now+2);
    err($pdo,404,fn()=>deckCompanionBrowser($pdo,$bob,'result',['device'=>$device,'id'=>$id],$now+2));
    check(deckCompanionBrowser($pdo,$alice,'result',['device'=>$device,'id'=>$id],$now+2)['status']==='done','resultado associado ao PC');
    $old=deckCompanionBrowser($pdo,$alice,'run',$run,$now+3)['id'];
    check(deckCompanionDevice($pdo,'poll',[],$now+16)['command']===null,'não executa comando vencido');
    check(deckCompanionBrowser($pdo,$alice,'result',['device'=>$device,'id'=>$old],$now+16)['status']==='unknown','resultado não garantido');
    $after=deckCompanionBrowser($pdo,$alice,'run',$run,$now+16)['id'];
    check(deckCompanionDevice($pdo,'poll',[],$now+17)['command']['id']===$after,'reconecta sem pareamento');
    deckCompanionBrowser($pdo,$bob,'revoke',['device'=>$device],$now+18);
    check(count(deckCompanionBrowser($pdo,$alice,'devices',[],$now+18)['devices'])===1,'outra conta não revoga');
    deckCompanionBrowser($pdo,$alice,'revoke',['device'=>$device],$now+18);
    err($pdo,401,fn()=>deckCompanionDevice($pdo,'poll',[],$now+19));
    $_SERVER['HTTP_X_NOLVYA_DEVICE']=bin2hex(random_bytes(32));
    $qr=['fingerprint'=>hash('sha256',$_SERVER['HTTP_X_NOLVYA_DEVICE']),'name'=>'PC QR','expiry'=>$now+300];
    err($pdo,404,fn()=>deckCompanionDevice($pdo,'probe',[],$now));
    err($pdo,422,fn()=>deckCompanionBrowser($pdo,$alice,'approve',array_replace($qr,['expiry'=>$now-1]),$now));
    $qrId=deckCompanionBrowser($pdo,$alice,'approve',$qr,$now)['id'];
    err($pdo,409,fn()=>deckCompanionBrowser($pdo,$bob,'approve',$qr,$now));
    $row=deckCompanionBrowser($pdo,$alice,'devices',[],$now)['devices'][0];
    check(!$row['online'],'QR não marca o agente como online');
    check(deckCompanionDevice($pdo,'probe',[],$now)['device']===$qrId,'prova da credencial do QR');
    deckCompanionDevice($pdo,'poll',[],$now+1);
    check(deckCompanionBrowser($pdo,$alice,'devices',[],$now+1)['devices'][0]['online'],'heartbeat autenticado');
    deckCompanionBrowser($pdo,$alice,'revoke',['device'=>$qrId],$now+2);
    err($pdo,409,fn()=>deckCompanionBrowser($pdo,$alice,'approve',$qr,$now+3));
    echo "Integração Companion OK: código, QR, isolamento, confirmação, validade, reconexão e revogação.\n";
} finally {
    if ($pdo->inTransaction()) $pdo->rollBack();
    $pdo->prepare('DELETE FROM users WHERE id IN (?,?)')->execute($uids);
}

<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Pulse.php';
if (config('DB_DATABASE')!=='nolvya_test' || config('DB_HOST')!=='127.0.0.1') throw new RuntimeException('Use apenas o banco descartável de CI.');
$pdo=db();
foreach(explode(';',file_get_contents(dirname(__DIR__).'/database/migrations/20261205_pulse.sql')) as $sql) if(trim($sql)!=='') $pdo->exec($sql);
function pulseAssert(bool $ok,string $label):void {if(!$ok)throw new RuntimeException($label);echo "OK: $label\n";}
function pulseDenied(callable $f,string $label):void{try{$f();}catch(DomainException $e){echo "OK: $label\n";return;}throw new RuntimeException($label);}
$ids=[];$suffix=bin2hex(random_bytes(8));$emails=[];
try{
 for($i=0;$i<3;$i++){$email="pulse-".$suffix."-".$i."@example.test";$q=$pdo->prepare('INSERT INTO users(email,display_name,password_hash) VALUES(?,?,?)');$q->execute([$email,'Pulse Test',password_hash('disposable-password',PASSWORD_DEFAULT)]);$ids[]=(int)$pdo->lastInsertId();$emails[]=$email;}
 [$owner,$reader,$outside]=$ids;
 $r=pulseRegistry($pdo,$owner);$personal=$r['active'];$other=pulseRegistry($pdo,$reader);$outsideState=pulseRegistry($pdo,$outside);
 pulseAssert(count($r['spaces'])===1 && $r['spaces'][0]['access']==='owner','personal inicial');
 $shared=bin2hex(random_bytes(16));$data=pulseBlank();$data['settings']['name']='Equipe Pulse';$data['tasks'][]=['id'=>'t1','title'=>'Teste','status'=>'Pendente'];
 $save=pulseSave($pdo,$owner,['active'=>$shared,'changes'=>[['id'=>$shared,'type'=>'shared','revision'=>0,'data'=>$data]]]);pulseAssert($save['revisions'][$shared]===1,'criar espaço');
 pulseDenied(fn()=>pulseSpace($pdo,$outside,$shared),'isolamento');
 $invite=pulseMembership($pdo,$owner,['action'=>'invite','spaceId'=>$shared,'email'=>$emails[1],'role'=>'Leitor']);
 pulseDenied(fn()=>pulseMembership($pdo,$outside,['action'=>'accept','token'=>$invite['token']]),'convite não aceita e-mail errado');
 pulseMembership($pdo,$reader,['action'=>'accept','token'=>$invite['token']]);pulseAssert(pulseSpace($pdo,$reader,$shared)['access']==='Leitor','convite real de leitor');
 pulseDenied(fn()=>pulseMembership($pdo,$reader,['action'=>'accept','token'=>$invite['token']]),'convite de uso único');
 $change=['id'=>$shared,'type'=>'shared','revision'=>1,'data'=>$data];
 pulseDenied(fn()=>pulseSave($pdo,$reader,['active'=>$shared,'changes'=>[$change]]),'leitor não grava');
 pulseMembership($pdo,$owner,['action'=>'role','spaceId'=>$shared,'memberId'=>(string)$reader,'role'=>'Editor']);
 $data['tasks'][0]['title']='Editado';$change['data']=$data;$saved=pulseSave($pdo,$reader,['active'=>$shared,'changes'=>[$change]]);pulseAssert($saved['revisions'][$shared]===2,'editor autorizado');
 try{pulseSave($pdo,$owner,['active'=>$shared,'changes'=>[$change]]);throw new LogicException('Versão obsoleta aceita');}catch(RuntimeException $e){pulseAssert($e->getCode()===409,'conflito de versão');}
 pulseMembership($pdo,$owner,['action'=>'remove','spaceId'=>$shared,'memberId'=>(string)$reader]);pulseDenied(fn()=>pulseSpace($pdo,$reader,$shared),'revogação efetiva');
 pulseAssert(pulseRegistry($pdo,$reader)['active']===$other['active'],'fallback para espaço pessoal');
}finally{foreach(array_reverse($ids) as $id){$q=$pdo->prepare('DELETE FROM users WHERE id=?');$q->execute([$id]);}}

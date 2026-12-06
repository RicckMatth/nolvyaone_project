<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/DocsFiles.php';
if(config('DB_DATABASE')!=='nolvya_test'||config('DB_HOST')!=='127.0.0.1')throw new RuntimeException('Banco de teste obrigatório.');
$pdo=db();$users=[];$suffix=bin2hex(random_bytes(8));
function docsAssert(bool $v,string $m):void{if(!$v)throw new RuntimeException($m);echo "OK: $m\n";}
try{
 for($i=0;$i<2;$i++){$q=$pdo->prepare('INSERT INTO users(email,display_name,password_hash) VALUES(?,?,?)');$q->execute(["docs-$suffix-$i@example.test",'Docs test',password_hash('test-only',PASSWORD_DEFAULT)]);$users[]=(int)$pdo->lastInsertId();}
 [$u,$other]=$users;
 $id=bin2hex(random_bytes(16));$id2=bin2hex(random_bytes(16));
 $one=saveNolvyaDoc($pdo,$u,$id,'','Relatório.docx','version-one');
 $two=saveNolvyaDoc($pdo,$u,$id,$one['revision'],'Relatório.docx','version-two');
 docsAssert(getToolFile($pdo,$u,$id)['payload']==='version-two','save updates same ID');
 saveNolvyaDoc($pdo,$u,$id2,'','Relatório.docx','another document');
 docsAssert(count(listToolFiles($pdo,$u,'wordcraft'))===2,'same filename does not overwrite another file');
 try{saveNolvyaDoc($pdo,$u,$id,$one['revision'],'Relatório.docx','stale');throw new LogicException('Stale revision accepted');}catch(RuntimeException $e){docsAssert($e->getCode()===409,'stale writes rejected');}
 try{saveNolvyaDoc($pdo,$other,$id,$two['revision'],'Relatório.docx','intrusion');throw new LogicException('Unauthorized write');}catch(DomainException $e){echo "OK: owner isolation\n";}
 docsAssert(getToolFile($pdo,$other,$id)===null,'owner-only read');
 $retry=saveNolvyaDoc($pdo,$u,$id,$one['revision'],'Relatório.docx','version-two');
 docsAssert($retry['revision']===$two['revision'],'idempotent same-payload retry');
 $pdo->prepare('INSERT INTO tool_storage_cycles(user_id,cycle_started_at) VALUES(?,DATE_SUB(NOW(),INTERVAL 9 DAY))')->execute([$u]);
 syncToolStorageCycle($pdo,$u);
 docsAssert(getToolFile($pdo,$u,$id)!==null,'permanent storage survives weekly cleanup');
}finally{foreach($users as $u)$pdo->prepare('DELETE FROM users WHERE id=?')->execute([$u]);}

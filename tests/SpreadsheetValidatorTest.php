<?php
declare(strict_types=1);
require_once __DIR__.'/../app/SpreadsheetValidator.php';
$valid=['schemaVersion'=>1,'name'=>'Orçamento','favorite'=>false,'projects'=>['project_1'],'sheets'=>[['id'=>'s1','name'=>'Folha 1','rows'=>100,'cols'=>12,'cells'=>['A1'=>'12','B1'=>'=SUM(A1:A2)']]]];
SpreadsheetValidator::validate($valid);
$empty=$valid;$empty['sheets'][0]['cells']=[];
if (!str_contains(json_encode(SpreadsheetValidator::validate($empty)), '"cells":{}')) throw new RuntimeException('Empty cells must serialize as an object.');
$invalid=[];
$v=$valid;$v['projects']=['p','p'];$invalid[]=$v;
$v=$valid;$v['sheets'][0]['rows']=501;$invalid[]=$v;
$v=$valid;$v['sheets'][0]['cells']=['A101'=>'x'];$invalid[]=$v;
$v=$valid;$v['sheets'][0]['cells']=['M1'=>'x'];$invalid[]=$v;
$v=$valid;$v['sheets'][0]['cells']=['A1'=>['html'=>'x']];$invalid[]=$v;
$v=$valid;$v['sheets'][]=$v['sheets'][0];$invalid[]=$v;
$v=$valid;$v['sheets']=[];$invalid[]=$v;
$v=$valid;$v['name']='';$invalid[]=$v;
foreach($invalid as $i=>$book){try{SpreadsheetValidator::validate($book);}catch(InvalidArgumentException|LengthException){continue;}throw new RuntimeException('Invalid case accepted: '.$i);}
echo "Spreadsheet validator: valid, empty-object, bounds, types, duplicate IDs: PASS\n";

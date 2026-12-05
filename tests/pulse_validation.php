<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Pulse.php';
function ok(bool $condition,string $label):void{if(!$condition)throw new RuntimeException($label);echo "OK: $label\n";}
function rejects(callable $fn,string $label):void{try{$fn();}catch(InvalidArgumentException|DomainException $e){echo "OK: $label\n";return;}throw new RuntimeException('Não rejeitou: '.$label);}
$d=pulseBlank();ok(pulseData($d)===$d,'estado inicial vazio válido');
$d['tasks'][]=['id'=>'t1','title'=>'Teste','status'=>'Pendente','duration'=>30];$d['transactions'][]=['id'=>'v1','title'=>'Compra','amount'=>1999,'type'=>'Despesa','date'=>'2026-12-05'];$d['activity'][]=['id'=>'a1','message'=>'Registro criado','time'=>1760000000000];ok(pulseData($d)===$d,'tarefas, atividade e centavos preservados');
$bad=$d;$bad['transactions'][0]['amount']=19.99;rejects(fn()=>pulseData($bad),'rejeita moeda fracionária em centavos');
$bad=$d;$bad['tasks'][]=$bad['tasks'][0];rejects(fn()=>pulseData($bad),'rejeita IDs duplicados');
$bad=$d;$bad['notes'][]=['id'=>'x','title'=>['inválido']];rejects(fn()=>pulseData($bad),'rejeita tipos inválidos');
rejects(fn()=>pulseWrite(['access'=>'Leitor']),'bloqueia escrita de leitor');
rejects(fn()=>pulseManage(['access'=>'Editor','kind'=>'shared']),'bloqueia gestão de membros por editor');
rejects(fn()=>pulseManage(['access'=>'owner','kind'=>'personal']),'bloqueia convites em espaço pessoal');
rejects(fn()=>pulseRole('owner'),'bloqueia papel inventado');
pulseWrite(['access'=>'Editor']);pulseManage(['access'=>'Administrador','kind'=>'shared']);echo "OK: permissões válidas\n";

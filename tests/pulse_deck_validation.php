<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/PulseDeck.php';
$input = ['pinned'=>true,'profiles'=>[['id'=>'work','name'=>'Foco','pages'=>[
    ['id'=>'main','name'=>'Principal','keys'=>[
        ['id'=>'site','label'=>'Meu site','kind'=>'web','target'=>'https://example.org','color'=>'lime'],
        ['id'=>'next','label'=>'Próxima','kind'=>'page','target'=>'secondary','color'=>'cyan'],
    ]],
    ['id'=>'secondary','name'=>'Segunda','keys'=>[]],
]]]];
if (deckLayout($input) !== $input) throw new RuntimeException('Layout válido mudou.');
foreach (['graphite', 'paper', 'ocean', 'studio'] as $theme) {
    if (deckLayout($input + ['theme'=>$theme])['theme'] !== $theme) throw new RuntimeException('Tema perdido.');
}
foreach ([true, false] as $enabled) {
    if (deckLayout($input + ['touchBar'=>$enabled])['touchBar'] !== $enabled) throw new RuntimeException('Barra touch perdida.');
}
$invalid = [
    function ($x) {$x['touchBar']='false';return $x;},
    function ($x) {$x['theme']='invalid';return $x;},
    function ($x) {$x['profiles'][0]['pages'][0]['keys'][0]['target']='javascript:alert(1)';return $x;},
    function ($x) {$x['profiles'][0]['pages'][0]['keys'][0]['target']='https://user:secret@example.org/';return $x;},
    function ($x) {$x['profiles'][0]['pages'][0]['keys'][1]['target']='missing';return $x;},
    function ($x) {$x['profiles'][0]['pages'][0]['keys'][1]['target']='main';return $x;},
    function ($x) {$x['profiles'][0]['pages'][0]['keys'][1]['id']='site';return $x;},
    function ($x) {$x['pinned']=1;return $x;},
    function ($x) {$x['profiles'][0]['pages'][0]['keys'][0]['kind']='terminal';return $x;},
];
foreach ($invalid as $i=>$mutate) {
    try {deckLayout($mutate($input));} catch (InvalidArgumentException) {continue;}
    throw new RuntimeException('Caso inválido aceito: '.$i);
}
echo "Deck: layout e contratos de entrada OK.\n";

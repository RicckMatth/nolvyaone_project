<?php
declare(strict_types=1);
/** @var bool $allowRegistration */
$entryUrl = $allowRegistration ? '/register.php' : '/login.php';
$entryLabel = $allowRegistration ? 'Criar minha conta' : 'Entrar no meu universo';
?>
<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#070a0b">
<meta name="description" content="Organize projetos, tarefas, metas e ideias no Nolvya One. Experimente o universo antes de criar sua conta.">
<title>Nolvya One — Tudo que importa. Finalmente conectado.</title>
<link rel="icon" type="image/svg+xml" href="/assets/pulse-icon.svg?v=3">
<link rel="apple-touch-icon" href="/assets/pulse-icon-192.png?v=3">
<link rel="manifest" href="/manifest.webmanifest?v=4">
<link rel="stylesheet" href="/assets/universe-experience.css?v=1">
<script src="/assets/pwa-install.js?v=4" defer></script>
<script src="/assets/universe-experience.js?v=1" defer></script>
</head><body>
<a class="skip" href="#principal">Ir ao conteúdo</a>

<canvas id="c" role="img" aria-label="Universo de partículas que representa seus projetos, tarefas, ideias e metas"></canvas>
<header><b><img src="/assets/pulse-icon.svg?v=3" width="32" height="32" alt=""> NOLVYA ONE</b><nav><a class="hide" href="#experiencia">Como funciona</a><a class="hide" href="#sobre">Sobre</a><a class="hide" href="#recursos">Recursos</a><a class="hide" href="#planos">Planos</a><a href="/login.php">Entrar</a><a class="btn p" href="<?= $entryUrl ?>"><?= $allowRegistration ? 'Criar conta' : 'Entrar' ?></a></nav></header>
<main id="principal">
<section data-s="0" id="inicio">
<h1>Tudo que importa.<br><i>Finalmente conectado.</i></h1>
<p>Escreva uma ideia e veja o universo tomar a forma dela. Depois ela vira um planeta seu.</p>
<div class="hero-actions"><a class="btn p" href="<?= $entryUrl ?>"><?= $allowRegistration ? 'Começar gratuitamente' : 'Entrar no meu universo' ?></a><a class="hero-explore" href="#workspace">Explorar a demonstração ↓</a></div>
<form class="launch" id="f"><input id="i" maxlength="28" placeholder="O que está na sua cabeça agora?" aria-label="Sua ideia"><select id="kind" aria-label="Tipo de ideia"><option>Ideia</option><option>Projeto</option><option>Tarefa</option><option>Meta</option></select><button class="p">Lançar</button></form>
<div class="row"><button type="button" id="focus-start">Respirar e focar</button><button id="hold">Segure para criar um buraco negro</button><button id="shot">Baixar imagem</button><button id="clear">Limpar meus planetas</button></div>
<div class="suggestions" aria-label="Sugestões"><button type="button" data-suggestion="Meu primeiro projeto">Meu primeiro projeto</button><button type="button" data-suggestion="Estudar esta semana">Estudar esta semana</button><button type="button" data-suggestion="Organizar minhas metas">Organizar minhas metas</button></div>
<div id="planet-list" class="planet-list" aria-label="Nós do seu universo"></div><a id="save-universe" class="btn p" hidden href="<?= $entryUrl ?>"><?= htmlspecialchars($entryLabel, ENT_QUOTES, 'UTF-8') ?></a><small id="st" aria-live="polite">Suas ideias ficam só neste navegador.</small>
</section>
<section data-s="1" id="mente" class="right"><h2>Do caos<br>à clareza.</h2><p>Lembretes, listas e planos soltos encontram seu lugar no workspace.</p><div class="chaos-notes" aria-hidden="true"><span>Ideias soltas</span><span>Lista de tarefas</span><span>Próxima meta</span></div></section>
<section data-s="1" id="workspace" class="center"><h2>Seu universo por dentro.</h2><p>Exemplo ilustrativo. Os nós criados acima aparecem nesta demonstração.</p><div class="panel" style="text-align:left"><div class="side" id="tabs"><button aria-pressed="true">Visão geral</button><button aria-pressed="false">Projetos</button><button aria-pressed="false">Conhecimento</button><button aria-pressed="false">Linha do tempo</button></div><div id="view" aria-live="polite"></div></div></section>
<section data-s="2" id="recursos"><h2>Aqui, cada coisa<br>encontra seu lugar.</h2>
<div class="grid pillar-grid">
<div class="card" style="--c:var(--li)"><b>Organizar</b>Projetos e tarefas transformados em ações.</div>
<div class="card" style="--c:var(--ci)"><b>Evoluir</b>Metas com direção e progresso.</div>
<div class="card" style="--c:var(--ro)"><b>Conectar</b>Ideias, pessoas e decisões relacionadas.</div>
<div class="card" style="--c:var(--am)"><b>Visualizar</b>Sua jornada em uma linha do tempo.</div>
</div></section>
<section data-s="4" id="experiencia"><h2>Do pensamento<br>ao feito.</h2><ol><li><b>Lance uma ideia</b>Escreva o que está na cabeça. Ela vira um planeta.</li><li><b>Dê luas a ela</b>Toque no planeta e divida o plano em tarefas.</li><li><b>Feche o anel</b>Cada tarefa concluída completa a órbita.</li></ol></section>
<section data-s="3" id="tempo" class="right"><h2>Imagine daqui<br>a um ano.</h2><p>Arraste e veja uma galáxia de exemplo crescer. É uma simulação, não uma promessa.</p><input type="range" id="t" min="8" max="100" value="20" aria-label="Tempo simulado"><small id="tl">Hoje · simulação</small></section>
<section data-s="4" id="planos"><h2>Três órbitas.<br>Seu caminho no Nolvya.</h2>
<svg class="plan-orbits" viewBox="0 0 380 130" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><ellipse cx="190" cy="65" rx="62" ry="19"/><ellipse cx="190" cy="65" rx="115" ry="36"/><ellipse cx="190" cy="65" rx="178" ry="55" stroke-dasharray="4 5"/></g><circle cx="190" cy="65" r="8" fill="currentColor"/><circle cx="130" cy="60" r="5" fill="#5ce1e6"/><circle cx="281" cy="43" r="6" fill="#c084fc"/><circle cx="355" cy="83" r="5" fill="#fbbf24"/></svg>
<div class="grid">
<div class="card" style="--c:var(--li)"><b>Explorer · Grátis</b>Explore projetos, tarefas e metas no exemplo.</div>
<div class="card" style="--c:var(--ci)"><b>Orbit · Grátis por conquistas</b>Conheça o nível de conquistas na demonstração.</div>
<div class="card" style="--c:var(--ro)"><b>One Premium · R$ 25/mês</b>Acesso antecipado. Compra indisponível no momento.</div>
</div></section>
<div class="plan-demo"><b>Experimente as conquistas</b><p>Simulação ilustrativa. Conclua as etapas para mover a sonda até Orbit.</p><div id="plan-steps"></div><div id="probe" role="status" aria-live="polite">Explorer · 0 de 3 etapas</div></div>
<section data-s="2" id="sobre" class="center"><h2>Antes de entrar.</h2><div><details><summary>É gratuito?</summary><p>O nível Explorer é grátis. O Orbit também, desbloqueado por conquistas.</p></details><details><summary>Posso assinar o Premium?</summary><p>Ainda não. A compra está indisponível no momento.</p></details><details><summary>O que acontece com o que eu escrevo aqui?</summary><p>Fica apenas neste navegador. Esta demonstração não envia nada para a sua conta.</p></details></div></section>
<section data-s="5" id="portal" class="center"><h2>Atravesse o portal.</h2><p>Seu universo merece um lugar só dele.</p><a class="btn p" href="<?= $entryUrl ?>"><?= htmlspecialchars($entryLabel, ENT_QUOTES, 'UTF-8') ?></a><a href="/app-preview.html"><small>Ver prévia do aplicativo</small></a></section>
</main>
<footer><div><b><img src="/assets/pulse-icon.svg?v=3" width="32" height="32" alt=""> NOLVYA ONE</b><p>Feito para conectar o que importa.</p></div><div class="row"><a href="/login.php">Entrar</a><a href="/register.php">Criar conta</a><a href="/app-preview.html">Prévia do app</a></div><small>© 2026 Nolvya One</small></footer>
<div id="rail"></div>
<dialog id="d" aria-labelledby="dn"><h3 id="dn"></h3><small id="dp"></small><div id="moons"></div><form id="link-form" class="row"><select id="link-to" aria-label="Conectar a outro nó"></select><button>Conectar</button></form><form id="mf" class="row"><input id="mi" maxlength="40" placeholder="Nova tarefa" aria-label="Nova tarefa"><button class="p">Adicionar lua</button></form><div class="row"><button id="close">Fechar</button><button id="del">Excluir planeta</button></div></dialog>
<dialog id="focus-dialog" aria-labelledby="focus-title"><h3 id="focus-title">Respirar e focar</h3><p>Escolha um nó para acompanhar por um minuto.</p><label for="focus-node">Nó em foco</label><select id="focus-node"></select><div id="focus-ring" aria-live="polite">60 s</div><div class="row"><button type="button" id="focus-run" class="p">Iniciar minuto</button><button type="button" id="focus-stop">Sair</button></div></dialog>
</body></html>

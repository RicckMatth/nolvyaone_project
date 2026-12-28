<?php
declare(strict_types=1);
/** @var string $nonce */
/** @var bool $allowRegistration */
$entryUrl = $allowRegistration ? '/register.php' : '/login.php';
$entryLabel = $allowRegistration ? 'Começar gratuitamente' : 'Entrar no meu universo';
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#070a0b">
  <meta name="description" content="Organize projetos, tarefas, metas e ideias no Nolvya One. Experimente um mapa de conexões antes de criar sua conta.">
  <title>Nolvya One — Tudo que importa. Finalmente conectado.</title>
  <link rel="icon" type="image/svg+xml" href="/assets/pulse-icon.svg?v=3">
  <link rel="apple-touch-icon" href="/assets/pulse-icon-192.png?v=3">
  <link rel="manifest" href="/manifest.webmanifest?v=4">
  <link rel="stylesheet" href="/assets/universe-landing.css?v=1">
  <script src="/assets/pwa-install.js?v=4" defer></script>
  <script src="/assets/universe-map.js?v=1" defer></script>
  <script src="/assets/universe-landing.js?v=1" defer></script>
</head>
<body class="universe-page">
<a class="skip-link" href="#principal">Ir para o conteúdo principal</a>
<header class="site-header" id="site-header">
  <div class="header-inner wrap">
    <a class="brand" href="/" aria-label="Nolvya One — início"><img src="/assets/pulse-icon.svg?v=3" width="36" height="36" alt=""><span>NOLVYA <b>ONE</b></span></a>
    <nav class="desktop-nav" aria-label="Navegação principal">
      <a href="#recursos">Recursos</a><a href="#experiencia">Como funciona</a><a href="#sobre">Sobre</a><a href="#planos">Planos</a>
    </nav>
    <div class="header-actions">
      <a class="header-login" href="/login.php">Entrar</a>
      <?php if ($allowRegistration): ?><a class="button button-primary header-register" href="/register.php">Criar conta <span aria-hidden="true">↗</span></a><?php endif; ?>
      <details class="mobile-menu">
        <summary aria-label="Menu de navegação"><span aria-hidden="true">☰</span></summary>
        <nav aria-label="Navegação móvel"><a href="#recursos">Recursos</a><a href="#experiencia">Como funciona</a><a href="#sobre">Sobre</a><a href="#planos">Planos</a></nav>
      </details>
    </div>
  </div>
</header>
<main id="principal">
  <section class="hero section-grid" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow"><span class="signal-dot"></span> NOLVYA ONE <span class="eyebrow-line"></span> WORKSPACE</p>
        <h1 id="hero-title">Tudo que importa.<br><em>Finalmente conectado.</em></h1>
        <p class="hero-lead">Organize projetos, tarefas, metas e ideias em um único espaço. Transforme conhecimento em ação e descubra novas conexões.</p>
        <div class="hero-actions">
          <a class="button button-primary" href="<?= htmlspecialchars($entryUrl, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($entryLabel, ENT_QUOTES, 'UTF-8') ?> <span aria-hidden="true">↗</span></a>
          <a class="button button-quiet" href="#recursos">Explorar recursos <span aria-hidden="true">↓</span></a>
        </div>
        <p class="hero-hint"><span aria-hidden="true">↳</span> Ou experimente criar conexões no mapa.</p>
      </div>
      <div class="map-panel" id="idea-lab" aria-labelledby="lab-title">
        <div class="panel-head"><div><p class="eyebrow"><span class="signal-dot"></span> MAPA INTERATIVO</p><h2 id="lab-title">Seu primeiro universo</h2></div><button type="button" class="text-button" id="clear-map">Limpar</button></div>
        <div class="map-stage" id="map-stage">
          <div class="map-grid" aria-hidden="true"></div>
          <div class="map-orbit orbit-one" aria-hidden="true"></div><div class="map-orbit orbit-two" aria-hidden="true"></div>
          <canvas id="map-canvas" aria-hidden="true"></canvas>
          <div id="map-nodes" class="map-nodes"></div>
          <div class="map-empty" id="map-empty">
            <svg viewBox="0 0 360 160" aria-hidden="true"><g class="sample-lines"><path d="M61 85 L151 40 L236 80 L302 37 M151 40 L175 124 L236 80 M61 85 L175 124"/></g><g class="sample-points"><circle cx="61" cy="85" r="7"/><circle cx="151" cy="40" r="9"/><circle cx="236" cy="80" r="11"/><circle cx="302" cy="37" r="6"/><circle cx="175" cy="124" r="7"/></g><g class="sample-text"><text x="43" y="108">Ideia</text><text x="128" y="22">Projeto</text><text x="215" y="105">Meta</text><text x="285" y="22">Tarefa</text></g></svg>
            <p>Exemplo · crie seu primeiro nó abaixo</p>
          </div>
        </div>
        <form id="idea-form" class="idea-form" inert>
          <label for="idea-input">O que está na sua cabeça agora?</label>
          <div class="input-row"><input id="idea-input" maxlength="80" autocomplete="off" placeholder="Ex.: planejar uma viagem"><button class="button button-primary" type="submit" aria-label="Adicionar nó">Adicionar <span aria-hidden="true">↗</span></button></div>
          <fieldset class="type-picker"><legend>Tipo de nó</legend>
            <label class="type-project"><input type="radio" name="node-type" value="project" checked><span>Projeto</span></label>
            <label class="type-task"><input type="radio" name="node-type" value="task"><span>Tarefa</span></label>
            <label class="type-idea"><input type="radio" name="node-type" value="idea"><span>Ideia</span></label>
            <label class="type-goal"><input type="radio" name="node-type" value="goal"><span>Meta</span></label>
          </fieldset>
        </form>
        <div class="lab-tools"><button class="text-button" type="button" id="connect-mode" aria-pressed="false">Conectar nós</button><span id="node-count">0 nós</span></div>
        <div class="suggestions"><span>Sugestões</span><button type="button" data-suggestion="Planejar uma viagem" data-type="project">Planejar uma viagem</button><button type="button" data-suggestion="Reservar hospedagem" data-type="task">Reservar hospedagem</button><button type="button" data-suggestion="Viajar em julho" data-type="goal">Viajar em julho</button></div>
        <p class="lab-status" id="lab-status" role="status" aria-live="polite"></p>
        <a class="button button-primary save-universe" id="save-universe" href="<?= htmlspecialchars($entryUrl, ENT_QUOTES, 'UTF-8') ?>" hidden><?= $allowRegistration ? 'Criar minha conta' : 'Entrar no meu universo' ?> <span aria-hidden="true">↗</span></a>
        <p class="local-note">Este mapa fica apenas neste navegador. Ele não será transferido para a conta.</p>
        <details class="node-list"><summary>Lista de nós e conexões</summary><ul id="accessible-nodes"></ul></details>
        <noscript><p>Ative JavaScript para experimentar o mapa. Os links de acesso continuam disponíveis.</p></noscript>
      </div>
    </div>
    <div class="wrap hero-footer"><span><i aria-hidden="true"></i> EXPERIMENTE ANTES DE ENTRAR</span><a href="#experiencia">Descer para explorar <span aria-hidden="true">↓</span></a></div>
  </section>
  <section class="chaos-section section-pad" id="experiencia" aria-labelledby="chaos-title">
    <div class="wrap">
      <div class="section-heading"><p class="eyebrow"><span class="index">01</span> COMO FUNCIONA</p><h2 id="chaos-title">Do caos à <em>clareza.</em></h2><p>Ideias soltas ganham contexto quando você organiza o que fazer e conecta cada passo.</p></div>
      <div class="chaos-track" id="chaos-track">
        <div class="chaos-scene" id="chaos-scene">
          <div class="chaos-board" aria-hidden="true"><span>WORKSPACE</span><b>Visão geral</b><i></i><i></i><i></i></div>
          <div class="chaos-note note-a"><small>IDEIA</small> Novo portfólio</div>
          <div class="chaos-note note-b"><small>TAREFA</small> Revisar proposta</div>
          <div class="chaos-note note-c"><small>META</small> Concluir projeto</div>
          <div class="chaos-note note-d"><small>PROJETO</small> Lançamento</div>
        </div>
        <p class="scene-caption">Exemplo ilustrativo · role para acompanhar a organização.</p>
      </div>
    </div>
  </section>
  <section class="workspace-section section-pad" aria-labelledby="workspace-title">
    <div class="wrap">
      <div class="section-heading"><p class="eyebrow"><span class="index">02</span> PRÉVIA INTERATIVA</p><h2 id="workspace-title">Seu workspace, <em>em ação.</em></h2><p>Explore as abas e conclua uma tarefa de exemplo para ver a meta avançar.</p></div>
      <div class="workspace-demo">
        <div class="demo-nav" aria-label="Seções da prévia"><span class="demo-brand"><img loading="lazy" decoding="async" src="/assets/pulse-icon.svg?v=3" width="27" height="27" alt=""> Nolvya One</span>
          <button type="button" data-demo-tab="overview" aria-pressed="true">Visão geral</button><button type="button" data-demo-tab="projects" aria-pressed="false">Projetos</button><button type="button" data-demo-tab="knowledge" aria-pressed="false">Conhecimento</button><button type="button" data-demo-tab="timeline" aria-pressed="false">Linha do tempo</button>
        </div>
        <div class="demo-content"><p class="eyebrow">EXEMPLO ILUSTRATIVO</p><h3 id="demo-title">Visão geral</h3>
          <div class="demo-layout"><div id="demo-detail" class="demo-detail"><p>Uma visão conjunta das prioridades, dos projetos e da meta do exemplo.</p></div><div class="demo-goal"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-base" cx="60" cy="60" r="48"/><circle class="ring-progress" id="goal-ring" cx="60" cy="60" r="48" pathLength="100"/></svg><strong id="goal-percent">0%</strong><span>Meta do exemplo</span></div></div>
          <div class="demo-tasks"><p class="eyebrow">TAREFAS DO EXEMPLO</p><label><input type="checkbox" data-task="0"> Definir o objetivo</label><label><input type="checkbox" data-task="1"> Organizar as ideias</label><label><input type="checkbox" data-task="2"> Revisar o projeto</label></div>
          <div class="demo-user-nodes"><p class="eyebrow">SEUS NÓS NESTE NAVEGADOR</p><ul id="demo-nodes"><li>Crie um nó no mapa acima para vê-lo aqui.</li></ul></div>
        </div>
      </div>
    </div>
  </section>
  <section id="recursos" class="pillars-section section-pad" aria-labelledby="pillars-title">
    <div class="wrap">
      <div class="section-heading"><p class="eyebrow"><span class="index">03</span> RECURSOS</p><h2 id="pillars-title">Quatro formas de <em>conectar.</em></h2><p>Foque ou toque em um pilar para revelar as relações entre eles.</p></div>
      <div class="pillar-field" id="pillar-field">
        <svg class="lens-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M12 50 L37 50 L63 50 L88 50 M12 50 Q50 5 88 50 M37 50 Q50 90 63 50"/></svg>
        <div class="pillar-grid">
          <button class="pillar-card" type="button" data-pillar="0" aria-pressed="false"><span class="pillar-icon">◇</span><small>01 / ORGANIZAR</small><strong>Projetos e tarefas</strong><span>Transforme planos em ações e organize prioridades.</span></button>
          <button class="pillar-card" type="button" data-pillar="1" aria-pressed="false"><span class="pillar-icon">◎</span><small>02 / EVOLUIR</small><strong>Metas e progresso</strong><span>Acompanhe cada etapa dos seus objetivos.</span></button>
          <button class="pillar-card" type="button" data-pillar="2" aria-pressed="false"><span class="pillar-icon">✧</span><small>03 / CONECTAR</small><strong>Ideias e conexões</strong><span>Encontre relações entre ideias, decisões e projetos.</span></button>
          <button class="pillar-card" type="button" data-pillar="3" aria-pressed="false"><span class="pillar-icon">◷</span><small>04 / VISUALIZAR</small><strong>Tempo e história</strong><span>Use visualizações para entender sua jornada.</span></button>
        </div>
      </div>
    </div>
  </section>
  <section class="time-section section-pad" aria-labelledby="time-title">
    <div class="wrap time-grid">
      <div class="section-heading"><p class="eyebrow"><span class="index">04</span> MÁQUINA DO TEMPO</p><h2 id="time-title">Observe a <em>evolução.</em></h2><p>Alterne o período para explorar como um exemplo de constelação pode crescer.</p><p class="muted-note">Simulação ilustrativa. Não representa uma previsão de resultados.</p></div>
      <div class="time-panel"><svg id="time-map" viewBox="0 0 360 200" role="img" aria-label="Constelação de exemplo ao longo do tempo"><g fill="#173c26" stroke="#a0f8c9" stroke-width="2"><path d="M90 62 L180 100 L264 57" fill="none"/><circle cx="90" cy="62" r="8"/><circle cx="180" cy="100" r="13"/><circle cx="264" cy="57" r="8"/></g></svg>
        <label for="time-range">Período da simulação</label><input id="time-range" type="range" min="0" max="2" step="1" value="0">
        <div class="time-ticks"><button type="button" data-time="0">Hoje</button><button type="button" data-time="1">1 mês</button><button type="button" data-time="2">1 ano</button></div>
        <p id="time-status" role="status"></p>
      </div>
    </div>
  </section>
  <section class="plans-section section-pad" id="planos" aria-labelledby="plans-title">
    <div class="wrap">
      <div class="section-heading"><p class="eyebrow"><span class="index">05</span> PLANOS</p><h2 id="plans-title">Uma jornada em <em>órbitas.</em></h2><p>Comece no Explorer e conheça o Orbit por meio de conquistas.</p></div>
      <div class="plans-layout">
        <div class="plan-orbits" aria-hidden="true"><div class="plan-orbit outer"><span>Premium</span></div><div class="plan-orbit middle"><span>Orbit</span></div><div class="plan-orbit inner"><span>Explorer</span></div><img loading="lazy" decoding="async" src="/assets/pulse-icon.svg?v=3" alt="" width="42" height="42"><i id="orbit-probe"></i></div>
        <div class="plan-cards">
          <article><small>NÍVEL 01</small><h3>Explorer</h3><strong>Grátis</strong><p>Projetos, tarefas, metas e seu universo conectado.</p></article>
          <article><small>NÍVEL 02 · POR CONQUISTAS</small><h3>Orbit</h3><strong>Grátis</strong><p>Relatórios de portfólio e análise de progresso por conquistas.</p><p class="muted-note" id="orbit-status">Conclua as tarefas da prévia para simular a chegada ao Orbit.</p><a href="#workspace-title">Ir à prévia <span aria-hidden="true">↑</span></a></article>
          <article><small>NÍVEL 03 · ACESSO ANTECIPADO</small><h3>One Premium</h3><strong>R$ 25 <span>/ mês</span></strong><p>Exportação avançada, backup protegido e recursos em evolução.</p><p class="muted-note">Compra indisponível no momento.</p><a href="/app-preview.html">Visualizar prévia do aplicativo <span aria-hidden="true">→</span></a></article>
        </div>
      </div>
      <p class="muted-note">A jornada em órbitas é uma simulação. Nenhum benefício real é concedido nesta página.</p>
    </div>
  </section>
  <section id="sobre" class="manifesto-section section-pad" aria-labelledby="manifesto-title">
    <div class="wrap manifesto-grid"><div class="manifesto-art" aria-hidden="true"><span></span><span></span><span></span><img loading="lazy" decoding="async" src="/assets/pulse-icon.svg?v=3" alt="" width="52" height="52"></div>
      <div><p class="eyebrow"><span class="index">06</span> SOBRE</p><h2 id="manifesto-title">Sua vida não acontece em <em>caixinhas separadas.</em></h2><p>O Nolvya One reúne diferentes partes da sua jornada, da primeira ideia ao próximo projeto, do que você precisa fazer ao que deseja conquistar.</p></div>
    </div>
  </section>
  <section id="portal" class="portal-section section-pad" aria-labelledby="portal-title">
    <div class="wrap portal-content">
      <div class="portal-art" id="portal-art" aria-hidden="true"><svg id="portal-map" viewBox="0 0 320 150"><path d="M36 62 L160 75 L78 28 M160 75 L284 75 L226 31 M160 75 L100 110 L220 124" fill="none" stroke="#79eaaa" stroke-opacity=".4"/><g fill="#a0f8c9"><circle cx="36" cy="62" r="4"/><circle cx="78" cy="28" r="4"/><circle cx="100" cy="110" r="4"/><circle cx="226" cy="31" r="4"/><circle cx="284" cy="75" r="4"/><circle cx="220" cy="124" r="4"/></g></svg><img loading="lazy" decoding="async" src="/assets/pulse-icon.svg?v=3" alt="" width="48" height="48"></div>
      <p class="eyebrow">PORTAL DE ENTRADA</p><h2 id="portal-title">Entre no seu <em>universo.</em></h2>
      <p>Seu próximo projeto começa com um espaço para organizar o que importa.</p>
      <a class="button button-primary" href="/login.php">Entrar no meu universo <span aria-hidden="true">↗</span></a>
      <?php if ($allowRegistration): ?><a class="portal-login" href="/register.php">Criar minha conta</a><?php endif; ?>
    </div>
  </section>
</main>
<footer class="site-footer"><div class="wrap footer-inner">
  <a class="brand" href="/"><img loading="lazy" decoding="async" src="/assets/pulse-icon.svg?v=3" width="30" height="30" alt=""><span>NOLVYA <b>ONE</b></span></a>
  <div class="footer-actions"><button class="text-button" id="focus-open" type="button">Respirar e focar</button><button class="text-button" id="install-app" type="button" hidden>Instalar aplicativo</button></div>
  <span>© <?= date('Y') ?> Nolvya One</span>
</div></footer>
<button class="focus-shortcut" id="focus-shortcut" type="button" aria-label="Respirar e focar">◉ <span>Respirar e focar</span></button>
<dialog id="focus-dialog" class="focus-dialog" aria-labelledby="focus-title">
  <div class="focus-inner"><button type="button" class="text-button focus-close" id="focus-close">Sair do foco ×</button>
    <p class="eyebrow">FOCO DE UM MINUTO</p><h2 id="focus-title">Uma coisa de cada vez.</h2>
    <label for="focus-node">Escolha um nó para focar</label><select id="focus-node"></select>
    <div class="focus-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-base" cx="60" cy="60" r="48"/><circle id="focus-progress" class="ring-progress" cx="60" cy="60" r="48" pathLength="100"/></svg><strong id="focus-seconds">60</strong></div>
    <p id="focus-name"></p><button type="button" class="button button-primary" id="focus-start">Iniciar 60 segundos</button>
    <p class="muted-note" id="focus-status" role="status">Pressione Esc para sair.</p>
  </div>
</dialog>
</body>
</html>

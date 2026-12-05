<?php
declare(strict_types=1);
/** @var string $nonce */
/** @var bool $allowRegistration */
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <script src="/assets/mobile-detect.js?v=20261022-b"></script>
  <meta name="theme-color" content="#070a0b">
  <script src="/assets/pwa-install.js?v=4"></script>
<link rel="manifest" href="/manifest.webmanifest?v=4">
  <link rel="icon" type="image/svg+xml" href="/assets/pulse-icon.svg?v=3">
  <link rel="apple-touch-icon" href="/assets/pulse-icon-192.png?v=3">
  <link rel="icon" type="image/png" href="/assets/pulse-icon-192.png?v=3">
  <meta name="description" content="Conheça o Nolvya One: organize seus projetos, tarefas, metas, ideias e conexões em um só universo digital.">
  <title>Nolvya One — Tudo que importa, conectado</title>
  <style nonce="<?= htmlspecialchars($nonce, ENT_QUOTES, 'UTF-8') ?>"><?php include dirname(__DIR__) . '/public/assets/welcome.css'; ?></style>
  <link rel="stylesheet" href="/assets/mobile-public.css?v=20261022-b">
  <link rel="stylesheet" href="/assets/studio-public.css?v=20261201-3">
  <link rel="stylesheet" href="/assets/nolvya-taste.css?v=20261202">
  <script defer src="/assets/one-pwa-public.js?v=20261205-4"></script>
</head>
<body class="studio-public">
<a class="skip" href="#principal">Ir para o conteúdo principal</a>
<div class="site-shell">
  <header class="topbar">
    <a class="wordmark" href="/" aria-label="Nolvya One — início">
      <span class="mark" aria-hidden="true"><img src="/assets/pulse-icon.svg?v=3" alt="" width="36" height="36" style="display:block;border-radius:9px"></span>
      <span>NOLVYA <strong>ONE</strong></span>
    </a>
    <nav class="nav-links" aria-label="Navegação principal">
      <a href="#recursos">Recursos</a>
      <a href="#experiencia">Como funciona</a>
      <a href="#sobre">Sobre</a>
      <a href="#planos">Planos</a>
    </nav>
    <div class="nav-actions"><a class="nav-enter" href="/login.php">Entrar</a><?php if ($allowRegistration): ?><a class="nav-create" href="/register.php">Criar conta <span aria-hidden="true">↗</span></a><?php endif; ?></div>
  </header>

  <main id="principal">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-content">
        <div class="eyebrow"><span class="live-point" aria-hidden="true"></span> NOLVYA ONE / WORKSPACE</div>
        <h1 id="hero-title">Tudo que importa.<br><em>Finalmente conectado.</em></h1>
        <p class="hero-lead">Organize projetos, tarefas, metas e ideias em um único espaço. Transforme conhecimento em ação e descubra novas conexões.</p>
        <div class="hero-actions" aria-label="Escolha como acessar o Nolvya One">
          <?php if ($allowRegistration): ?><a class="btn btn-primary" href="/register.php">Começar gratuitamente <span aria-hidden="true">↗</span></a><?php else: ?><a class="btn btn-primary" href="/login.php">Acessar Nolvya One <span aria-hidden="true">↗</span></a><?php endif; ?><a class="btn btn-secondary" href="#recursos">Explorar recursos <span aria-hidden="true">↓</span></a>
          </div>
        <?php if ($allowRegistration): ?>
          <p class="register-line">Já tem uma conta? <a href="/login.php">Entre no seu espaço <span aria-hidden="true">→</span></a></p>
        <?php else: ?>
          <p class="register-line"><span aria-hidden="true">✦</span> Seu espaço de trabalho, do seu jeito.</p>
        <?php endif; ?>
        <div class="hero-bottom"><span class="micro-icon" aria-hidden="true">✺</span> CLAREZA PARA ORGANIZAR <span class="separator" aria-hidden="true"></span> LIBERDADE PARA CRIAR</div>
      </div>

      <div class="visual-wrap" aria-label="Prévia ilustrativa das funcionalidades do Nolvya One">
        <div class="visual-glow" aria-hidden="true"></div>
        <div class="preview-chrome" aria-hidden="true"><div class="window-dots"><i></i><i></i><i></i></div><span>Nolvya One / Workspace</span><span class="window-caption">Prévia do produto</span></div>
        <div class="preview">
          <aside class="preview-side" aria-hidden="true">
            <div class="mini-logo">✧ <span>Nolvya One</span></div><span class="mini-group">Workspace</span>
            <div class="mini-side active">⌂ <span>Visão geral</span></div>
            <div class="mini-side">◇ <span>Projetos</span></div>
            <div class="mini-side">≡ <span>Conhecimento</span></div>
            <div class="mini-side">◷ <span>Linha do tempo</span></div>
            <div class="mini-side">⚙ <span>Configurações</span></div>
            <div class="mini-avatar">N</div>
          </aside>
          <div class="preview-body">
            <div class="preview-top"><div><span class="preview-eyebrow">WORKSPACE / VISÃO GERAL</span><h2>Seu universo, em foco.</h2></div><span class="online"><i aria-hidden="true"></i> Seu espaço</span></div>
            <div class="preview-cols">
              <div class="preview-map">
                <div class="tiny-label">SEU MUNDO CONECTADO <span>↗</span></div>
                <svg viewBox="0 0 390 340" role="img" aria-label="Mapa ilustrativo mostrando projetos, tarefas, metas e ideias conectadas">
                  <defs>
                    <radialGradient id="orb-bg"><stop stop-color="#103026" stop-opacity=".95"/><stop offset="1" stop-color="#091210" stop-opacity="0"/></radialGradient>
                    <filter id="orb-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
                  </defs>
                  <circle cx="198" cy="165" r="170" fill="url(#orb-bg)"/>
                  <g stroke="#2b5e4b" stroke-width="1.2" fill="none" opacity=".9">
                    <path d="M198 162 110 89M198 162 287 96M198 162 110 259M198 162 295 252M110 89 287 96" stroke-dasharray="4 6"/>
                    <circle cx="198" cy="162" r="100" stroke-dasharray="2 8" opacity=".5"/>
                    <circle cx="198" cy="162" r="143" stroke-dasharray="2 12" opacity=".28"/>
                  </g>
                  <circle cx="198" cy="162" r="42" fill="#00ff87" opacity=".08" filter="url(#orb-glow)"/>
                  <circle cx="198" cy="162" r="30" fill="#0c2a20" stroke="#00ff87" stroke-width="1.8"/>
                  <path d="m188 169 10-18 10 18M192 162h12" stroke="#92ffc7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                  <g font-family="Arial, sans-serif" font-size="11" fill="#d5e4de" text-anchor="middle">
                    <circle cx="110" cy="89" r="19" fill="#12332e" stroke="#38bf9a"/><text x="110" y="93" fill="#6fffd0">◈</text><text x="110" y="120">Projetos</text>
                    <circle cx="287" cy="96" r="19" fill="#172839" stroke="#55a3dd"/><text x="287" y="100" fill="#a8daff">✓</text><text x="287" y="127">Tarefas</text>
                    <circle cx="110" cy="259" r="19" fill="#302333" stroke="#b079d3"/><text x="110" y="263" fill="#e1bcff">✧</text><text x="110" y="290">Ideias</text>
                    <circle cx="295" cy="252" r="19" fill="#2b2b1e" stroke="#b9a45e"/><text x="295" y="256" fill="#ffe1a2">◎</text><text x="295" y="283">Metas</text>
                  </g>
                  <g fill="#00ff87"><circle cx="177" cy="145" r="2.5"/><circle cx="241" cy="129" r="2.5"/><circle cx="156" cy="209" r="2.5"/></g>
                </svg>
                <div class="map-foot"><span><i aria-hidden="true"></i> Tudo se conecta</span><span>EXPLORAR ↗</span></div>
              </div>
              <div class="preview-right">
                <div class="small-panel"><div class="panel-title">VISÃO DO DIA <span>↗</span></div><div class="todo"><span class="todo-check">✓</span><span>Organizar prioridades</span></div><div class="todo"><span class="todo-check">✓</span><span>Conectar novas ideias</span></div><div class="todo"><span class="todo-ring"></span><span>Avançar no próximo passo</span></div><div class="progressline"><span></span></div><small>Uma coisa de cada vez.</small></div>
                <div class="small-panel accent-panel"><div class="panel-title">EM EVOLUÇÃO <span>✦</span></div><div class="panel-large">Seu próximo<br>grande projeto.</div><p>Transforme intenção em progresso.</p><div class="tiny-orbit" aria-hidden="true">✳</div></div>
              </div>
            </div>
            <div class="preview-status"><span><b aria-hidden="true"></b> NOLVYA CORE</span><span>PRÉVIA ILUSTRATIVA</span></div>
          </div>
        </div>
        <div class="preview-caption"><span>01 — Visão geral do workspace</span><span>Exemplo ilustrativo, sem dados reais.</span></div>
      </div>
    </section>

    <section id="recursos" class="features" aria-labelledby="features-title">
      <div class="section-intro"><div class="eyebrow">TUDO EM UM SÓ LUGAR</div><h2 id="features-title">Menos dispersão.<br><span>Mais possibilidades.</span></h2><p>Organize a rotina e tenha uma visão mais clara do que realmente importa.</p></div>
      <div class="feature-grid">
        <article class="feature-card"><span class="feature-icon">◇</span><span class="feature-number">01 / ORGANIZAR</span><h3>Projetos e tarefas</h3><p>Transforme planos em ações, organize suas prioridades e acompanhe seu andamento.</p></article>
        <article class="feature-card"><span class="feature-icon">◎</span><span class="feature-number">02 / EVOLUIR</span><h3>Metas e progresso</h3><p>Dê direção aos seus objetivos e acompanhe cada etapa da sua evolução.</p></article>
        <article class="feature-card"><span class="feature-icon">✧</span><span class="feature-number">03 / CONECTAR</span><h3>Ideias e conexões</h3><p>Encontre relações entre pessoas, decisões, projetos e tudo o que faz parte do seu mundo.</p></article>
        <article class="feature-card"><span class="feature-icon">◷</span><span class="feature-number">04 / VISUALIZAR</span><h3>Seu tempo, sua história</h3><p>Use a linha do tempo e as diferentes visualizações para entender sua jornada.</p></article>
      </div>
    </section>

    <section id="planos" class="one-plan-section" aria-labelledby="one-plan-heading"><div class="one-plan-header"><span class="eyebrow">EVOLUA NO SEU RITMO</span><h2 id="one-plan-heading">Uma jornada gratuita. Um universo Premium.</h2><p>O nível Orbit é conquistado com sua evolução. O One Premium oferece ferramentas avançadas para quem quer ir mais longe.</p></div><div class="one-plan-grid"><article><small>NÍVEL 1</small><h3>Explorer</h3><strong>Grátis</strong><p>Projetos, tarefas, metas e seu universo conectado.</p></article><article><small>NÍVEL 2 · POR CONQUISTAS</small><h3>Orbit</h3><strong>Grátis</strong><p>Relatórios de portfólio e análise de progresso. Desbloqueie concluindo conquistas.</p></article><article class="featured"><small>NÍVEL 3 · ACESSO ANTECIPADO</small><h3>One Premium</h3><strong>R$ 25 <span>/ mês</span></strong><p>Exportação avançada, backup protegido e recursos exclusivos em evolução.</p><p class="one-preview-note">O Premium foi liberado apenas para alguns usuários do sistema, porém ainda não está disponível para compra.</p><span class="one-unavailable">Compra indisponível no momento</span><a class="one-app-preview-link" href="/app-preview.html">Visualizar prévia do aplicativo →</a></article></div></section>

    <section id="experiencia" class="manifesto" aria-labelledby="manifesto-title">
      <div class="manifesto-art" aria-hidden="true"><span class="outer-orbit"></span><span class="inner-orbit"></span><span class="center-star">✳</span><span class="spark spark-a">✧</span><span class="spark spark-b">✦</span></div>
      <div class="manifesto-copy"><span class="eyebrow">PENSADO PARA QUEM CRIA</span><h2 id="manifesto-title">Sua vida não acontece<br>em <em>caixinhas separadas.</em></h2><p>O Nolvya One foi pensado para reunir diferentes partes da sua jornada em um ambiente que faz sentido: da primeira ideia ao próximo projeto, do que você precisa fazer ao que deseja conquistar.</p><a href="/login.php" class="text-link">Conheça seu espaço <span aria-hidden="true">→</span></a></div>
    </section>

    <section id="sobre" class="final-cta"><span class="eyebrow">SEU PRÓXIMO CAPÍTULO COMEÇA AQUI</span><h2>Seu universo merece<br>um lugar só dele.</h2><p>Entre no Nolvya One e continue construindo o que importa.</p><a class="btn btn-primary" href="/login.php">Acessar Nolvya One <span aria-hidden="true">↗</span></a></section>
  </main>
  <footer class="footer"><a class="wordmark" href="/"><span class="mark mini" aria-hidden="true">✳</span><span>NOLVYA <strong>ONE</strong></span></a><span>Feito para conectar o que importa.</span><span>© <?= date('Y') ?> Nolvya One</span></footer>
</div>
</body></html>

<?php
declare(strict_types=1);
/** @var string $nonce */
/** @var bool $googleAvailable */
/** @var bool $allowRegistration */
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <script src="/assets/mobile-detect.js?v=20261022-b"></script>
  <meta name="theme-color" content="#070a0b">
  <meta name="description" content="Conheça o Nolvya One: organize seus projetos, tarefas, metas, ideias e conexões em um só universo digital.">
  <title>Nolvya One — Tudo que importa, conectado</title>
  <style nonce="<?= htmlspecialchars($nonce, ENT_QUOTES, 'UTF-8') ?>"><?php include dirname(__DIR__) . '/public/assets/welcome.css'; ?></style>
  <link rel="stylesheet" href="/assets/mobile-public.css?v=20261022-b">
  <link rel="stylesheet" href="/assets/one-pricing.css?v=20261027-b">
</head>
<body>
<a class="skip" href="#principal">Ir para o conteúdo principal</a>
<div class="site-shell">
  <header class="topbar">
    <a class="wordmark" href="/" aria-label="Nolvya One — início">
      <span class="mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none"><path d="M20 3 35 11.5v17L20 37 5 28.5v-17L20 3Z" stroke="currentColor" stroke-width="1.7"/><path d="m12 26 8-13 8 13M15.3 21h9.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
      <span>NOLVYA <strong>ONE</strong></span>
    </a>
    <nav class="nav-links" aria-label="Navegação principal">
      <a href="#recursos">Recursos</a>
      <a href="#planos">Níveis e Premium</a>
      <a href="#experiencia">Como funciona</a>
      <a href="#sobre">Sobre</a>
    </nav>
    <a class="nav-enter" href="/login.php">Entrar <span aria-hidden="true">↗</span></a>
  </header>

  <main id="principal">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-content">
        <div class="eyebrow"><span class="live-point" aria-hidden="true"></span> UMA NOVA FORMA DE ORGANIZAR SEU UNIVERSO</div>
        <h1 id="hero-title">Tudo que importa.<br><em>Finalmente conectado.</em></h1>
        <p class="hero-lead">Ideias, projetos, metas e tarefas não precisam viver em lugares diferentes. Descubra um espaço para transformar o que está na sua mente em algo que você pode acompanhar, conectar e construir.</p>
        <div class="hero-actions" aria-label="Escolha como acessar o Nolvya One">
          <a class="btn btn-primary" href="/login.php">Entrar com e-mail <span aria-hidden="true">↗</span></a>
          <?php if ($googleAvailable): ?>
            <a class="btn btn-google" href="/auth/google.php" aria-label="Continuar com a conta Google">
              <svg class="google-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.05 46.98 31.92 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.77-4.59l-7.98-6.2A23.97 23.97 0 0 0 0 24c0 3.87.93 7.5 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6C30.01 37.64 27.25 38.5 24 38.5c-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
              Continuar com Google
            </a>
          <?php else: ?>
            <span class="google-wrap">
              <button class="btn btn-google" type="button" disabled aria-describedby="google-note">
                <svg class="google-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.05 46.98 31.92 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.77-4.59l-7.98-6.2A23.97 23.97 0 0 0 0 24c0 3.87.93 7.5 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6C30.01 37.64 27.25 38.5 24 38.5c-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
                Continuar com Google
              </button>
              <small id="google-note">Disponível após configurar o login Google.</small>
            </span>
          <?php endif; ?>
        </div>
        <?php if ($allowRegistration): ?>
          <p class="register-line">Primeira vez por aqui? <a href="/register.php">Crie sua conta gratuitamente <span aria-hidden="true">→</span></a></p>
        <?php else: ?>
          <p class="register-line"><span aria-hidden="true">✦</span> Seu espaço de trabalho, do seu jeito.</p>
        <?php endif; ?>
        <div class="hero-bottom"><span class="micro-icon" aria-hidden="true">✺</span> CLAREZA PARA ORGANIZAR <span class="separator" aria-hidden="true"></span> LIBERDADE PARA CRIAR</div>
      </div>

      <div class="visual-wrap" aria-label="Prévia ilustrativa das funcionalidades do Nolvya One">
        <div class="visual-glow" aria-hidden="true"></div>
        <div class="preview">
          <aside class="preview-side" aria-hidden="true">
            <div class="mini-logo">✧</div>
            <div class="mini-side active">⌂</div>
            <div class="mini-side">◇</div>
            <div class="mini-side">≡</div>
            <div class="mini-side">◷</div>
            <div class="mini-side">⚙</div>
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
        <div class="float-card float-one"><span class="float-glyph">✦</span><span><strong>Suas ideias</strong><small>em movimento</small></span></div>
        <div class="float-card float-two"><span class="float-glyph">◎</span><span><strong>Suas metas</strong><small>com direção</small></span></div>
      </div>
    </section>

    <section id="recursos" class="features" aria-labelledby="features-title">
      <div class="section-intro"><div class="eyebrow">TUDO EM UM SÓ LUGAR</div><h2 id="features-title">Menos dispersão.<br><span>Mais possibilidades.</span></h2><p>Organize a rotina e tenha uma visão mais clara do que realmente importa.</p></div>
      <div class="feature-grid">
        <article class="feature-card"><span class="feature-icon">◇</span><span class="feature-number">01 / ORGANIZAR</span><h3>Projetos e tarefas</h3><p>Transforme planos em ações, organize suas prioridades e acompanhe seu andamento.</p><span class="feature-arrow" aria-hidden="true">↗</span></article>
        <article class="feature-card"><span class="feature-icon">◎</span><span class="feature-number">02 / EVOLUIR</span><h3>Metas e progresso</h3><p>Dê direção aos seus objetivos e acompanhe cada etapa da sua evolução.</p><span class="feature-arrow" aria-hidden="true">↗</span></article>
        <article class="feature-card"><span class="feature-icon">✧</span><span class="feature-number">03 / CONECTAR</span><h3>Ideias e conexões</h3><p>Encontre relações entre pessoas, decisões, projetos e tudo o que faz parte do seu mundo.</p><span class="feature-arrow" aria-hidden="true">↗</span></article>
        <article class="feature-card"><span class="feature-icon">◷</span><span class="feature-number">04 / VISUALIZAR</span><h3>Seu tempo, sua história</h3><p>Use a linha do tempo e as diferentes visualizações para entender sua jornada.</p><span class="feature-arrow" aria-hidden="true">↗</span></article>
      </div>
    </section>

    <section id="experiencia" class="manifesto" aria-labelledby="manifesto-title">
      <div class="manifesto-art" aria-hidden="true"><span class="outer-orbit"></span><span class="inner-orbit"></span><span class="center-star">✳</span><span class="spark spark-a">✧</span><span class="spark spark-b">✦</span></div>
      <div class="manifesto-copy"><span class="eyebrow">PENSADO PARA QUEM CRIA</span><h2 id="manifesto-title">Sua vida não acontece<br>em <em>caixinhas separadas.</em></h2><p>O Nolvya One foi pensado para reunir diferentes partes da sua jornada em um ambiente que faz sentido: da primeira ideia ao próximo projeto, do que você precisa fazer ao que deseja conquistar.</p><a href="/login.php" class="text-link">Conheça seu espaço <span aria-hidden="true">→</span></a></div>
    </section>

    <section id="planos" class="one-pricing" aria-labelledby="one-pricing-title">
      <div class="one-pricing-head"><span class="eyebrow">EVOLUA NO SEU RITMO</span><h2 id="one-pricing-title">Sua jornada começa grátis.<br><span>O próximo universo é One.</span></h2><p>Organize seus projetos, desbloqueie o nível 2 por conquistas e conheça os benefícios do Premium.</p></div>
      <div class="one-pricing-grid">
        <article class="one-price-card"><span class="one-price-level">NÍVEL 1 · EXPLORER</span><h3>Comece a explorar</h3><div class="one-price-value">Grátis</div><p>Organize tarefas, projetos, metas, ideias e descubra suas galáxias.</p><span class="one-price-foot">Disponível para todos</span></article>
        <article class="one-price-card one-price-orbit"><span class="one-price-level">NÍVEL 2 · ORBIT</span><h3>Evolua com conquistas</h3><div class="one-price-value">Grátis</div><p>Complete três marcos e desbloqueie relatórios de portfólio e indicadores de progresso.</p><span class="one-price-foot">Desbloqueado por conquistas</span></article>
        <article class="one-price-card one-price-premium"><span class="one-price-level">NÍVEL 3 · ONE PREMIUM</span><h3>Seu universo sem limites</h3><div class="one-price-value">R$ 25 <small>/mês</small></div><p>Insights avançados, relatórios exportáveis e backups privados criptografados.</p><strong class="one-premium-status">Acesso antecipado para usuários selecionados</strong><span class="one-price-foot">Ainda não disponível para compra. Nenhuma cobrança é realizada.</span></article>
      </div>
    </section>
    <section id="sobre" class="final-cta"><span class="eyebrow">SEU PRÓXIMO CAPÍTULO COMEÇA AQUI</span><h2>Seu universo merece<br>um lugar só dele.</h2><p>Entre no Nolvya One e continue construindo o que importa.</p><a class="btn btn-primary" href="/login.php">Acessar Nolvya One <span aria-hidden="true">↗</span></a></section>
  </main>
  <footer class="footer"><a class="wordmark" href="/"><span class="mark mini" aria-hidden="true">✳</span><span>NOLVYA <strong>ONE</strong></span></a><span>Feito para conectar o que importa.</span><span>© <?= date('Y') ?> Nolvya One</span></footer>
</div>
</body></html>

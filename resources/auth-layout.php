<?php
/** @var string $title */
/** @var string $mode */
/** @var string $feedback */
/** @var array $values */
$isRegister = $mode === 'register';
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#101412">
  <meta name="description" content="Nolvya One — seu universo para criar, organizar e conectar conhecimento.">
  <title><?= htmlspecialchars($title, ENT_QUOTES, 'UTF-8') ?> · Nolvya One</title>
  <script src="/assets/pwa-install.js?v=4"></script>
<link rel="manifest" href="/manifest.webmanifest?v=4">
  <link rel="icon" type="image/svg+xml" href="/assets/pulse-icon.svg?v=3">
  <link rel="icon" type="image/png" href="/assets/pulse-icon-192.png?v=3">
  <link rel="apple-touch-icon" href="/assets/pulse-icon-192.png?v=3">
  <link rel="stylesheet" href="/assets/auth.css?v=studio-v3-20261201">
  <link rel="stylesheet" href="/assets/nolvya-taste.css?v=20261202">
  <script src="/assets/auth-cosmos.js?v=cosmos-20261110-login-refresh" defer></script>
<link rel="stylesheet" href="/assets/universe-auth.css?v=1">
</head>
<body class="auth-page auth-page--v3 <?= $isRegister ? 'auth-page--register' : 'auth-page--login' ?>">
  <main class="auth-layout">
    <section class="auth-brand" aria-labelledby="authHeroTitle">
      <div class="brand-signature">
        <div class="brand-mark" aria-hidden="true"><img src="/assets/pulse-icon.svg?v=3" alt="" width="36" height="36" style="display:block;border-radius:8px"></div>
        <div class="brand-identity">
          <span class="brand-name">NOLVYA</span>
          <span class="brand-edition">ONE <i aria-hidden="true"></i></span>
        </div>
      </div>
      <div class="hero-content">
        <h1 id="authHeroTitle">Um lugar para tudo <em>que você quer construir.</em></h1>
        <p class="hero-description">Crie, organize e conecte seu conhecimento. Do primeiro pensamento ao próximo grande projeto.</p>
        <div class="auth-orbit" aria-hidden="true"><div class="orbit-grid"></div><div class="orbit-ring ring-a"></div><div class="orbit-ring ring-b"></div><div class="orbit-ring ring-c"></div><div class="orbit-core"><svg viewBox="0 0 40 40" fill="none"><path d="M20 3 35 11.5v17L20 37 5 28.5v-17L20 3Z" stroke="currentColor" stroke-width="1.4"/><path d="m12 26 8-13 8 13M15.3 21h9.4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div><span class="orbit-node node-a">◇</span><span class="orbit-node node-b">◎</span><span class="orbit-node node-c">✧</span><span class="orbit-node node-d">✓</span><span class="orbit-label label-a">PROJETOS</span><span class="orbit-label label-b">METAS</span><span class="orbit-label label-c">IDEIAS</span></div><div class="hero-features" aria-label="Conheça a proposta do Nolvya">
          <div class="hero-feature"><span class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></svg></span><span><strong>Crie</strong><small>suas ideias</small></span></div>
          <div class="hero-feature"><span class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2.3"/><circle cx="19" cy="5" r="2.3"/><circle cx="19" cy="19" r="2.3"/><path d="m7.2 11 9.5-5M7.2 13l9.5 5"/></svg></span><span><strong>Organize</strong><small>seu conhecimento</small></span></div>
          <div class="hero-feature"><span class="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m13.5 2-9 11h6L9.5 22l10-12h-6L13.5 2Z"/></svg></span><span><strong>Conecte</strong><small>seu universo</small></span></div>
        </div>
      </div>
      <p class="brand-bottom-note"><span class="signal-dot" aria-hidden="true"></span> SEU UNIVERSO, SUAS POSSIBILIDADES</p>
    </section>
    <section class="auth-panel" aria-labelledby="authTitle">
      <a class="auth-home" href="/" aria-label="Voltar para a página inicial"><span class="auth-home-back" aria-hidden="true">←</span> Página inicial</a>
      <div class="panel-kicker"><?= $isRegister ? 'CRIAR CONTA' : 'ACESSO AO WORKSPACE' ?></div>
      <h2 id="authTitle"><?= htmlspecialchars($title, ENT_QUOTES, 'UTF-8') ?></h2>
      <p class="description"><?= $isRegister ? 'Crie seu espaço pessoal e comece pelas suas ideias.' : 'Entre com seu e-mail e senha para continuar.' ?></p>
      <?php if ($feedback !== ''): ?>
        <div class="error" role="alert"><?= htmlspecialchars($feedback, ENT_QUOTES, 'UTF-8') ?></div>
      <?php endif; ?>
      <form method="post" autocomplete="on" class="auth-form">
        <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf(), ENT_QUOTES, 'UTF-8') ?>">
        <?php if ($isRegister): ?>
          <label for="display_name">Seu nome</label>
          <div class="field-wrap"><svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.5 3.3-7 8-7s8 2.5 8 7"/></svg><input id="display_name" name="display_name" type="text" maxlength="100" required autocomplete="name" value="<?= htmlspecialchars($values['display_name'] ?? '', ENT_QUOTES, 'UTF-8') ?>" placeholder="Como podemos chamar você?"></div>
        <?php endif; ?>
        <label for="email">Seu e-mail</label>
        <div class="field-wrap"><svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/></svg><input id="email" name="email" type="email" maxlength="190" required autocomplete="email" value="<?= htmlspecialchars($values['email'] ?? '', ENT_QUOTES, 'UTF-8') ?>" placeholder="voce@exemplo.com"></div>
        <label for="password">Senha</label>
        <div class="field-wrap"><svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg><input id="password" name="password" type="password" minlength="<?= $isRegister ? '12' : '1' ?>" maxlength="1024" required autocomplete="<?= $isRegister ? 'new-password' : 'current-password' ?>" placeholder="<?= $isRegister ? 'No mínimo 12 caracteres' : 'Sua senha' ?>"><button class="password-toggle" type="button" data-password-toggle aria-label="Mostrar senha" aria-controls="password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div>
        <button type="submit" class="primary"><span><?= $isRegister ? 'Criar meu espaço' : 'Entrar no Nolvya' ?></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button>
      </form>
      <div class="switch"><?= $isRegister ? 'Já tem uma conta? <a href="/login.php">Entrar</a>' : 'Ainda não tem conta? <a href="/register.php">Criar conta</a>' ?></div>
      <div class="panel-divider" aria-hidden="true"></div>
      <div class="panel-privacy"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18H5a3 3 0 0 1-1-5.8A6 6 0 0 1 15.4 9a4.5 4.5 0 1 1 3.6 9H17"/><rect x="9" y="14" width="8" height="7" rx="1.5"/><path d="M11 14v-2a2 2 0 0 1 4 0v2"/></svg><p class="footnote">Sua escrita é privada por padrão. Colabore apenas com os membros autorizados dos seus espaços de equipe.</p></div>
    </section>
  </main>
</body>
</html>

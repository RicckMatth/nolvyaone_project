<?php
/** @var string $title */
/** @var string $mode */
/** @var string $feedback */
/** @var array $values */
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#080d1b">
  <title><?=htmlspecialchars($title,ENT_QUOTES,'UTF-8')?> · Nolvya One Next</title>
  <link rel="stylesheet" href="/assets/auth.css?v=galaxy-login-20261110">
  <script src="/assets/home-galaxy.js?v=galaxy-login-20261110" defer></script>
  <script src="/assets/auth-galaxy.js?v=galaxy-login-20261110" defer></script>
</head>
<body class="auth-page">
<main class="auth-layout">
  <section class="auth-brand" aria-label="Conheça o Nolvya">
    <div class="auth-galaxy home-shell" aria-hidden="true"><canvas id="homeNebula"></canvas></div>
    <div class="brand-content">
      <div class="brand-signature"><div class="brand-mark" aria-hidden="true"><span></span></div><div class="brand-wordmark">NOLVYA <span>ONE</span><small>NEXT · WORKSPACE</small></div></div>
      <span class="eyebrow"><span class="eyebrow-star" aria-hidden="true">✦</span> SEU CONHECIMENTO EM MOVIMENTO</span>
      <h1>Ideias ganham forma quando encontram <em>seu próprio universo.</em></h1>
      <p>Crie, organize e conecte o que importa. Cada página encontra seu lugar; cada conexão abre uma nova perspectiva.</p>
      <div class="auth-highlights" aria-label="Crie, conecte e evolua"><span><i aria-hidden="true"></i> Crie com liberdade</span><span><i aria-hidden="true"></i> Conecte suas ideias</span><span><i aria-hidden="true"></i> Evolua no seu ritmo</span></div>
    </div>
  </section>
  <section class="auth-panel" aria-labelledby="auth-heading">
    <div class="panel-intro"><span class="panel-symbol" aria-hidden="true">✦</span><div><div class="panel-kicker">SEU ESPAÇO COMEÇA AQUI</div><span class="panel-submark">NOLVYA ONE NEXT</span></div></div>
    <h2 id="auth-heading"><?=htmlspecialchars($title,ENT_QUOTES,'UTF-8')?></h2>
    <p class="description"><?= $mode==='register' ? 'Crie seu espaço pessoal e dê vida às suas ideias.' : 'Retome suas ideias exatamente de onde você parou.' ?></p>
<?php if($feedback!==''): ?>    <div class="error" role="alert"><?=htmlspecialchars($feedback,ENT_QUOTES,'UTF-8')?></div>
<?php endif; ?>
    <form method="post" autocomplete="on">
      <input type="hidden" name="csrf" value="<?=htmlspecialchars(csrf(),ENT_QUOTES,'UTF-8')?>">
<?php if($mode==='register'): ?>      <label for="display_name">Seu nome</label>
      <input id="display_name" name="display_name" maxlength="100" required autocomplete="name" value="<?=htmlspecialchars($values['display_name']??'',ENT_QUOTES,'UTF-8')?>" placeholder="Como podemos chamar você?">
<?php endif; ?>      <label for="email">Seu e-mail</label>
      <input id="email" name="email" type="email" maxlength="190" required autocomplete="email" value="<?=htmlspecialchars($values['email']??'',ENT_QUOTES,'UTF-8')?>" placeholder="voce@exemplo.com">
      <label for="password">Senha</label>
      <input id="password" name="password" type="password" minlength="<?= $mode==='register' ? '12' : '1' ?>" maxlength="1024" required autocomplete="<?= $mode==='register' ? 'new-password' : 'current-password' ?>" placeholder="<?= $mode==='register' ? 'No mínimo 12 caracteres' : 'Sua senha' ?>">
      <button type="submit" class="primary"><span><?= $mode==='register' ? 'Criar meu espaço' : 'Entrar no Nolvya' ?></span><span aria-hidden="true">→</span></button>
    </form>
    <div class="switch"><?= $mode==='register' ? 'Já tem uma conta? <a href="/login.php">Entrar</a>' : 'Ainda não tem conta? <a href="/register.php">Criar conta</a>' ?></div>
    <p class="footnote">Seu espaço pessoal é privado. Espaços de equipe só aparecem para os membros autorizados.</p>
  </section>
</main>
</body>
</html>

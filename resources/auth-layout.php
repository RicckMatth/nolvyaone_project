<?php
/** @var string $title */
/** @var string $mode */
/** @var string $feedback */
/** @var array $values */
?>
<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b1020"><title><?=htmlspecialchars($title,ENT_QUOTES,'UTF-8')?> · Nolvya One Next</title><link rel="stylesheet" href="/assets/auth.css"></head>
<body><main class="auth-layout"><section class="auth-brand"><div class="brand-mark"><span></span></div><span class="eyebrow">NOLVYA / ONE NEXT</span><h1>Ideias ganham forma quando encontram <em>seu próprio universo.</em></h1><p>Um espaço para criar, organizar e conectar seu conhecimento. Com clareza, propósito e uma identidade sua.</p><div class="orbits" aria-hidden="true"><i></i><i></i><i></i></div></section><section class="auth-panel"><div class="panel-kicker">SEU ESPAÇO COMEÇA AQUI</div><h2><?=htmlspecialchars($title,ENT_QUOTES,'UTF-8')?></h2><p class="description"><?= $mode==='register' ? 'Crie seu espaço pessoal e comece pelas suas ideias.' : 'Continue de onde você parou, com seus dados salvos na nuvem.' ?></p>
<?php if($feedback!==''): ?><div class="error" role="alert"><?=htmlspecialchars($feedback,ENT_QUOTES,'UTF-8')?></div><?php endif; ?>
<form method="post" autocomplete="on"><input type="hidden" name="csrf" value="<?=htmlspecialchars(csrf(),ENT_QUOTES,'UTF-8')?>">
<?php if($mode==='register'): ?><label for="display_name">Seu nome</label><input id="display_name" name="display_name" maxlength="100" required autocomplete="name" value="<?=htmlspecialchars($values['display_name']??'',ENT_QUOTES,'UTF-8')?>" placeholder="Como podemos chamar você?"><?php endif; ?>
<label for="email">Seu e-mail</label><input id="email" name="email" type="email" maxlength="190" required autocomplete="email" value="<?=htmlspecialchars($values['email']??'',ENT_QUOTES,'UTF-8')?>" placeholder="voce@exemplo.com">
<label for="password">Senha</label><input id="password" name="password" type="password" minlength="<?= $mode==='register' ? '12' : '1' ?>" maxlength="1024" required autocomplete="<?= $mode==='register' ? 'new-password' : 'current-password' ?>" placeholder="<?= $mode==='register' ? 'No mínimo 12 caracteres' : 'Sua senha' ?>">
<button type="submit" class="primary"><?= $mode==='register' ? 'Criar meu espaço' : 'Entrar no Nolvya' ?></button></form>
<div class="switch"><?= $mode==='register' ? 'Já tem uma conta? <a href="/login.php">Entrar</a>' : 'Ainda não tem conta? <a href="/register.php">Criar conta</a>' ?></div><p class="footnote">A sua escrita é privada por padrão. Não disponibilizamos login com Google nem colaboração entre contas nesta primeira etapa.</p></section></main></body></html>



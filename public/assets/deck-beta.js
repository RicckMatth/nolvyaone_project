'use strict';
(() => {
  const raw = new URLSearchParams(location.hash.slice(1)).get('convite');
  if (!raw) return;
  const field = document.querySelector('#deck-invite');
  const status = document.querySelector('#deck-invite-status');
  history.replaceState(null, '', location.pathname);
  if (!field || !status) return;
  if (/^[a-f0-9]{48}$/.test(raw)) {
    field.value = raw;
    status.textContent = 'Convite carregado. Escolha o executável para seu PC.';
  } else {
    status.textContent = 'Convite inválido. Abra o link original.'
  }
})();

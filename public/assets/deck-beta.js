'use strict';
(() => {
  const field = document.querySelector('#deck-invite');
  const status = document.querySelector('#deck-invite-status');
  if (!field || !status) return;
  const extract = (value) => {
    const raw = String(value || '').trim();
    if (/^[a-f0-9]{48}$/.test(raw)) return raw;
    try {
      const url = new URL(raw, location.href);
      for (const part of [url.search, url.hash.slice(1)]) {
        const code = new URLSearchParams(part).get('convite') || new URLSearchParams(part).get('invite');
        if (/^[a-f0-9]{48}$/.test(code || '')) return code;
      }
    } catch {}
    return null;
  };
  const normalize = (value, message) => {
    const code = extract(value);
    if (!code) return false;
    field.value = code;
    status.textContent = message;
    return true;
  };
  const initial = new URLSearchParams(location.hash.slice(1)).get('convite') || new URLSearchParams(location.search).get('convite');
  if (initial && normalize(initial, 'Convite carregado. Escolha o executável para seu PC.')) {
    history.replaceState(null, '', location.pathname);
  }
  field.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text') || '';
    if (normalize(text, 'Link convertido em código. Escolha o executável para seu PC.')) event.preventDefault();
  });
  field.addEventListener('change', () => {
    if (field.value && !normalize(field.value, 'Link convertido em código. Escolha o executável para seu PC.')) {
      status.textContent = 'Cole um link de convite válido ou os 48 caracteres do código.';
    }
  });
  if (field.value && normalize(field.value, 'Convite carregado. Escolha o executável para seu PC.')) {
    return;
  }
  if (initial) {
    status.textContent = 'Convite inválido. Abra o link original.';
  }
})();

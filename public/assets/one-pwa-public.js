(() => {
  'use strict';
  // Public entrypoint: registers the same network-only worker used by the authenticated app.
  // No auth payload, caches, cross-origin requests or push subscriptions are created.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js', {scope:'/'})
        .catch(() => {});
    }, {once:true});
  }
  const mount = document.querySelector('.hero-actions');
  if (!mount) return;
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'btn btn-google one-public-install';
  button.hidden = true; button.textContent = '▣ Instalar aplicativo';
  button.setAttribute('aria-label', 'Instalar Nolvya One no dispositivo');
  mount.append(button);
  let pending = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();pending = e;button.hidden = false;
  });
  button.addEventListener('click', async () => {
    if (!pending) return;
    button.disabled = true;
    const event = pending; pending = null;
    try {await event.prompt();} finally {button.hidden = true;button.disabled = false;}
  });
  window.addEventListener('appinstalled', () => {button.hidden = true;pending = null;});
})();

/* Nolvya One — idle galaxy screensaver */
(() => {
  'use strict';

  const IDLE_DELAY = 120000;
  let timer = 0;
  let overlay = null;
  let active = false;

  function createOverlay() {
    if (overlay) return overlay;

    overlay = document.createElement('section');
    overlay.id = 'nolvyaIdleScreen';
    overlay.className = 'one-idle-screen one-galaxy-stage';
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('aria-label', 'Protetor de tela do Nolvya One');
    overlay.innerHTML =
      '<div class="one-idle-screen-copy">' +
        '<div>' +
          '<span class="one-idle-screen-kicker">NOLVYA ONE · UNIVERSO VIVO</span>' +
          '<h1>Seu universo<br>continua vivo.</h1>' +
          '<p>O Nolvya entrou em modo de descanso enquanto você não estava usando o sistema.</p>' +
        '</div>' +
        '<span class="one-idle-screen-hint">Clique em qualquer lugar para continuar</span>' +
      '</div>';

    overlay.addEventListener('click', close, {passive: false});
    document.body.appendChild(overlay);
    return overlay;
  }

  function schedule() {
    window.clearTimeout(timer);
    if (active || document.hidden) return;
    timer = window.setTimeout(show, IDLE_DELAY);
  }

  function show() {
    if (active || document.hidden) return;

    const screen = createOverlay();
    active = true;
    screen.hidden = false;
    screen.setAttribute('aria-hidden', 'false');
    document.body.classList.add('one-idle-active');

    // Reuse the same living-galaxy renderer used by the Galáxias page.
    window.NolvyaGalaxies?.scan?.();
  }

  function close(event) {
    if (!active) return;
    event?.preventDefault();
    event?.stopPropagation();

    active = false;
    if (overlay) {
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('one-idle-active');
    schedule();
  }

  function activity(event) {
    if (active) {
      // The screensaver intentionally exits only through a normal click.
      if (event.type === 'keydown' || event.type === 'wheel' || event.type === 'scroll' || event.type === 'touchstart') {
        event.preventDefault?.();
        event.stopPropagation?.();
      }
      return;
    }
    schedule();
  }

  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => {
    document.addEventListener(type, activity, {capture: true, passive: type === 'pointermove' || type === 'pointerdown'});
  });
  window.addEventListener('scroll', activity, {capture: true, passive: true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.clearTimeout(timer);
    else schedule();
  });
  window.addEventListener('beforeunload', () => window.clearTimeout(timer));

  schedule();
})();

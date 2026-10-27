(() => {
  'use strict';
  // Enhancement on top of the existing, authoritative graph engine:
  // interactions delegate to its current zoom/fit buttons; no duplicate graph state.
  if (!window.__NOLVYA_BOOTSTRAP__) return;
  const mobile = () => window.matchMedia('(max-width: 720px)').matches;
  function tool(label, icon, action, shell) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = icon;
    button.title = label; button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
      if (action === 'expand') {
        const next = !shell.classList.contains('one-immersive');
        document.querySelectorAll('.graph-shell.one-immersive').forEach(x => {
          x.classList.remove('one-immersive');
          x.querySelector('[data-one-expand]')?.setAttribute('aria-pressed', 'false');
        });
        shell.classList.toggle('one-immersive', next);
        button.setAttribute('aria-pressed', String(next));
        button.textContent = next ? '⤢' : '⤢';
        shell.querySelector('svg')?.focus({preventScroll:true});
      } else {
        shell.querySelector('.graph-tools [data-action="' + action + '"]')?.click();
      }
    });
    if (action === 'expand') {
      button.dataset.oneExpand = '1';button.setAttribute('aria-pressed','false');
    }
    return button;
  }
  function decorate(shell) {
    if (shell.querySelector('.one-orbit-toolbar')) return;
    const svg = shell.querySelector(':scope > svg');
    if (!svg) return;
    shell.classList.add('one-universe-v2');
    if (!shell.hasAttribute('tabindex')) shell.setAttribute('tabindex', '0');
    const controls = document.createElement('div');
    controls.className = 'one-orbit-toolbar';
    controls.setAttribute('aria-label','Ferramentas do universo');
    controls.append(
      tool('Aproximar galáxia', '+', 'zoom-in', shell),
      tool('Afastar galáxia', '−', 'zoom-out', shell),
      tool('Centralizar galáxia', '◎', 'graph-fit', shell),
      tool('Alternar visualização imersiva', '⤢', 'expand', shell)
    );
    const help = document.createElement('details');
    help.className = 'one-universe-help';
    help.innerHTML = '<summary>Como explorar</summary><p>Arraste para navegar. Use a roda do mouse ou dois dedos para ampliar. Tab seleciona um elemento; Enter abre os detalhes. No teclado: + e − alteram o zoom; 0 centraliza.</p>';
    shell.append(controls,help);
    shell.addEventListener('keydown', event => {
      if (event.target.closest('button, input, select, textarea, summary, [data-node]')) return;
      const action = event.key === '+' || event.key === '=' ? 'zoom-in'
        : event.key === '-' || event.key === '_' ? 'zoom-out'
        : event.key === '0' ? 'graph-fit' : null;
      if (event.key === 'Escape' && shell.classList.contains('one-immersive')) {
        shell.querySelector('[data-one-expand]')?.click();return;
      }
      if (!action) return;
      event.preventDefault();shell.querySelector('.graph-tools [data-action="' + action + '"]')?.click();
    });
  }
  function scan() {
    document.querySelectorAll('.graph-shell').forEach(decorate);
    document.body.classList.toggle('one-touch-universe', mobile());
  }
  const main = document.querySelector('#main');
  if (main) new MutationObserver(scan).observe(main,{childList:true});
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const expanded=document.querySelector('.one-immersive [data-one-expand]');
    expanded?.click();
  });
  window.addEventListener('resize', scan, {passive:true});
  scan();
})();

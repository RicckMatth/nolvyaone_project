/* Nolvya One — Automações Beta: gerador 100% local, sem armazenamento. */
(() => {
  'use strict';

  const STORE_URL = 'https://chromewebstore.google.com/detail/pacific-automate/gmmfnnoghpfjnligdlfepkoaiplomhbo?authuser=2&hl=pt-BR';
  const MAX_CODE_BYTES = 100000;
  const INITIAL_CODE = [
    '(() => {',
    "  'use strict';",
    '  // Escreva sua automação aqui.',
    '  // Ela só será executada após importação e ativação no Pacific Automate.',
    "  console.log('Minha automação está funcionando!');",
    '})();'
  ].join('\n');

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

  function normalizeMatch(value) {
    let raw = String(value ?? '').trim();
    if (!raw || raw.length > 255 || /[\s#?]/.test(raw)) {
      throw new Error('Informe um domínio ou padrão de site válido.');
    }
    if (/^[a-z0-9.-]+$/i.test(raw)) raw = '*://' + raw + '/*';
    const result = /^(\*|https|http):\/\/(\*\.)?([a-z0-9.-]+)(\/[^\s]*)?$/i.exec(raw);
    if (!result) throw new Error('Use, por exemplo: https://exemplo.com/*.');
    const scheme = result[1].toLowerCase();
    const wildcard = result[2] || '';
    const host = result[3].toLowerCase();
    const path = result[4] || '/*';
    if (host === '*' || host.includes('..') ||
        !/^(?:localhost|(?:[a-z0-9-]+\.)*[a-z0-9-]+)$/.test(host) ||
        (host === 'localhost' && (scheme === '*' || !!wildcard)) ||
        (host !== 'localhost' && !host.includes('.')) ||
        host.split('.').some(part => part.startsWith('-') || part.endsWith('-')) ||
        /[\\<>]/.test(path)) {
      throw new Error('O domínio não é compatível com o Pacific Automate.');
    }
    return scheme + '://' + wildcard + host + path;
  }

  function buildUserScript(data) {
    const title = String(data?.title ?? '').trim();
    const description = String(data?.description ?? '').trim();
    const code = String(data?.code ?? '').replace(/\r\n/g, '\n').trim();

    if (title.length < 3 || title.length > 100 || /[\r\n\x00-\x1f\x7f]/.test(title)) {
      throw new Error('O nome deve conter de 3 a 100 caracteres, sem quebras de linha.');
    }
    if (description.length > 500 || /[\r\n\x00-\x1f\x7f]/.test(description)) {
      throw new Error('A descrição deve ter até 500 caracteres e ocupar uma linha.');
    }
    const match = normalizeMatch(data?.match);
    if (!code) throw new Error('Escreva o código JavaScript antes de gerar.');
    if (new TextEncoder().encode(code).length > MAX_CODE_BYTES) {
      throw new Error('O código ultrapassa o limite de 100 KB do Pacific Automate.');
    }
    if (/^\s*\/\/\s*==UserScript==/mi.test(code)) {
      throw new Error('Cole somente o código JavaScript. O cabeçalho UserScript é criado automaticamente.');
    }

    const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'automacao';
    const source = [
      '// ==UserScript==',
      '// @name ' + title,
      '// @namespace https://nolvyaone.com.br/',
      '// @version 1.0.0',
      '// @description ' + (description || 'Criado com Nolvya One — Automações Beta'),
      '// @match ' + match,
      '// @grant none',
      '// ==/UserScript==',
      '',
      code,
      ''
    ].join('\n');
    return {source, filename: slug + '.user.js', match};
  }

  function markup() {
    return `
      <div class="auto-app">
        <section class="auto-hero">
          <div class="auto-hero-copy">
            <span class="auto-kicker">NOLVYA ONE · PACIFIC AUTOMATE</span>
            <h1>Automações <span>Beta</span></h1>
            <p>Crie seus próprios scripts para automatizar tarefas em sites autorizados.
               Gere o arquivo e importe diretamente na extensão do Chrome.</p>
            <div class="auto-hero-actions">
              <a class="auto-primary auto-store-link" href="${escapeHTML(STORE_URL)}"
                 target="_blank" rel="noopener noreferrer" aria-label="Abrir Pacific Automate na Chrome Web Store">
                ↗ Usar no Chrome
              </a>
              <span class="auto-hero-pill">✦ Gerador local · sem armazenamento</span>
            </div>
          </div>
          <div class="auto-orb" aria-hidden="true"><span>✦</span><small>MAKE IT FLOW</small></div>
        </section>

        <section class="auto-steps" aria-label="Como funciona">
          <div><b>01</b><span><strong>Escreva</strong><small>Defina o site e o código</small></span></div>
          <div><b>02</b><span><strong>Gere</strong><small>Baixe o arquivo .user.js</small></span></div>
          <div><b>03</b><span><strong>Ative</strong><small>Importe no Pacific Automate</small></span></div>
        </section>

        <section class="auto-editor-section">
          <div class="auto-section-head">
            <div>
              <span class="auto-kicker">EDITOR DE SCRIPTS</span>
              <h2>Crie sua automação</h2>
              <p>Preencha as informações e escreva o JavaScript. Nada é enviado para o servidor.</p>
            </div>
            <span class="auto-local-status">● Somente neste navegador</span>
          </div>
          <form id="auto-editor-form" class="auto-editor">
            <div class="auto-form-grid">
              <label>Nome da automação
                <input name="title" required minlength="3" maxlength="100" autocomplete="off"
                       placeholder="Ex.: Preenchimento automático de formulário">
              </label>
              <label>Site onde funcionará (@match)
                <input name="match" required maxlength="255" autocomplete="off" spellcheck="false"
                       placeholder="https://exemplo.com/*">
              </label>
            </div>
            <label>Descrição <span class="auto-optional">(opcional)</span>
              <input name="description" maxlength="500" autocomplete="off"
                     placeholder="Descreva brevemente o que seu script faz">
            </label>
            <div class="auto-code-head">
              <span><span class="auto-code-dot"></span> JAVASCRIPT</span>
              <small id="auto-size" aria-live="polite">0 KB / 100 KB</small>
            </div>
            <label class="auto-code-label"><span class="auto-sr">Código JavaScript</span>
              <textarea name="code" spellcheck="false" required rows="17" class="auto-code"
                        autocapitalize="off" autocomplete="off" autocorrect="off">${escapeHTML(INITIAL_CODE)}</textarea>
            </label>
            <div id="auto-feedback" role="status" aria-live="polite" hidden></div>
            <div class="auto-editor-foot">
              <p>O código não é executado nem salvo pelo Nolvya. A extensão solicita autorização antes de ativá-lo em um site.</p>
              <div class="auto-editor-actions">
                <button type="button" class="auto-quiet" data-auto-action="clear">Limpar</button>
                <button type="button" class="auto-secondary-button" data-auto-action="copy">Copiar .user.js</button>
                <button type="submit" class="auto-primary">↓ Gerar arquivo .user.js</button>
              </div>
            </div>
          </form>
        </section>
        <footer class="auto-footer">Pacific Automate · Use scripts somente em sites autorizados.</footer>
      </div>`;
  }

  function setFeedback(root, message, isError = false) {
    const el = root.querySelector('#auto-feedback');
    if (!el) return;
    el.hidden = !message;
    el.className = isError ? 'auto-error' : 'auto-message';
    el.textContent = message;
  }

  function sizeLabel(root) {
    const value = root.querySelector('[name="code"]')?.value || '';
    const bytes = new TextEncoder().encode(value).length;
    const target = root.querySelector('#auto-size');
    if (!target) return;
    target.textContent = (bytes / 1024).toFixed(1) + ' KB / 100 KB';
    target.classList.toggle('auto-over-limit', bytes > MAX_CODE_BYTES);
  }

  function readInput(root) {
    const form = root.querySelector('#auto-editor-form');
    if (!form || !form.reportValidity()) return null;
    return Object.fromEntries(new FormData(form).entries());
  }

  function download(file) {
    const url = URL.createObjectURL(new Blob([file.source], {type:'text/javascript;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = file.filename;
    link.style.display = 'none';
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
      // Liberação adiada para permitir ao navegador iniciar o download.
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }

  function render(element) {
    if (!element) return;
    element.innerHTML = markup();
    sizeLabel(element);
    element.querySelector('[name="code"]').addEventListener('input', () => sizeLabel(element));
    element.querySelector('#auto-editor-form').addEventListener('submit', event => {
      event.preventDefault();
      try {
        const data = readInput(element);
        if (!data) return;
        const file = buildUserScript(data);
        download(file);
        setFeedback(element, 'Arquivo ' + file.filename + ' gerado. Importe-o no Pacific Automate para ativar.');
      } catch (error) {
        setFeedback(element, error.message, true);
      }
    });
    const app = element.querySelector('.auto-app');
    app.addEventListener('click', async event => {
      const control = event.target.closest('[data-auto-action]');
      if (!control || !app.contains(control)) return;
      event.preventDefault();
      if (control.dataset.autoAction === 'clear') {
        element.querySelector('#auto-editor-form').reset();
        setFeedback(element, '');
        sizeLabel(element);
        return;
      }
      if (control.dataset.autoAction === 'copy') {
        try {
          const data = readInput(element);
          if (!data) return;
          const file = buildUserScript(data);
          if (!navigator.clipboard?.writeText) throw new Error('Área de transferência indisponível. Use “Gerar arquivo”.');
          await navigator.clipboard.writeText(file.source);
          setFeedback(element, 'Script completo copiado. Você também pode gerar o arquivo .user.js.');
        } catch (error) {
          setFeedback(element, error.message, true);
        }
      }
    });
  }

  window.NolvyaAutomations = Object.freeze({render, buildUserScript, normalizeMatch});
})();

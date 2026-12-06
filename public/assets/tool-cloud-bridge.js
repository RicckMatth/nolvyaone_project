(() => {
  'use strict';

  const match = location.pathname.match(/\/tools\/(wordcraft|deckcraft|designcraft|figcraft|vectorcraft|pdfcraft|materialcraft|gridcraft|lightcraft|grapesjs)\//i);
  if (!match) return;
  const toolSlug = match[1].toLowerCase();
  const TOOL_NAMES = {
    wordcraft: 'Nolvya Docs',
    deckcraft: 'Nolvya Slides',
    designcraft: 'Nolvya Editorial',
    figcraft: 'Nolvya UI',
    vectorcraft: 'Nolvya Vector',
    pdfcraft: 'Nolvya PDF',
    materialcraft: 'Nolvya Surface',
    gridcraft: 'Nolvya Sheets',
    lightcraft: 'Nolvya Photo',
    grapesjs: 'Nolvya Web',
  };
  const toolLabel = TOOL_NAMES[toolSlug] || toolSlug;
  const permanentDocs = toolSlug === 'wordcraft';

  let csrfToken = '';
  let authenticated = true;
  let files = [];
  let quota = { usedBytes: 0, limitBytes: 250 * 1024 * 1024, secondsRemaining: 7 * 86400, justReset: false };
  let panelOpen = false;
  let statusText = 'Nuvem conectada';
  let statusKind = 'ok';
  let statusTimer = null;

  const blobMap = new Map();
  const origCreateObjectURL = URL.createObjectURL.bind(URL);
  const origRevokeObjectURL = URL.revokeObjectURL.bind(URL);
  const origAnchorClick = HTMLAnchorElement.prototype.click;

  URL.createObjectURL = function (obj) {
    const url = origCreateObjectURL(obj);
    if (obj instanceof Blob) {
      blobMap.set(url, obj);
    }
    return url;
  };

  URL.revokeObjectURL = function (url) {
    setTimeout(() => blobMap.delete(url), 4000);
    return origRevokeObjectURL(url);
  };

  HTMLAnchorElement.prototype.click = function (...args) {
    try {
      const href = this.getAttribute('href') || this.href || '';
      const hasDownload = this.hasAttribute('download') || !!this.download;
      if (hasDownload && href.startsWith('blob:') && blobMap.has(href)) {
        const blob = blobMap.get(href);
        const filename = this.download || `${toolSlug}-arquivo`;
        uploadBlob(blob, filename);
      }
    } catch (_) {}
    return origAnchorClick.apply(this, args);
  };

  function setStatus(text, kind = 'ok', autoReset = true) {
    statusText = text;
    statusKind = kind;
    render();
    clearTimeout(statusTimer);
    if (autoReset) {
      statusTimer = setTimeout(() => {
        statusText = authenticated ? `Nuvem (${files.length})` : 'Faça login no Nolvya';
        statusKind = authenticated ? 'ok' : 'warn';
        render();
      }, 3500);
    }
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function refreshList() {
    try {
      const res = await fetch(`/api/tool-files.php?tool=${encodeURIComponent(toolSlug)}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (res.status === 401) {
        authenticated = false;
        files = [];
        setStatus('Entre no Nolvya para salvar', 'warn', false);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Erro ao carregar');
      authenticated = true;
      csrfToken = data.csrf || csrfToken;
      files = Array.isArray(data.files) ? data.files : [];
      if (data.quota) quota = data.quota;
      if (!permanentDocs && quota.justReset) {
        setStatus('Armazenamento semanal reiniciado', 'warn');
        return;
      }
      setStatus(`Nuvem (${files.length})`, 'ok', false);
    } catch (_) {
      setStatus('Nuvem indisponível', 'err', false);
    }
  }

  async function uploadBlob(blob, filename) {
    if (!authenticated) {
      await refreshList();
      if (!authenticated) {
        setStatus('Entre no Nolvya para salvar', 'warn', false);
        return;
      }
    }
    if (!csrfToken) await refreshList();
    if (blob.size > 15 * 1024 * 1024) {
      setStatus('Limite de 15 MB excedido', 'err');
      return;
    }
    setStatus(`Salvando ${filename}...`, 'busy', false);
    try {
      const form = new FormData();
      form.append('tool', toolSlug);
      form.append('filename', filename);
      form.append('mime', blob.type || 'application/octet-stream');
      form.append('file', blob, filename);
      const res = await fetch('/api/tool-files.php', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': csrfToken },
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Falha ao salvar');
      await refreshList();
      setStatus(`Salvo na nuvem: ${data.file.filename}`, 'ok');
    } catch (err) {
      setStatus(err.message || 'Erro ao salvar na nuvem', 'err');
    }
  }

  async function openInApp(fileMeta) {
    setStatus(`Carregando ${fileMeta.filename}...`, 'busy', false);
    try {
      const res = await fetch(`/api/tool-files.php?id=${encodeURIComponent(fileMeta.id)}`, {
        credentials: 'same-origin',
      });
      if (!res.ok) throw new Error('Falha ao baixar arquivo');
      const blob = await res.blob();
      const file = new File([blob], fileMeta.filename, { type: fileMeta.mime || 'application/octet-stream' });
      const dt = new DataTransfer();
      dt.items.add(file);
      const target = document.querySelector('canvas') || document.body;
      const rect = target.getBoundingClientRect();
      const eventInit = {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      };
      target.dispatchEvent(new DragEvent('dragenter', eventInit));
      target.dispatchEvent(new DragEvent('dragover', eventInit));
      target.dispatchEvent(new DragEvent('drop', eventInit));
      panelOpen = false;
      setStatus(`Enviado para ${toolSlug}: ${fileMeta.filename}`, 'ok');
    } catch (err) {
      setStatus(err.message || 'Erro ao abrir arquivo', 'err');
    }
  }

  async function deleteFile(id) {
    if (!csrfToken) await refreshList();
    try {
      const res = await fetch('/api/tool-files.php', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ action: 'delete', id }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Erro ao excluir');
      await refreshList();
      setStatus('Arquivo excluído da nuvem', 'ok');
    } catch (err) {
      setStatus(err.message || 'Erro ao excluir', 'err');
    }
  }

  const host = document.createElement('div');
  host.id = 'nolvya-cloud-widget';
  host.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483647;font-family:Inter,system-ui,-apple-system,sans-serif;';
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    .wrap{display:flex;flex-direction:column;align-items:flex-end;gap:8px;color:#edf3ff;font-size:12px}
    .pill{display:inline-flex;align-items:center;gap:8px;border:1px solid #3c4f73;background:#0e1729ee;backdrop-filter:blur(10px);color:#edf3ff;border-radius:999px;padding:8px 13px;cursor:pointer;font-weight:600;box-shadow:0 10px 30px #0008}
    .pill:hover{border-color:#9c8bff;background:#16223a}
    .dot{width:8px;height:8px;border-radius:50%;background:#48cbd0}
    .pill.busy .dot{background:#e8bb74}
    .pill.err .dot{background:#ff829d}
    .pill.warn .dot{background:#e8bb74}
    .panel{width:min(340px,calc(100vw - 28px));max-height:420px;display:flex;flex-direction:column;border:1px solid #3c4f73;border-radius:14px;background:#0d1626f5;backdrop-filter:blur(14px);box-shadow:0 18px 50px #000a;overflow:hidden}
    .head{display:flex;align-items:center;justify-content:space-between;padding:11px 13px;border-bottom:1px solid #22314d;font-weight:700}
    .head a{color:#a99fff;text-decoration:none;font-size:11px;font-weight:600}
    .actions{padding:10px 13px;border-bottom:1px solid #22314d;display:flex;flex-direction:column;gap:8px}
    .quota-line{font-size:11px;color:#9eb1cf;line-height:1.45}
    .quota-bar{height:5px;border-radius:999px;background:#1b2942;overflow:hidden}
    .quota-fill{height:100%;background:linear-gradient(90deg,#48cbd0,#9c8bff)}
    .btn{border:1px solid #384a6b;background:#16233a;color:#e6eeff;border-radius:8px;padding:7px 10px;cursor:pointer;font-size:11.5px;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
    .btn:hover{border-color:#9c8bff;background:#1e2f4d}
    .btn.primary{background:linear-gradient(135deg,#9c8bff,#6e78f0);color:#090e1c;border-color:#b5aaff;flex:1}
    .list{overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px;max-height:260px}
    .empty{padding:18px 10px;text-align:center;color:#8fa3c4;font-size:11.5px;line-height:1.5}
    .row{display:flex;flex-direction:column;gap:6px;padding:9px 10px;border:1px solid #253552;border-radius:10px;background:#121d31}
    .row-top{display:flex;justify-content:space-between;gap:8px;align-items:center}
    .name{font-weight:650;color:#f1f5ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .meta{color:#8ea2c2;font-size:10.5px;flex:none}
    .row-btns{display:flex;gap:6px}
    .row-btns .btn{padding:4px 8px;font-size:11px}
    .btn.danger{color:#ff9ab0;border-color:#593143}
  `;

  if (permanentDocs) {
    style.textContent += `
      .wrap{color:#e9eee5}.pill,.panel{background:#203329;color:#e9eee5;border-color:#536451}
      .pill:hover,.btn:hover{background:#354b2a;border-color:#c5f36a}.dot{background:#c5f36a}
      .head,.actions{border-color:#536451}.head a{color:#c5f36a}.quota-line,.meta,.empty{color:#c3cfbc}
      .row,.btn{background:#2b4030;color:#e9eee5;border-color:#536451}.name{color:#e9eee5}
      .btn.primary{background:#c5f36a;color:#23351b;border-color:#c5f36a}
    `;
  }
  const container = document.createElement('div');
  container.className = 'wrap';
  shadow.append(style, container);

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function render() {
    container.innerHTML = '';
    if (panelOpen) {
      const panel = document.createElement('div');
      panel.className = 'panel';
      const listHtml = !authenticated
        ? `<div class="empty">Entre na sua conta do Nolvya para sincronizar seus arquivos na nuvem.<br><br><a class="btn primary" href="/login.php" target="_blank" rel="noopener">Entrar no Nolvya</a></div>`
        : files.length === 0
          ? `<div class="empty">Nenhum arquivo salvo na nuvem para <b>${esc(toolLabel)}</b>.<br>Use <b>Salvar/Exportar</b> no app ou envie um arquivo abaixo.</div>`
          : files
              .map(
                (f) => `<div class="row" data-id="${esc(f.id)}">
                  <div class="row-top"><span class="name" title="${esc(f.filename)}">${esc(f.filename)}</span><span class="meta">${formatBytes(f.size)}</span></div>
                  <div class="row-btns">
                    <button class="btn primary" data-act="open">Abrir no app</button>
                    <a class="btn" href="/api/tool-files.php?id=${encodeURIComponent(f.id)}">Baixar</a>
                    <button class="btn danger" data-act="del">Excluir</button>
                  </div>
                </div>`
              )
              .join('');

      const pct = Math.min(100, Math.round((quota.usedBytes * 100) / Math.max(1, quota.limitBytes)));
      const daysLeft = Math.max(0, Math.floor((quota.secondsRemaining || 0) / 86400));
      const hoursLeft = Math.max(0, Math.floor(((quota.secondsRemaining || 0) % 86400) / 3600));
      panel.innerHTML = `
        <div class="head">
          <span>☁ Nolvya Nuvem · ${esc(toolLabel)}</span>
          <a href="/" target="_blank" rel="noopener">Painel Nolvya ↗</a>
        </div>
        ${authenticated ? `<div class="actions">
          ${permanentDocs && quota.persistent ? `<div class="quota-line"><b>${formatBytes(quota.usedBytes)}</b> · Armazenamento permanente, sem cota semanal.</div>` : `<div class="quota-line"><b>${formatBytes(quota.usedBytes)} / 250 MB</b> · Reinicia em ${daysLeft}d ${hoursLeft}h. Baixe o backup antes do reset semanal.</div><div class="quota-bar"><div class="quota-fill" style="width:${pct}%"></div></div>`}
          <div style="display:flex;gap:6px">
            <button class="btn primary" data-act="upload">+ Enviar arquivo</button>
            <a class="btn" href="/api/tool-files.php?action=backup${permanentDocs ? '&amp;tool=wordcraft' : ''}">⬇ Backup .zip</a>
          </div>
        </div>` : ''}
        <div class="list">${listHtml}</div>
      `;

      panel.querySelector('[data-act="upload"]')?.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.addEventListener('change', () => {
          const f = input.files?.[0];
          if (f) uploadBlob(f, f.name);
        });
        input.click();
      });

      panel.querySelectorAll('.row').forEach((row) => {
        const id = row.getAttribute('data-id');
        const meta = files.find((x) => x.id === id);
        if (!meta) return;
        row.querySelector('[data-act="open"]')?.addEventListener('click', () => openInApp(meta));
        row.querySelector('[data-act="del"]')?.addEventListener('click', () => deleteFile(id));
      });

      container.appendChild(panel);
    }

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `pill ${statusKind}`;
    pill.innerHTML = `<span class="dot"></span><span>☁ ${esc(statusText)}</span>`;
    pill.addEventListener('click', () => {
      panelOpen = !panelOpen;
      if (panelOpen) refreshList();
      render();
    });
    container.appendChild(pill);
  }

  function mount() {
    if (!document.body.contains(host)) {
      document.body.appendChild(host);
    }
    refreshList();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();

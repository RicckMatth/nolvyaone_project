(() => {
  'use strict';

  const editor = grapesjs.init({
    container: '#gjs',
    height: 'calc(100vh - 46px)',
    fromElement: true,
    storageManager: {
      type: 'local',
      autosave: true,
      autoload: true,
      stepsBeforeSave: 1,
      options: { local: { key: 'nolvya-web-builder-v1' } },
    },
    plugins: ['gjs-blocks-basic'],
    pluginsOpts: {
      'gjs-blocks-basic': { flexGrid: true },
    },
  });

  function exportHtml() {
    const html = editor.getHtml() || '';
    const css = editor.getCss() || '';
    const doc = `<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Página Nolvya Web</title>\n<style>\n${css}\n</style>\n</head>\n<body>\n${html}\n</body>\n</html>`;
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pagina-nolvya-web.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4500);
  }

  function loadHtmlText(text) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    const styles = Array.from(doc.querySelectorAll('style')).map((s) => s.textContent || '').join('\n');
    const bodyHtml = doc.body ? doc.body.innerHTML : text;
    editor.setComponents(bodyHtml);
    if (styles.trim()) editor.setStyle(styles);
  }

  document.getElementById('nwExportBtn')?.addEventListener('click', exportHtml);
  document.getElementById('nwImportBtn')?.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.html,.htm,text/html';
    input.addEventListener('change', async () => {
      const f = input.files?.[0];
      if (f) loadHtmlText(await f.text());
    });
    input.click();
  });

  document.body.addEventListener('drop', async (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (f && /\.html?$/i.test(f.name)) {
      e.preventDefault();
      loadHtmlText(await f.text());
    }
  });
})();

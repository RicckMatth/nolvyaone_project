(() => {
  'use strict';
  if (!window.__NOLVYA_BOOTSTRAP__ || !window.fetch) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,
    ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const limited = (v, min = 0, max = 100) => Math.max(min, Math.min(max, Number(v) || 0));
  let modal, currentTab = 'pulse', pending = 0, deferredInstall = null;
  const sections = {
    pulse: '◉ Pulse', quests: '✦ Quest', templates: '▦ Templates',
    flows: '↝ Flow', guide: '✧ Brain', connect: '⊙ Connect',
    offline: '◫ Mobile', analytics: '◇ Analytics'
  };
  async function data(action, params = '') {
    const r = await fetch('/api/one-studio.php?action=' + encodeURIComponent(action) + params, {
      credentials: 'same-origin', cache: 'no-store', headers: {'Accept': 'application/json'}
    });
    const payload = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(payload.error || 'Não foi possível carregar os dados.');
    return payload;
  }
  function body(html) { const node = modal?.querySelector('#studio-content'); if (node) node.innerHTML = html; }
  function notify(message) {
    const node = modal?.querySelector('#studio-live');
    if (node) node.textContent = message;
  }
  const tile = (title, value, sub = '') =>
    '<article class="studio-metric"><small>' + esc(title) + '</small><strong>' +
      esc(value) + '</strong><span>' + esc(sub) + '</span></article>';
  const bar = (name, value, total) => {
    const pct = total > 0 ? limited(Math.round(Number(value) * 100 / total)) : 0;
    return '<div class="studio-bar-row"><div><b>' + esc(name) + '</b><span>' + esc(value) +
      ' · ' + pct + '%</span></div><div class="studio-bar"><i style="width:' + pct +
      '%"></i></div></div>';
  };

  // Only harmless layout preferences are stored in localStorage. Never cache workspace data.
  const widgetDefinitions = {
    summary: 'Indicadores principais',
    statuses: 'Etapas das tarefas',
    projects: 'Projetos prioritários',
    goals: 'Metas e progresso',
    universe: 'Universo conectado',
    focus: 'Atenção e bloqueios'
  };
  const widgetIds = Object.keys(widgetDefinitions);
  const profile = window.__NOLVYA_BOOTSTRAP__ || {};
  const layoutKey = 'nolvya:pulse:layout:v2:' + (profile.user?.publicId || 'unknown') +
    ':' + (profile.workspace?.publicId || 'default');
  function readLayout() {
    let candidate;
    try { candidate = JSON.parse(localStorage.getItem(layoutKey) || 'null'); } catch {}
    const order = Array.isArray(candidate?.order)
      ? [...new Set(candidate.order.filter(x => widgetIds.includes(x))), ...widgetIds.filter(x => !candidate.order.includes(x))]
      : [...widgetIds];
    const hidden = Array.isArray(candidate?.hidden)
      ? candidate.hidden.filter(x => widgetIds.includes(x)) : [];
    return {order, hidden};
  }
  let layout = readLayout(), latestOverview = null;
  function saveLayout() {
    try { localStorage.setItem(layoutKey, JSON.stringify(layout)); }
    catch { notify('Preferências não foram salvas neste navegador.'); }
  }
  function renderPulse(o) {
    latestOverview = o;
    const widgets = {
      summary: '<div class="studio-metrics">' +
        tile('Projetos', o.projects, 'Ativos') +
        tile('Tarefas', o.tasks, 'Organizadas') +
        tile('Concluídas', o.done, o.completion + '% de conclusão') +
        tile('Metas', o.goals, o.goalProgress + '% de progresso médio') + '</div>',
      statuses: Object.entries(o.statuses).map(([name, value]) => bar(name, value, o.tasks)).join(''),
      projects: o.projectSummary.length ? '<div class="studio-projects">' +
        o.projectSummary.map(p => '<article><b>' + esc(p.name) + '</b><span>' + p.percentage +
          '% concluído · ' + p.blocked + ' bloqueadas</span></article>').join('') + '</div>' :
        '<p>Crie seu primeiro projeto para preencher esta área.</p>',
      goals: '<div class="studio-metrics">' + tile('Metas', o.goals) +
        tile('Progresso médio', o.goalProgress + '%') + '</div>',
      universe: '<div class="studio-metrics">' + tile('Conexões', o.relationships) +
        tile('Constelações', o.constellations) + tile('Documentos', o.documents) +
        tile('Fluxos', o.flows) + '</div>',
      focus: '<div class="studio-metrics">' +
        tile('Bloqueadas', o.statuses.Blocked || 0, 'Solicitam ação') +
        tile('Em andamento', o.statuses['In Progress'] || 0, 'Em execução') +
        tile('Planejadas', o.statuses.Planned || 0, 'Próximas entregas') + '</div>'
    };
    const visible = layout.order.filter(id => !layout.hidden.includes(id));
    return '<div class="studio-pulse-head"><div><h3>One Pulse <small>Dashboard personalizado</small></h3>' +
      '<p>Reordene arrastando os cartões ou use os botões de movimento. Preferências ficam neste dispositivo.</p></div>' +
      '<button type="button" id="studio-reset-layout">Restaurar layout</button></div>' +
      '<div class="studio-widget-chooser" aria-label="Exibir ou ocultar cartões">' +
      widgetIds.map(id => '<label><input type="checkbox" data-widget-toggle="' + id + '"' +
        (layout.hidden.includes(id) ? '' : ' checked') + '> ' + esc(widgetDefinitions[id]) + '</label>').join('') + '</div>' +
      (visible.length ? '<div class="studio-widget-grid">' +
        visible.map((id, index) => '<section class="studio-widget" data-widget="' + id +
          '" draggable="true" tabindex="0" aria-label="' + esc(widgetDefinitions[id]) +
          ', cartão ' + (index + 1) + ' de ' + visible.length +
          '. Use mover para cima ou para baixo para reorganizar."><header><h4>' +
          esc(widgetDefinitions[id]) + '</h4><div class="studio-widget-actions">' +
          '<button type="button" data-layout-move="' + id + ':-1" aria-label="Mover ' +
          esc(widgetDefinitions[id]) + ' para cima"' + (index === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" data-layout-move="' + id + ':1" aria-label="Mover ' +
          esc(widgetDefinitions[id]) + ' para baixo"' + (index === visible.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" data-layout-hide="' + id + '" aria-label="Ocultar ' +
          esc(widgetDefinitions[id]) + '">×</button></div></header>' +
          '<div class="studio-widget-body">' + widgets[id] + '</div></section>').join('') +
        '</div>' : '<p>Selecione ao menos um cartão acima para visualizar o dashboard.</p>') +
      '<p class="studio-note">O layout é independente por conta e workspace, neste navegador. Indicadores são sempre carregados do servidor.</p>';
  }
  function redrawPulse(focusId) {
    if (!latestOverview) return;
    body(renderPulse(latestOverview));
    bindPulse();
    if (focusId) modal.querySelector('[data-widget="' + focusId + '"]')?.focus();
  }
  function movePulse(id, direction) {
    const visible = layout.order.filter(x => !layout.hidden.includes(x));
    const index = visible.indexOf(id), next = index + direction;
    if (next < 0 || next >= visible.length) return;
    const original = layout.order.indexOf(id), neighbor = layout.order.indexOf(visible[next]);
    [layout.order[original], layout.order[neighbor]] = [layout.order[neighbor], layout.order[original]];
    saveLayout(); redrawPulse(id);
  }
  function bindPulse() {
    modal.querySelector('#studio-reset-layout')?.addEventListener('click', () => {
      layout = {order:[...widgetIds],hidden:[]}; saveLayout(); redrawPulse();
    });
    modal.querySelectorAll('[data-widget-toggle]').forEach(input =>
      input.addEventListener('change', () => {
        const id = input.dataset.widgetToggle;
        layout.hidden = input.checked ? layout.hidden.filter(x => x !== id) :
          [...layout.hidden.filter(x => x !== id), id];
        saveLayout(); redrawPulse();
      }));
    modal.querySelectorAll('[data-layout-hide]').forEach(button =>
      button.addEventListener('click', () => {
        layout.hidden.push(button.dataset.layoutHide); saveLayout(); redrawPulse();
      }));
    modal.querySelectorAll('[data-layout-move]').forEach(button =>
      button.addEventListener('click', () => {
        const [id, move] = button.dataset.layoutMove.split(':');
        movePulse(id, Number(move));
      }));
    let dragged = null;
    modal.querySelectorAll('.studio-widget').forEach(item => {
      item.addEventListener('dragstart', e => {
        dragged = item.dataset.widget; e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragged);
      });
      item.addEventListener('dragover', e => {e.preventDefault(); e.dataTransfer.dropEffect = 'move';});
      item.addEventListener('drop', e => {
        e.preventDefault();
        const target = item.dataset.widget;
        if (!dragged || !widgetIds.includes(dragged) || dragged === target) return;
        layout.order.splice(layout.order.indexOf(dragged), 1);
        layout.order.splice(layout.order.indexOf(target), 0, dragged);
        saveLayout(); redrawPulse(dragged); dragged = null;
      });
      item.addEventListener('dragend', () => {dragged = null;});
      item.addEventListener('keydown', e => {
        if (!e.altKey || !['ArrowUp','ArrowDown'].includes(e.key)) return;
        e.preventDefault(); movePulse(item.dataset.widget, e.key === 'ArrowUp' ? -1 : 1);
      });
    });
  }

  function shell() {
    if (modal) return;
    modal = document.createElement('dialog');
    modal.className = 'studio-dialog';
    modal.setAttribute('aria-label', 'One Studio');
    modal.innerHTML = '<header class="studio-head"><div><small>✦ NOLVYA ONE</small><h2>One Studio</h2>' +
      '<p>Seu universo em uma central inteligente.</p></div>' +
      '<button class="studio-close" type="button" aria-label="Fechar One Studio">✕</button></header>' +
      '<nav class="studio-tabs" aria-label="Seções do One Studio"></nav>' +
      '<div id="studio-content" class="studio-content" aria-live="polite"></div>' +
      '<p class="studio-live" id="studio-live" role="status" aria-live="polite"></p>';
    document.body.append(modal);
    modal.querySelector('.studio-close').addEventListener('click', () => modal.close());
    const nav = modal.querySelector('.studio-tabs');
    for (const [id, title] of Object.entries(sections)) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.tab = id; button.textContent = title;
      button.addEventListener('click', () => show(id));
      nav.append(button);
    }
    modal.addEventListener('close', () => {pending++; notify('');});
  }
  async function open() {
    shell(); if (!modal.open) modal.showModal(); await show(currentTab);
  }
  function menu() {
    const nav = document.querySelector('#sidebar .nav');
    if (nav && !nav.querySelector('.studio-nav')) {
      const link = document.createElement('a');
      link.href = '#one-studio'; link.className = 'studio-nav';
      link.textContent = '✦ One Studio';
      link.addEventListener('click', ev => {ev.preventDefault(); open();});
      nav.append(link);
    }
    const header = document.querySelector('.topbar .row:last-child');
    if (header && !header.querySelector('.studio-mobile')) {
      const button = document.createElement('button');
      button.className = 'studio-mobile'; button.type = 'button';
      button.textContent = '✦'; button.title = 'Abrir One Studio';
      button.setAttribute('aria-label', 'Abrir One Studio');
      button.addEventListener('click', open);
      header.prepend(button);
    }
  }
  async function show(tab) {
    if (!Object.hasOwn(sections, tab)) return;
    currentTab = tab; const request = ++pending;
    modal.querySelectorAll('.studio-tabs button').forEach(b => {
      b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false');
    });
    body('<p class="studio-loading">Carregando dados salvos…</p>'); notify('');
    try {
      let html = '';
      if (tab === 'pulse') {
        const overview = (await data('overview')).overview;
        html = renderPulse(overview);
      } else if (tab === 'quests') {
        const q = (await data('quests')).quests;
        html = '<h3>One Quest <small>Progresso real</small></h3><p>' +
          q.earned + ' de ' + q.total + ' conquistas concluídas. O nível Orbit é liberado com três marcos principais.</p>' +
          '<div class="studio-quest-progress"><span style="width:' + limited(q.orbitProgress * 100 / 3) +
          '%"></span></div><p>' + (q.orbitUnlocked ? '✓ Orbit desbloqueado pelas conquistas.' :
          'Faltam ' + (3 - q.orbitProgress) + ' marcos para Orbit.') + '</p>' +
          '<div class="studio-quests">' + q.milestones.map(x => '<article class="' + (x.done ? 'earned' : '') +
          '"><span>' + (x.done ? '✓' : '○') + '</span>' + esc(x.title) + '</article>').join('') +
          '</div><p class="studio-note">As conquistas não desbloqueiam o One Premium de R$ 25/mês, restrito a convidados.</p>';
      } else if (tab === 'templates') {
        const catalog = (await data('templates')).templates;
        html = '<h3>One Templates <small>Biblioteca utilizável</small></h3>' +
          '<p>Baixe modelos CSV e importe no editor de planilhas do Nolvya. O modelo não modifica o seu workspace automaticamente.</p>' +
          '<div class="studio-templates">' + catalog.map(t => '<article><b>' + esc(t.name) +
          '</b><p>' + esc(t.description) + '</p><button type="button" data-template="' + esc(t.id) +
          '">Baixar modelo CSV</button></article>').join('') + '</div>';
      } else if (tab === 'flows') {
        const f = (await data('flows')).flowPreview;
        html = '<h3>One Flow <small>Simulador seguro</small></h3><p>' + f.configuredFlows +
          ' fluxos já registrados no workspace. Estas sugestões são simuladas; nenhuma ação será executada.</p>' +
          '<div class="studio-templates">' + f.suggestions.map(s => '<article><b>' +
          esc(s.description) + '</b><p>' + esc(s.trigger) + ' → ' + esc(s.action) + '</p><small>' +
          s.matches + ' correspondências no estado atual</small></article>').join('') +
          (f.suggestions.length ? '' : '<p>Sem gatilhos correspondentes no momento.</p>') + '</div>';
      } else if (tab === 'guide') {
        const g = (await data('guide')).guidance;
        html = '<h3>One Brain <small>Orientação contextual</small></h3><p>' + esc(g.summary) +
          '</p><div class="studio-guidance">' + g.tips.map((tip, i) => '<article><span>' +
          (i + 1) + '</span><p>' + esc(tip) + '</p></article>').join('') +
          '</div><p class="studio-note">Nesta etapa, as sugestões são baseadas em regras locais e em dados salvos. Ainda não há IA generativa nem transmissão a um provedor externo.</p>';
      } else if (tab === 'analytics') {
        const a = await data('analytics');
        html = '<h3>One Analytics <small>Exclusivo Premium</small></h3>' +
          '<div class="studio-metrics">' + tile('Conclusão', a.insights.completionRate + '%') +
          tile('Pendentes', a.insights.unfinishedTasks) + tile('Bloqueadas', a.insights.blockedTasks) +
          tile('Projetos', a.overview.projects) + '</div><p>' + esc(a.insights.recommendation) +
          '</p><h4>Projetos com bloqueios</h4>' + (a.insights.projectsAtRisk.map(p =>
          '<p>' + esc(p.name) + ' · ' + p.blocked + ' tarefas bloqueadas</p>').join('') || '<p>Nenhum bloqueio detectado.</p>');
      } else if (tab === 'connect') {
        html = '<h3>One Connect <small>Integrações planejadas</small></h3>' +
          '<p>Calendário, webhooks e serviços externos precisarão de autorização e controle de permissões.</p>' +
          '<div class="studio-templates">' + ['Google Calendar', 'Webhooks assinados', 'Calendários iCal'].map(x =>
          '<article><b>' + esc(x) + '</b><p>Integração ainda não habilitada.</p>' +
          '<button disabled type="button">Em preparação</button></article>').join('') +
          '</div><p class="studio-note">Nenhum dado é enviado a terceiros nesta tela.</p>';
      } else if (tab === 'offline') {
        const enabled = !!('serviceWorker' in navigator);
        html = '<h3>One Mobile <small>Base instalável</small></h3>' +
          '<p>O Nolvya pode usar uma janela em tela cheia quando o navegador permitir a instalação.</p>' +
          '<div class="studio-templates"><article><b>Status do dispositivo</b><p>' +
          (enabled ? 'Suporte a Service Worker disponível.' : 'Instalação indisponível neste navegador.') +
          '</p><button id="studio-install" type="button"' + (deferredInstall ? '' : ' disabled') +
          '>Instalar aplicativo</button></article></div>' +
          '<p class="studio-note">Offline de segurança: se a rede cair, uma tela informativa será exibida. Não salvamos dados privados em cache e a edição offline sincronizada ainda não está ativa.</p>';
      }
      if (request !== pending || !modal.open) return;
      body(html);
      if (tab === 'pulse') bindPulse();
      if (tab === 'templates') modal.querySelectorAll('[data-template]').forEach(button =>
        button.addEventListener('click', () => download(button)));
      if (tab === 'offline') modal.querySelector('#studio-install')?.addEventListener('click', install);
    } catch (err) {
      if (request !== pending || !modal.open) return;
      body('<div class="studio-error"><p>' + esc(err.message) + '</p>' +
        '<button id="studio-retry" type="button">Tentar novamente</button></div>');
      modal.querySelector('#studio-retry')?.addEventListener('click', () => show(tab));
    }
  }
  async function download(button) {
    const id = button.dataset.template;
    if (!/^[a-z]{1,20}$/.test(id)) return;
    button.disabled = true;
    try {
      const response = await fetch('/api/one-studio.php?action=template&id=' + id, {
        credentials:'same-origin', cache:'no-store'
      });
      if (!response.ok) throw Error('Não foi possível baixar o modelo.');
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement('a');
      a.href = url; a.download = 'nolvya-modelo-' + id + '.csv'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify('Modelo baixado. Importe o CSV em sua planilha.');
    } catch (e) {notify(e.message);} finally {button.disabled = false;}
  }
  async function install() {
    if (!deferredInstall) return;
    const event = deferredInstall;
    deferredInstall = null;
    await event.prompt();
    notify('Confira a confirmação de instalação do seu navegador.');
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferredInstall = event;
    const button = modal?.querySelector('#studio-install');
    if (button) button.disabled = false;
  });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js', {scope: '/'})
        .catch(() => { /* installation is optional; app works online without SW */ });
    });
  }
  const shellObserver = new MutationObserver(() => menu());
  const sidebar = document.querySelector('#sidebar');
  if (sidebar) shellObserver.observe(sidebar, {childList:true});
  menu();
})();

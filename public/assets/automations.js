/* Nolvya One — Automações Beta. Não executa scripts de usuários. */
(() => {
  'use strict';
  const API = '/api/automations.php';
  const INSTALL_URL = 'https://github.com/RicckMatth/pacific-monkey/archive/refs/heads/main.zip';
  const GITHUB_URL = 'https://github.com/RicckMatth/pacific-monkey';
  const TEMPLATE = [
    "(() => {",
    "  'use strict';",
    "  // O código será executado apenas no domínio autorizado,",
    "  // depois de importado e ativado manualmente na extensão.",
    "  console.info('Automação Nolvya carregada');",
    "})();"
  ].join('\n');
  const state = {tab: 'explore', data: null, error: '', info: '', busy: false,
    detail: null, review: null, search: ''};
  let host = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const statusNames = {draft:'Rascunho', pending:'Aguardando revisão',
    approved:'Publicada', rejected:'Rejeitada'};
  const dateLabel = s => s ? new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') ? '' : 'Z'))
    .toLocaleDateString('pt-BR') : '—';
  const button = (name, action, id='', cls='') =>
    '<button type="button" class="' + cls + '" data-auto-action="' + action +
    '"' + (id ? ' data-id="' + esc(id) + '"' : '') + '>' + esc(name) + '</button>';

  async function request(action='list', payload=null) {
    const url = payload ? API : API + '?action=' + encodeURIComponent(action);
    const opt = payload
      ? {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json',
         'X-CSRF-Token':window.__NOLVYA_BOOTSTRAP__?.csrf || ''},
         body:JSON.stringify({action, ...payload})}
      : {credentials:'same-origin'};
    const response = await fetch(url, opt);
    let result;
    try { result = await response.json(); } catch { throw Error('Não foi possível ler a resposta do servidor.'); }
    if (!response.ok || result.ok === false || result.error) {
      throw Error(result.message || result.error || 'Não foi possível concluir a operação.');
    }
    return result;
  }
  async function detail(id) {
    const response = await fetch(API+'?action=detail&id='+encodeURIComponent(id), {credentials:'same-origin'});
    const data = await response.json();
    if (!response.ok || !data.ok) throw Error(data.message || data.error || 'Não foi possível abrir a automação.');
    return data.item;
  }
  async function load() {
    state.error = '';
    try { state.data = await request(); } catch(e) { state.error = e.message; }
    paint();
  }
  function hero() {
    return '<section class="auto-hero">' +
      '<div class="auto-hero-copy"><span class="auto-kicker">NOLVYA ONE / COMUNIDADE</span>' +
      '<h1>Automações <span>Beta</span></h1>' +
      '<p>Crie automações personalizadas, compartilhe ideias e explore scripts revisados para o Pacific Automate.</p>' +
      '<div class="auto-hero-actions"><a class="auto-primary" href="' + INSTALL_URL +
      '" target="_blank" rel="noopener noreferrer">↓ Baixar Pacific Automate</a>' +
      '<a class="auto-secondary" href="' + GITHUB_URL +
      '" target="_blank" rel="noopener noreferrer">Documentação da extensão ↗</a></div>' +
      '</div><div class="auto-orb" aria-hidden="true"><span>✦</span><small>FLOW / BETA</small></div></section>' +
      '<section class="auto-setup"><strong>Como instalar e usar</strong><span>1. Baixe o ZIP e extraia</span>' +
      '<span>2. Abra chrome://extensions e escolha “Carregar sem compactação”</span>' +
      '<span>3. Ative “Permitir scripts do usuário” na extensão</span>' +
      '<span>4. Importe o arquivo .user.js baixado e ative-o no domínio autorizado</span></section>' +
      '<p class="auto-disclaimer">O nome atual do pacote no GitHub ainda é Pacific Monkey. A aprovação de um script não o torna isento de riscos. Scripts nunca são executados dentro do Nolvya.</p>';
  }
  function tabs() {
    const items = [['explore','Explorar'],['mine','Minhas automações'],['editor','Criar automação']];
    if (state.data?.admin) items.push(['review','Revisão ('+(state.data.queue?.length||0)+')']);
    return '<nav class="auto-tabs" aria-label="Seções de automações">' +
      items.map(([id,label])=>button(label,'tab:'+id,'',state.tab===id?'selected':'')).join('') + '</nav>';
  }
  function card(item, mode) {
    const my = mode==='mine', pending = mode==='review';
    return '<article class="auto-card"><div class="auto-card-top">' +
      '<div class="auto-card-icon">⌘</div><span class="auto-badge ' + esc(item.status || 'approved') + '">' +
      esc(statusNames[item.status] || (pending ? 'Em análise' : 'Aprovada')) + '</span></div>' +
      '<h3>' + esc(item.title) + '</h3><p>' + esc(item.description || 'Sem descrição.') + '</p>' +
      '<div class="auto-meta"><span>◎ ' + esc(item.match) + '</span>' +
      '<span>' + esc(my ? 'Atualizada ' + dateLabel(item.updated_at) : 'Por ' + (item.author || 'Você')) + '</span></div>' +
      (my && item.review_notes ? '<p class="auto-feedback">Parecer: ' + esc(item.review_notes) + '</p>' : '') +
      '<div class="auto-card-actions">' +
      (pending ? button('Analisar código','inspect',item.id) :
        my ? button('Editar','edit',item.id) +
          ((item.status==='draft' || item.status==='rejected') ? button('Enviar para revisão','submit',item.id,'primary') : '') +
          button('Baixar .user.js','download',item.id) :
          button('Ver detalhes','inspect',item.id) + button('Baixar .user.js','download',item.id,'primary')) +
      '</div></article>';
  }
  function explore() {
    const catalog = state.data?.catalog || [];
    const filtered = catalog.filter(x => [x.title,x.description,x.match,x.author]
      .join(' ').toLocaleLowerCase().includes(state.search.toLocaleLowerCase()));
    return '<div class="auto-section-head"><div><h2>Biblioteca da comunidade</h2>' +
      '<p>Somente automações aprovadas por um administrador.</p></div>' +
      '<label class="auto-search"><span class="auto-sr">Pesquisar automações</span>' +
      '<input type="search" id="auto-search" placeholder="Buscar por título, site ou autor..." value="' + esc(state.search) + '"></label></div>' +
      (filtered.length ? '<div class="auto-grid">'+filtered.map(x=>card(x,'catalog')).join('')+'</div>' :
        '<div class="auto-empty"><strong>Nenhuma automação encontrada</strong><p>Seja o primeiro a enviar uma automação para análise.</p></div>');
  }
  function mine() {
    const items = state.data?.mine || [];
    return '<div class="auto-section-head"><div><h2>Suas automações</h2>' +
      '<p>Edite rascunhos, acompanhe avaliações e baixe seus scripts.</p></div>' +
      button('+ Nova automação','new','','primary')+'</div>' +
      (items.length ? '<div class="auto-grid">'+items.map(x=>card(x,'mine')).join('')+'</div>' :
        '<div class="auto-empty"><strong>Você ainda não criou automações.</strong><p>Comece pelo editor.</p>' +
        button('Criar minha primeira automação','new','','primary')+'</div>');
  }
  function editor() {
    const d = state.detail?.canEdit ? state.detail : null;
    return '<div class="auto-section-head"><div><h2>' + (d ? 'Editar automação' : 'Editor manual') + '</h2>' +
      '<p>Escreva o JavaScript. O Nolvya monta o cabeçalho UserScript automaticamente.</p></div>' +
      (d ? button('Novo rascunho','new') : '') + '</div>' +
      '<form id="auto-editor-form" class="auto-editor"><div class="auto-form-grid">' +
      '<label>Nome da automação<input required maxlength="120" minlength="3" name="title" placeholder="Ex.: Destacar campos importantes" value="'+esc(d?.title||'')+'"></label>' +
      '<label>Domínio autorizado (@match)<input required maxlength="255" name="match" placeholder="https://exemplo.com/*" value="'+esc(d?.match||'')+'"></label></div>' +
      '<label>Descrição<textarea name="description" rows="2" maxlength="1000" placeholder="O que esta automação faz?">'+esc(d?.description||'')+'</textarea></label>' +
      '<div class="auto-code-head"><span>JAVASCRIPT · .USER.JS</span><small>Até 100 KB de código · Sem execução nesta página</small></div>' +
      '<label class="auto-code-label"><span class="auto-sr">Código da automação</span>' +
      '<textarea name="code" spellcheck="false" required rows="17" class="auto-code">'+esc(d?.code||TEMPLATE)+'</textarea></label>' +
      '<div class="auto-editor-foot"><p>Ao alterar uma automação já publicada, ela volta para rascunho e sai da biblioteca até uma nova aprovação.</p>' +
      '<button type="submit" class="auto-primary">' + (d ? 'Salvar nova revisão' : 'Salvar rascunho') + '</button></div></form>';
  }
  function review() {
    if (!state.data?.admin) return '<p>Acesso restrito aos administradores.</p>';
    const q = state.data.queue || [];
    return '<div class="auto-section-head"><div><h2>Fila de moderação</h2>' +
      '<p>Confira o código completo e o domínio antes de publicar. Sua própria automação não pode ser autoaprovada.</p></div></div>' +
      (q.length ? '<div class="auto-grid">'+q.map(x=>card(x,'review')).join('')+'</div>' :
        '<div class="auto-empty"><strong>Tudo em dia.</strong><p>Não há publicações pendentes.</p></div>');
  }
  function inspected() {
    const d = state.review;
    if (!d) return '';
    const canReview = state.data?.admin && d.status==='pending';
    return '<section class="auto-inspect"><div class="auto-section-head"><div><span class="auto-kicker">PRÉVIA DO CÓDIGO</span>' +
      '<h2>'+esc(d.title)+'</h2><p>'+esc(d.description)+'</p></div>'+button('Fechar','close-inspect')+'</div>' +
      '<p class="auto-meta">Domínio: '+esc(d.match)+' · Revisão '+esc(d.revision)+'</p>' +
      '<pre class="auto-source"><code>'+esc(d.code)+'</code></pre>' +
      '<p>Este código pode acessar o conteúdo do domínio indicado quando for ativado pelo usuário. Revise operações de rede, leitura de formulários e manipulação de dados.</p>' +
      (canReview ? '<label class="auto-review-note">Parecer do administrador<textarea id="auto-review-notes" rows="3" maxlength="1000" placeholder="Descreva os motivos da aprovação ou rejeição..."></textarea></label>' +
        '<div class="auto-review-buttons">'+button('Rejeitar e devolver','reject',d.id) +
        button('Aprovar e publicar','approve',d.id,'primary')+'</div>' :
        '<div class="auto-review-buttons">'+button('Baixar .user.js','download',d.id)+'</div>') +
      '</section>';
  }
  function paint() {
    if (!host) return;
    host.innerHTML = '<div class="auto-app">' + hero() +
      (state.info ? '<div class="auto-message" role="status">'+esc(state.info)+'</div>' : '') +
      (state.error ? '<div class="auto-error" role="alert">'+esc(state.error)+'</div>' : '') +
      tabs() + (state.review ? inspected() : !state.data && !state.error ?
        '<div class="auto-empty">Carregando biblioteca…</div>' :
        state.tab==='explore'?explore():state.tab==='mine'?mine():
        state.tab==='editor'?editor():review()) +
      '<footer class="auto-footer">Nolvya One · Pacific Automate · Comunidade em fase beta</footer></div>';
  }
  async function perform(fn) {
    if (state.busy) return;
    state.busy=true;
    state.error='';state.info='';
    try { await fn(); } catch(e) {state.error=e.message||String(e);}
    finally {state.busy=false;paint();}
  }
  function download(id) {
    window.location.href=API+'?action=download&id='+encodeURIComponent(id);
  }
  async function handle(action,id) {
    if (action.startsWith('tab:')) {
      state.review=null;state.tab=action.slice(4);state.info='';state.error='';
      if (state.tab==='editor') state.detail=null;
      paint();return;
    }
    if (action==='new') {
      state.detail=null;state.review=null;state.tab='editor';paint();return;
    }
    if (action==='close-inspect') {state.review=null;paint();return;}
    if (action==='download') {download(id);return;}
    if (action==='edit') return perform(async()=>{
      const d=await detail(id);
      if (!d.canEdit) throw Error('Somente o autor pode editar.');
      state.detail=d;state.review=null;state.tab='editor';});
    if (action==='inspect') return perform(async()=>{state.review=await detail(id);});
    if (action==='submit') return perform(async()=>{
      const item=(state.data.mine||[]).find(x=>x.id===id);
      if (!item) throw Error('Automação não encontrada.');
      if (!confirm('Enviar “'+item.title+'” à análise do administrador?')) return;
      await request('submit',{id,revision:Number(item.revision)});
      state.info='Automação enviada para revisão. Ela não está pública.';
      state.data=await request();});
    if (action==='approve' || action==='reject') return perform(async()=>{
      const d=state.review;
      if (!d) throw Error('Automação não selecionada.');
      const notes=host.querySelector('#auto-review-notes')?.value || '';
      const decision=action==='approve'?'approved':'rejected';
      if (decision==='rejected' && notes.trim().length<10) throw Error('Escreva um motivo de pelo menos 10 caracteres.');
      if (!confirm(decision==='approved'?'Publicar este código para todos os usuários?':'Devolver esta automação para correção?')) return;
      await request('review',{id:d.id,revision:Number(d.revision),decision,notes});
      state.review=null;
      state.info=decision==='approved'?'Automação aprovada e publicada.':'Automação rejeitada; autor notificado pelo parecer na área de automações.';
      state.data=await request();});
  }
  function render(element) {
    host=element;
    if (host.dataset.automationsBound!=='1') {
      host.dataset.automationsBound='1';
      host.addEventListener('click', event=>{
        const el=event.target.closest('[data-auto-action]');
        if (!el || !host.contains(el)) return;
        event.preventDefault();
        handle(el.dataset.autoAction,el.dataset.id||'');
      });
      host.addEventListener('submit', event=>{
        const form=event.target.closest('#auto-editor-form');
        if (!form) return;
        event.preventDefault();
        if (!form.reportValidity()) return;
        const input=Object.fromEntries(new FormData(form).entries());
        if (state.detail?.canEdit) {
          input.id=state.detail.id;
          input.revision=Number(state.detail.revision);
        }
        perform(async()=>{
          const result=await request('save',input);
          state.detail=result.item;
          state.info='Rascunho salvo. A publicação depende de aprovação administrativa.';
          state.data=await request();});
      });
      host.addEventListener('input',event=>{
        if(event.target.id==='auto-search'){
          state.search=event.target.value;
          const cursor=event.target.selectionStart;
          paint();
          const e=host.querySelector('#auto-search');
          if(e){e.focus();e.setSelectionRange(cursor,cursor);}
        }
      });
    }
    state.review=null;state.detail=null;state.tab='explore';state.error='';state.info='';
    state.data=null;paint();load();
  }
  window.NolvyaAutomations = Object.freeze({render});
})();

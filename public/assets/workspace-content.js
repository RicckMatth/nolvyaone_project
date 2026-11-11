(() => {
  'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const names={heading:'Título',text:'Texto',callout:'Destaque',checklist:'Lista',links:'Link',image:'Imagem',divider:'Divisor'};
  const $=s=>document.querySelector(s);
  let module,api,editing=false,draft=[],layout='document',version;
  function block(item){
    const text=esc(item.text);
    if(item.type==='divider')return '<hr>';
    if(item.type==='heading')return `<h2>${text}</h2>`;
    if(item.type==='callout')return `<aside class="workspace-callout">${text}</aside>`;
    if(item.type==='checklist')return `<ul>${item.text.split('\n').filter(Boolean).map(line=>`<li>${esc(line)}</li>`).join('')}</ul>`;
    if(item.type==='links')return item.url?`<a class="workspace-link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${text||esc(item.url)} ↗</a>`:'<p>Link sem endereço</p>';
    if(item.type==='image')return item.url?`<figure><img src="${esc(item.url)}" alt="${text}" loading="lazy" referrerpolicy="no-referrer"><figcaption>${text}</figcaption></figure>`:'';
    return `<p>${text}</p>`;
  }
  let bentoPreview=false;
  function render(current,bridge){
    if(module?.id!==current.id){editing=false;bentoPreview=false;}
    module=current;api=bridge;
    if(!api.can(module,'edit')){editing=false;bentoPreview=false;}
    if(module.template==='chat'){chat();return;}
    if(!editing){draft=structuredClone(module.blocks??(module.content?[{type:'text',text:module.content,url:''}]:[]));layout=module.layout||'document';if(!draft.length&&layout==='document')layout='bento';version=api.data().version;}
    panelRender();
  }
  function newWidget(type){
   const b={type,text:'',url:'',colSpan:type==='callout'||type==='heading'||type==='divider'?12:6,tone:'purple'};
   if(type==='kpi')Object.assign(b,{title:'Novo indicador',value:'—',subtitle:'Indicador preenchido manualmente',colSpan:4});
   if(type==='table')Object.assign(b,{title:'Tabela',columns:['Item','Status'],rows:[['','']],tone:'indigo'});
   if(type==='shortcuts')Object.assign(b,{title:'Atalhos',links:[{label:'Abrir aba',moduleId:''}],tone:'emerald'});
   if(type==='code')Object.assign(b,{title:'Código',tone:'cyan'});
   if(type==='checklist')Object.assign(b,{items:[{text:'Nova tarefa',done:false}],tone:'rose'});
   return b;
  }
  function panelWidget(b,i){
   const edit=editing&&!bentoPreview,span=[4,6,12].includes(b.colSpan)?b.colSpan:6;
   const color=['purple','cyan','emerald','amber','indigo','rose'].includes(b.tone)?b.tone:'purple';
   const input=(key,value,area=false)=>area?`<textarea data-bento-field="${key}" data-index="${i}" rows="3" maxlength="10000">${esc(value||'')}</textarea>`:`<input data-bento-field="${key}" data-index="${i}" maxlength="500" value="${esc(value||'')}">`;
   let body='';
   if(b.type==='kpi')body=`<small>INDICADOR MANUAL</small>${edit?input('title',b.title):`<h3>${esc(b.title)}</h3>`}${edit?input('value',b.value):`<strong class="nb-kpi-value">${esc(b.value)}</strong>`}${edit?input('subtitle',b.subtitle):`<p>${esc(b.subtitle)}</p>`}`;
   else if(b.type==='table'){
    const cols=b.columns||['Item'],rows=b.rows||[];
    body=`<div class="nb-card-heading">${edit?input('title',b.title):`<h3>${esc(b.title)}</h3>`}</div><div class="nb-table"><table><thead><tr>${cols.map((c,j)=>`<th>${edit?`<input data-bento-col="${j}" data-index="${i}" value="${esc(c)}" maxlength="80">`:esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,j)=>`<tr>${cols.map((_,k)=>`<td>${edit?`<input data-bento-cell="${j}:${k}" data-index="${i}" maxlength="250" value="${esc(r[k]||'')}">`:esc(r[k]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${edit?`<div class="nb-inline-actions"><button data-bento="row" data-index="${i}" type="button">+ Adicionar linha</button><button data-bento="column" data-index="${i}" type="button">+ Adicionar coluna</button></div>`:''}`;
   }else if(b.type==='shortcuts'){
    const options=(api.data().modules||[]).filter(m=>m.id!==module.id&&m.status==='published'&&api.can(m));
    body=`${edit?input('title',b.title):`<h3>${esc(b.title)}</h3>`}${(b.links||[]).map((l,j)=>edit?`<div class="nb-shortcut-edit"><input data-bento-label="${j}" data-index="${i}" maxlength="100" value="${esc(l.label)}"><select data-bento-dest="${j}" data-index="${i}"><option value="">Selecione uma aba</option>${options.map(m=>`<option value="${esc(m.id)}" ${l.moduleId===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select></div>`:(options.some(m=>m.id===l.moduleId)?`<button type="button" data-enterprise="open" data-id="${esc(l.moduleId)}">${esc(l.label||'Abrir aba')} ↗</button>`:'')).join('')}${edit?`<button type="button" data-bento="link" data-index="${i}">+ Atalho</button>`:''}`;
   }else if(b.type==='checklist'){
    const tasks=b.items?.length?b.items:(b.text||'').split('\n').filter(Boolean).map(text=>({text,done:false}));
    body=`<h3>Checklist</h3>${tasks.map((t,j)=>`<label class="nb-task"><input type="checkbox" data-bento-check="${j}" data-index="${i}" ${t.done?'checked':''} ${edit?'':'disabled'}>${edit?`<input data-bento-item="${j}" data-index="${i}" maxlength="500" value="${esc(t.text)}">`:`<span>${esc(t.text)}</span>`}</label>`).join('')}${edit?`<button type="button" data-bento="task" data-index="${i}">+ Tarefa</button>`:''}`;
   }else if(b.type==='code')body=`${edit?input('title',b.title):`<h3>${esc(b.title)}</h3>`}${edit?input('text',b.text,true):`<pre><code>${esc(b.text)}</code></pre>`}`;
   else if(b.type==='heading')body=edit?input('text',b.text):`<h2>${esc(b.text)}</h2>`;
   else if(b.type==='divider')body='<hr>';
   else if(b.type==='links'||b.type==='image')body=edit?`<label>Texto/legenda${input('text',b.text)}</label><label>URL HTTPS<input type="url" data-bento-field="url" data-index="${i}" value="${esc(b.url||'')}"></label>`:block(b);
   else body=edit?input('text',b.text,true):block(b);
   const bar=edit?`<div class="nb-tools">
     <div class="nb-tools-head"><span class="nb-type-label">${esc({heading:'Título',text:'Texto',callout:'Destaque',checklist:'Checklist',links:'Link',image:'Imagem',divider:'Divisor',kpi:'Indicador KPI',table:'Tabela',shortcuts:'Atalhos',code:'Código'}[b.type]||'Bloco')}</span>
       <div class="nb-order-controls" role="group" aria-label="Mover ou remover bloco">
         <button type="button" data-workspace="up" data-index="${i}" title="Mover para cima" aria-label="Mover para cima" ${i===0?'disabled':''}>↑</button>
         <button type="button" data-workspace="down" data-index="${i}" title="Mover para baixo" aria-label="Mover para baixo" ${i===draft.length-1?'disabled':''}>↓</button>
         <button type="button" class="nb-danger" data-workspace="remove" data-index="${i}" title="Remover bloco" aria-label="Remover bloco">×</button>
       </div>
     </div>
     <div class="nb-tools-settings">
       <div class="nb-width-group" role="group" aria-label="Largura do bloco"><span>LARGURA</span><div class="nb-width-options">
         ${[[4,'⅓'],[6,'½'],[12,'Total']].map(([n,label])=>`<button type="button" data-bento="width" data-index="${i}" data-size="${n}" title="Largura ${label}" aria-pressed="${span===n}">${label}</button>`).join('')}
       </div></div>
       <div class="nb-color-group" role="group" aria-label="Cor de destaque"><span>COR</span><div class="nb-color-options">
         ${[['purple','Roxo'],['cyan','Ciano'],['emerald','Verde'],['amber','Âmbar'],['indigo','Índigo'],['rose','Rosa']].map(([c,name])=>`<button type="button" class="nb-dot" data-bento="color" data-index="${i}" data-tone="${c}" aria-label="${name}" title="${name}" aria-pressed="${color===c}"></button>`).join('')}
       </div></div>
     </div>
    </div>`:'';
   return `<article class="nb-card nb-span-${span} nb-color-${color}">${bar}<div class="nb-card-body">${body}</div></article>`;
  }
  function panelRender(){
   const allowed=api.can(module,'edit'),editingNow=editing&&!bentoPreview;
   const templates=[['kpi','📊 KPI'],['table','▦ Tabela'],['callout','⚠ Alerta'],['shortcuts','↗ Atalhos'],['code','⌘ Código'],['checklist','☑ Checklist'],['text','≡ Texto'],['heading','T Título'],['links','🔗 Link'],['image','▧ Imagem'],['divider','— Divisor']];
   const controls=allowed?(editing?`<div class="nb-actions"><button type="button" data-bento="preview">${bentoPreview?'Editar':'Prévia'}</button><button type="button" data-workspace="cancel">Cancelar</button><button type="button" data-workspace="save" class="nb-save">✓ Salvar alterações</button></div>`:'<button type="button" data-workspace="edit" class="nb-save">✎ Modo construtor</button>'):'<span>Visão publicada</span>';
   const dock=editingNow?`<div class="nb-dock"><strong>ADICIONAR BLOCO</strong>${templates.map(([type,label])=>`<button type="button" data-bento="add" data-type="${type}">${label}</button>`).join('')}<label>Layout<select id="workspaceLayout">${[['bento','Bento Grid'],['document','Documento'],['cards','Cards'],['columns','Duas colunas']].map(([v,label])=>`<option value="${v}" ${layout===v?'selected':''}>${label}</option>`).join('')}</select></label></div>`:'';
   const menu=editingNow?`<div id="nbContext" hidden><strong>Inserir bloco</strong>${templates.map(([type,label])=>`<button type="button" data-bento="add" data-type="${type}">${label}</button>`).join('')}</div>`:'';
   const hero=`<header class="nb-hero"><div class="nb-tags">NOLVYA ONE · ${esc(api.context().workspace?.name||'WORKSPACE')} <span>◈ BENTO WORKSPACE</span></div><div class="nb-hero-main"><div><h1>${esc(module.name)}</h1><p>${esc(module.description||'Seu espaço visual de produtividade.')}</p></div>${controls}</div><footer>${draft.length} blocos ${editingNow?'· Clique com o botão direito no canvas para inserir':''}</footer></header>`;
   const canvas=`<div class="nb-canvas nb-layout-${esc(layout)}">${draft.map((b,i)=>panelWidget(b,i)).join('')||`<div class="nb-empty"><h2>Seu espaço para criar</h2><p>Adicione blocos de informação, tabelas, indicadores e muito mais.</p>${allowed&&!editing?'<button type="button" class="nb-save" data-workspace="edit">Começar a construir</button>':''}</div>`}</div>`;
   api.layout(module.name,module.description||'',`<section class="nv-bento">${hero}${dock}${canvas}${menu}<p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p></section>`,'');
   const sel=$('#workspaceLayout');if(sel)sel.onchange=e=>{layout=e.target.value;api.dirty(true);panelRender();};
  }
  function panelChange(t){
   if(!editing||bentoPreview||module?.template!=='custom')return;
   const b=draft[Number(t.dataset.index)];if(!b)return;
   if(t.dataset.bentoField)b[t.dataset.bentoField]=t.value;
   else if(t.dataset.bentoCol!==undefined)b.columns[Number(t.dataset.bentoCol)]=t.value;
   else if(t.dataset.bentoCell){const [r,c]=t.dataset.bentoCell.split(':').map(Number);b.rows[r][c]=t.value;}
   else if(t.dataset.bentoItem!==undefined){b.items??=(b.text||'').split('\n').filter(Boolean).map(text=>({text,done:false}));b.items[Number(t.dataset.bentoItem)].text=t.value;}
   else if(t.dataset.bentoCheck!==undefined){b.items??=(b.text||'').split('\n').filter(Boolean).map(text=>({text,done:false}));b.items[Number(t.dataset.bentoCheck)].done=t.checked;}
   else if(t.dataset.bentoLabel!==undefined)b.links[Number(t.dataset.bentoLabel)].label=t.value;
   else if(t.dataset.bentoDest!==undefined)b.links[Number(t.dataset.bentoDest)].moduleId=t.value;
   else return;
   api.dirty(true);
  }
  function panelClick(button){
   if(module?.template!=='custom'||!api?.can(module,'edit'))return;
   const action=button.dataset.bento;
   if(action==='preview'){bentoPreview=!bentoPreview;panelRender();return;}
   if(!editing||bentoPreview)return;
   if(action==='add'){if(draft.length>=80)return;draft.push(newWidget(button.dataset.type));}
   else{
    const b=draft[Number(button.dataset.index)];if(!b)return;
    if(action==='width')b.colSpan=Number(button.dataset.size);
    else if(action==='color')b.tone=button.dataset.tone;
    else if(action==='row'){if(b.rows.length>=40)return;b.rows.push(Array(b.columns.length).fill(''));}
    else if(action==='column'){if(b.columns.length>=8)return;b.columns.push('Coluna');b.rows.forEach(row=>row.push(''));}
    else if(action==='task'){b.items??=[];if(b.items.length>=40)return;b.items.push({text:'Nova tarefa',done:false});}
    else if(action==='link'){if(b.links.length>=16)return;b.links.push({label:'Novo atalho',moduleId:''});}
    else return;
   }
   api.dirty(true);panelRender();
  }
  let chatHubState={moduleId:null,filter:'all',search:'',draft:'',priority:'normal',showAside:false};
  function chatHubKind(body){
    const str=String(body||'').replace(/^\[URGENTE\]\s*/i,'');
    if(/^\[(CÓDIGO|CODIGO|SNIPPET TI)\]/i.test(str))return 'code';
    if(/^\[(SUPORTE TI|CHAMADO TI)\]/i.test(str))return 'support';
    if(/^\[(AVISO|COMUNICADO)\]/i.test(str))return 'notice';
    return 'text';
  }
  function chatHubFilter(){
    const root=document.querySelector('.chat-hub');
    if(!root)return;
    const q=(root.querySelector('#chatHubSearch')?.value||'').trim().toLocaleLowerCase('pt-BR');
    let matches=0;
    const nodes=root.querySelectorAll('[data-chat-message]');
    nodes.forEach(el=>{
      const visible=(chatHubState.filter==='all'||el.dataset.kind===chatHubState.filter)&&(!q||el.dataset.search.includes(q));
      el.hidden=!visible;
      if(visible)matches++;
    });
    root.querySelectorAll('[data-chat-action="filter"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===chatHubState.filter)));
    const empty=root.querySelector('#chatHubFilterEmpty');if(empty)empty.hidden=matches!==0||nodes.length===0;
  }
  function chat(){
    if(chatHubState.moduleId!==module.id)chatHubState={moduleId:module.id,filter:'all',search:'',draft:'',priority:'normal',showAside:false};
    const earlier=$('#workspaceChatInput');if(earlier)chatHubState.draft=earlier.value;
    const isFocused=!!earlier&&earlier===document.activeElement,selection=isFocused?[earlier.selectionStart,earlier.selectionEnd]:null;
    const oldFeed=$('#chatHubFeed');const beforeScroll=oldFeed?.scrollTop||0;
    const stickToEnd=!oldFeed||oldFeed.scrollHeight-oldFeed.scrollTop-oldFeed.clientHeight<90;
    const data=api.data(),me=String(data.actor?.email||'');
    const messages=(data.chatMessages||[]).filter(m=>m.moduleId===module.id);
    const channels=(data.modules||[]).filter(m=>m.template==='chat'&&m.status==='published');
    const tools=(data.modules||[]).filter(m=>m.template!=='chat'&&m.status==='published');
    const tickets=(data.tickets||[]).filter(t=>t.status!=='resolved');
    const alerts=(data.notifications||[]).filter(n=>!n.readAt);
    const memberList=api.manager()?(data.members||[]):[];
    const who=e=>(String(e||'').split('@')[0].slice(0,2)||'NO').toUpperCase();
    const role={manager:'Gestor',it:'TI',user:'Usuário'}[api.role()]||'Membro';
    const stamp=v=>{const d=new Date(v);return Number.isFinite(d.valueOf())?d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Sem horário';};
    const kindLabels={support:'Suporte TI',code:'Código',notice:'Aviso'};
    const items=messages.map(m=>{
      const body=String(m.body||''),kind=chatHubKind(body),urgent=/^\[URGENTE\]/i.test(body);
      const stripped=body.replace(/^\[URGENTE\]\s*/i,'');
      const content=kind==='code'?stripped.replace(/^\[(CÓDIGO|CODIGO|SNIPPET TI)\]\s*/i,''):kind==='support'?stripped.replace(/^\[(SUPORTE TI|CHAMADO TI)\]\s*/i,''):kind==='notice'?stripped.replace(/^\[(AVISO|COMUNICADO)\]\s*/i,''):stripped;
      return `<article class="ch-message ${m.sender===me?'own':''}" data-chat-message data-kind="${kind}" data-search="${esc((m.sender+' '+body).toLocaleLowerCase('pt-BR'))}">
         <span class="ch-avatar" aria-hidden="true">${esc(who(m.sender))}</span>
         <div class="ch-message-main"><header><strong>${esc(m.sender)}</strong>${kind!=='text'?`<span class="ch-tag ${kind}">${kindLabels[kind]}</span>`:''}${urgent?'<span class="ch-tag urgent">Urgente</span>':''}<time>${esc(stamp(m.createdAt))}</time></header>
         ${kind==='code'?`<div class="ch-code"><div class="ch-code-bar"><span>Trecho compartilhado</span><button type="button" data-chat-action="copy" data-id="${esc(m.id)}">Copiar código</button></div><pre><code>${esc(content)}</code></pre></div>`:`<p class="ch-bubble">${esc(content)}</p>`}
         </div>
       </article>`;
    }).join('');
    const channelNav=channels.map(m=>`<button type="button" class="ch-channel ${m.id===module.id?'selected':''}" data-enterprise="open" data-id="${esc(m.id)}" ${m.id===module.id?'aria-current="page"':''}><span>#</span><strong>${esc(m.name)}</strong><small>${(data.chatMessages||[]).filter(x=>x.moduleId===m.id).length}</small></button>`).join('');
    const toolIcons={helpdesk:'🛠️',codekb:'⌘',schedules:'◷',operations:'⬡',quality:'✧',custom:'▦'};
    const toolLinks=tools.slice(0,8).map(m=>`<button type="button" class="ch-tool" data-enterprise="open" data-id="${esc(m.id)}"><span class="ch-tool-icon" aria-hidden="true">${toolIcons[m.template]||'◈'}</span><span><strong>${esc(m.name)}</strong><small>${esc({helpdesk:'Atendimento de TI',codekb:'Base técnica',schedules:'Escalas e pausas',quality:'Qualidade',operations:'Operações'}[m.template]||'Ferramenta do espaço')}</small></span><span aria-hidden="true">↗</span></button>`).join('');
    const members=memberList.slice(0,6).map(m=>`<div class="ch-member"><span class="ch-avatar small" aria-hidden="true">${esc(who(m.email))}</span><span><strong>${esc(m.email)}</strong><small>${esc({manager:'Gestor',it:'TI',user:'Usuário'}[m.role]||'Membro')}</small></span></div>`).join('');
    api.layout(module.name,module.description||'Conversa compartilhada com membros autorizados deste canal.',`
    <section class="chat-hub ${chatHubState.showAside?'ch-aside-open':''}">
     <aside class="ch-sidebar" aria-label="Canais e filtros"><div class="ch-sidebar-scroller">
       <h3 class="ch-side-caption">CANAIS DO ESPAÇO <span>${channels.length}</span></h3>
       <nav class="ch-channel-list" aria-label="Canais publicados">${channelNav||'<p class="ch-muted">Nenhum canal publicado.</p>'}</nav>
       <h3 class="ch-side-caption">FILTRO RÁPIDO</h3>
       <div class="ch-filter-grid">${[['all','Tudo'],['support','Suporte TI'],['code','Códigos'],['notice','Avisos']].map(([key,title])=>`<button type="button" data-chat-action="filter" data-kind="${key}" aria-pressed="${chatHubState.filter===key}">${title}</button>`).join('')}</div>
       <h3 class="ch-side-caption">MENSAGENS DIRETAS</h3>
       <p class="ch-muted">Conversas privadas precisarão de uma integração específica com permissões no servidor.</p>
     </div><div class="ch-identity"><span class="ch-avatar small" aria-hidden="true">${esc(who(me))}</span><span><strong>${esc(me)}</strong><small>${esc(role)} · Sessão atual</small></span></div></aside>
     <main class="ch-main">
       <header class="ch-main-head"><span class="ch-brand-icon" aria-hidden="true">♧</span><div class="ch-main-title"><span>CHAT DO ESPAÇO DE TRABALHO</span><h2># ${esc(module.name)}</h2><p>Acessível aos membros autorizados</p></div><button type="button" class="ch-panel-toggle" data-chat-action="panel" aria-controls="chatHubPanel" aria-expanded="${chatHubState.showAside}">Painel ☷</button></header>
       <div class="ch-search"><span aria-hidden="true">⌕</span><input type="search" id="chatHubSearch" aria-label="Pesquisar mensagens" placeholder="Buscar mensagem, suporte, código..." value="${esc(chatHubState.search)}"></div>
       <div id="chatHubFeed" role="log" aria-label="Mensagens do canal" aria-live="polite" class="ch-feed">${items||'<div class="ch-feed-empty"><span aria-hidden="true">✦</span><h3>Comece a conversa</h3><p>Este canal ainda não possui mensagens. Escreva para iniciar.</p></div>'}<div id="chatHubFilterEmpty" class="ch-feed-filter-empty" hidden>Nenhuma mensagem corresponde ao filtro.</div></div>
       <div class="ch-compose"><div class="ch-compose-shortcuts"><span>INSERIR BLOCO</span><button type="button" data-chat-action="shortcut" data-kind="support">🛠️ Suporte TI</button><button type="button" data-chat-action="shortcut" data-kind="code">⌘ Código</button><button type="button" data-chat-action="shortcut" data-kind="notice">📢 Aviso</button></div>
         <form id="workspaceChatForm"><label for="workspaceChatInput">Sua mensagem</label><textarea id="workspaceChatInput" maxlength="4000" rows="3" required placeholder="Escreva para #${esc(module.name)}…">${esc(chatHubState.draft)}</textarea>
           <div class="ch-compose-footer"><label>Prioridade <select id="chatHubPriority"><option value="normal" ${chatHubState.priority==='normal'?'selected':''}>Normal</option><option value="urgent" ${chatHubState.priority==='urgent'?'selected':''}>Urgente</option></select></label><span>${api.context().isServer?'Mensagens salvas na nuvem':'Modo de demonstração local'}</span><button type="submit" data-enterprise-submit ${module.status!=='published'?'disabled':''}>Enviar mensagem ➤</button></div>
           <p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p>
         </form></div>
     </main>
     <aside class="ch-operations" id="chatHubPanel" aria-label="Painel de ferramentas"><div class="ch-operations-inner"><div class="ch-panel-kicker">PAINEL OPERACIONAL ${api.manager()?'<small>GESTOR</small>':''}</div><h3>Ferramentas disponíveis</h3><p class="ch-muted">Abra os módulos disponíveis para sua conta.</p>
       <div class="ch-tool-list">${toolLinks||'<p class="ch-muted">Nenhuma ferramenta adicional publicada.</p>'}</div>
       <div class="ch-metrics"><span>RESUMO DO ESPAÇO</span><div><strong>${tickets.length}</strong><small>Chamados visíveis em aberto</small></div><div><strong>${alerts.length}</strong><small>Notificações não lidas</small></div></div>
       ${api.manager()?`<div class="ch-members-box"><span>MEMBROS CADASTRADOS</span>${members||'<p class="ch-muted">Nenhum membro adicional cadastrado.</p>'}<p class="ch-muted">Não há monitoramento de presença ou pausas neste chat.</p></div><div class="ch-manager-links"><button type="button" data-enterprise="configure" data-id="${esc(module.id)}">Configurar canal</button><button type="button" data-enterprise="builder">Gerenciar ferramentas</button></div>`:''}
     </div></aside>
    </section>`);
    const input=$('#workspaceChatInput'),feed=$('#chatHubFeed'),form=$('#workspaceChatForm');
    if(feed)feed.scrollTop=stickToEnd?feed.scrollHeight:beforeScroll;
    if(isFocused&&selection){input.focus();input.setSelectionRange(...selection);}
    chatHubFilter();
    input?.addEventListener('input',()=>{chatHubState.draft=input.value;});
    input?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}});
    form?.addEventListener('submit',async e=>{
      e.preventDefault();const message=input.value.trim();if(!message)return;
      const body=(chatHubState.priority==='urgent'?'[URGENTE] ':'')+message;
      if(body.length>4000){$('#enterpriseFormError').textContent='Limite de 4.000 caracteres por mensagem.';return;}
      if(await api.mutate({action:'sendChatMessage',moduleId:module.id,body},'Mensagem enviada.')){
        chatHubState.draft='';chatHubState.priority='normal';chat();
      }
    });
  }

  document.addEventListener('input',e=>{
    if(e.target.id==='chatHubSearch'){
      chatHubState.search=e.target.value;
      chatHubFilter();
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='chatHubPriority')chatHubState.priority=e.target.value==='urgent'?'urgent':'normal';
  });
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-chat-action]');
    if(!b||!b.closest('.chat-hub')||module?.template!=='chat')return;
    const action=b.dataset.chatAction;
    if(action==='filter'){
      chatHubState.filter=b.dataset.kind||'all';
      chatHubFilter();
    }
    if(action==='panel'){
      chatHubState.showAside=!chatHubState.showAside;
      b.closest('.chat-hub').classList.toggle('ch-aside-open',chatHubState.showAside);
      b.setAttribute('aria-expanded',String(chatHubState.showAside));
    }
    if(action==='shortcut'){
      const field=$('#workspaceChatInput');
      if(!field)return;
      const start={support:'[SUPORTE TI] Solicito ajuda com ',code:'[CÓDIGO] ',notice:'[AVISO] '}[b.dataset.kind]||'';
      field.value=field.value.trim()?field.value+'\n'+start:start;
      chatHubState.draft=field.value;field.focus();field.setSelectionRange(field.value.length,field.value.length);
    }
    if(action==='copy'){
      const message=(api.data().chatMessages||[]).find(m=>m.moduleId===module.id&&m.id===b.dataset.id);
      if(!message)return;
      const content=String(message.body||'').replace(/^\[URGENTE\]\s*/i,'').replace(/^\[(CÓDIGO|CODIGO|SNIPPET TI)\]\s*/i,'');
      try{await navigator.clipboard.writeText(content);b.textContent='Copiado';}
      catch(_){b.textContent='Selecione o código para copiar';}
    }
  });

  document.addEventListener('input',e=>{if(e.target.closest('.nv-bento')&&e.target.matches('[data-bento-field],[data-bento-col],[data-bento-cell],[data-bento-item],[data-bento-label]'))panelChange(e.target);});
  document.addEventListener('change',e=>{if(e.target.closest('.nv-bento')&&e.target.matches('[data-bento-check],[data-bento-dest]')){panelChange(e.target);if(e.target.matches('[data-bento-check]'))panelRender();}});
  document.addEventListener('click',e=>{const button=e.target.closest('[data-bento]');if(button?.closest('.nv-bento')){panelClick(button);return;}const menu=$('#nbContext');if(menu&&!e.target.closest('#nbContext'))menu.hidden=true;});
  document.addEventListener('contextmenu',e=>{if(!editing||bentoPreview||module?.template!=='custom'||e.target.closest('input,textarea,select,button,a')||!e.target.closest('.nb-canvas'))return;const menu=$('#nbContext');if(!menu)return;e.preventDefault();menu.hidden=false;menu.style.left=Math.max(8,Math.min(e.clientX,window.innerWidth-260))+'px';menu.style.top=Math.max(8,Math.min(e.clientY,window.innerHeight-310))+'px';});
  document.addEventListener('input',e=>{
    if(e.target.matches('[data-block-text]')){draft[Number(e.target.dataset.blockText)].text=e.target.value;api.dirty(true);}
    if(e.target.matches('[data-block-url]')){draft[Number(e.target.dataset.blockUrl)].url=e.target.value;api.dirty(true);}
  });
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-workspace]');if(!button||!api)return;
    const action=button.dataset.workspace,index=Number(button.dataset.index);
    if(!api.can(module,'edit'))return;
    if(action==='edit'){editing=true;api.dirty(true);}
    if(action==='cancel'){if(!confirm('Descartar as alterações desta página?'))return;editing=false;api.dirty(false);}
    if(action==='add'){if(draft.length>=80)return;draft.push({type:button.dataset.type,text:'',url:''});api.dirty(true);}
    if(action==='remove'){draft.splice(index,1);api.dirty(true);}
    if(action==='up'&&index>0){[draft[index-1],draft[index]]=[draft[index],draft[index-1]];api.dirty(true);}
    if(action==='down'&&index<draft.length-1){[draft[index+1],draft[index]]=[draft[index],draft[index+1]];api.dirty(true);}
    if(action==='save'){if(!await api.mutate({action:'saveBlocks',moduleId:module.id,blocks:draft,layout,expectedVersion:version},'Página salva.'))return;editing=false;bentoPreview=false;module=api.data().modules.find(m=>m.id===module.id);api.dirty(false);}
    render(module,api);
  });
  window.NolvyaWorkspaceContent={render};
})();


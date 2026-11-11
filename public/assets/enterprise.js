/* Nolvya Enterprise Phase 1. Server identity and permissions remain authoritative. */
(()=>{'use strict';
const bridge=window.NolvyaBridge;if(!bridge)return;
const roles={user:'Usuário',it:'TI',manager:'Gestor'};
const templates=[['chat','Chat da equipe','Conversa compartilhada com os membros do canal.',5],['custom','Aba customizada','Conteúdo e procedimentos do seu espaço.',1],['helpdesk','Central de Chamados','Fila de atendimento e base técnica.',2],['codekb','Repositório Técnico & Snippets','Procedimentos, scripts e configurações.',2],['schedules','Escalas e Pausas','Turnos, folgas e janelas de descanso.',3],['quality','Qualidade e Feedback','Monitoria e ciência do colaborador.',4],['operations','Gestão da Operação','Acessos, comunicados e mapa de PAs.',5]];
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data=null,workspaceId=null,loading=null,busy=false,simulation=null,screen=null,moduleId=null,error='',dirty=false,pending=null;
const now=()=>Date.now(),id=()=>crypto.randomUUID(),date=t=>new Date(t).toLocaleString('pt-BR');
const role=()=>simulation||data?.actor.role||'user';
const manager=()=>data?.actor.role==='manager'&&role()==='manager';
const can=(m,cap='view')=>data&&m&&m.status!=='archived'&&(role()==='manager'||(m.status==='published'&&m.permissions.view.includes(role())&&(cap==='view'||m.permissions.edit.includes(role()))));
const modules=()=>data?.modules.filter(m=>can(m))||[];
function visibleTickets(){const available=new Map(modules().map(m=>[m.id,m]));return data?.tickets?.filter(t=>{const m=available.get(t.moduleId);return m&&(t.requester===data.actor.email||can(m,'edit'));})||[];}
function notifications(){const published=new Map(modules().filter(m=>m.status==='published').map(m=>[m.id,m])),ticketIds=new Set(visibleTickets().map(t=>t.id));return data?.notifications.filter(n=>{const m=published.get(n.moduleId);return m&&(!n.recipients||n.recipients.includes(data.actor.email))&&(!n.recipient||n.recipient===data.actor.email||(n.recipient==='staff'&&can(m,'edit')))&&(!n.ticketId||ticketIds.has(n.ticketId));})||[];}
const context=()=>bridge.context();
const empty=wid=>({ok:true,schema:1,version:0,workspaceId:wid,actor:{email:'demonstracao@local.test',role:'manager'},modules:[],tickets:[],snippets:[],technicians:['demonstracao@local.test'],notifications:[],members:[],audit:[],pollSeconds:10});
window.NoviaState=Object.freeze({get snapshot(){return structuredClone({schema:1,workspaceId,actor:data?.actor||null,simulation,modules:modules(),tickets:visibleTickets(),snippets:data?.snippets?.filter(s=>modules().some(m=>m.id===s.moduleId)&&!s.archived)||[],notifications:notifications(),version:data?.version||0});}});

async function load(force=false){
 const ctx=context(),wid=ctx.workspace.id;
 if(wid!==workspaceId){workspaceId=wid;data=null;simulation=null;window.NolvyaEnterpriseSimulation=false;screen=null;moduleId=null;error='';dirty=false;pending=null;loading=null;}
 if(loading&&!force)return loading;
 if(!force&&data)return data;
 const requested=wid;
 loading=(async()=>{try{
  let next;
  if(ctx.isServer){const response=await fetch('/api/enterprise.php?workspaceId='+encodeURIComponent(wid),{credentials:'same-origin',cache:'no-store'});next=await response.json();if(!response.ok){if(response.status===403){data=null;simulation=null;pending=null;chrome();}throw Error(next.message||'Não foi possível carregar as ferramentas.');}}
  else{try{next=JSON.parse(localStorage.getItem('nolvya-enterprise-v1:'+wid)||'null');}catch(_){next=null;}next=next?.schema===1?next:empty(wid);}
  if(requested!==workspaceId)return null;
  if(!next.actor||!Array.isArray(next.modules)||!Array.isArray(next.notifications))throw Error('Resposta de ferramentas inválida.');
  if(data&&next.version<data.version)return data;
  if(data&&data.actor.role!==next.actor.role){dirty=false;pending=null;data=next;simulation=null;error='Seu perfil foi atualizado pelo Gestor. Confira as permissões atuais.';chrome();if(screen)draw();return next;}
  if(dirty&&data&&data.version!==next.version){pending=next;error='Há uma atualização em outra sessão. Copie seu texto e recarregue antes de salvar.';}
  else{const changed=!data||data.version!==next.version||data.actor.role!==next.actor.role;data=next;if(data.actor.role!=='manager')simulation=null;error='';chrome();if(changed&&screen&&!dirty)draw();}
  return next;
 }catch(e){if(requested===workspaceId){error=e.message;chrome();if(screen&&!dirty)draw();}return null;}finally{if(requested===workspaceId)loading=null;}})();return loading;
}

function offline(input){
 const next=structuredClone(data),t=now();let m=next.modules.find(x=>x.id===input.moduleId);
 if(['saveModule','archiveModule','assignRole'].includes(input.action)&&!manager())throw Error('Acesso restrito ao Gestor.');
 if(['createTicket','updateTicket','commentTicket','saveSnippet','archiveSnippet'].includes(input.action)){window.NolvyaHelpdesk.offline(next,input,{role:role(),email:next.actor.email,can:can});}
 else if(input.action==='saveModule'){
  const value=input.module;if(!value.name.trim())throw Error('Informe o nome da aba.');
  if(value.permissions.edit.includes('user'))throw Error('Usuários possuem acesso somente de leitura.');
  const item={...value,id:m?.id||id(),workspaceId,template:value.template||'custom',content:m?.content||'',createdAt:m?.createdAt||t,updatedAt:t};
  if(m)Object.assign(m,item);else{m=item;next.modules.push(m);}
 }else if(input.action==='archiveModule'){if(!m)throw Error('Aba indisponível.');m.status='archived';}
 else if(input.action==='saveContent'){if(!can(m,'edit'))throw Error('Sem permissão de edição.');m.content=input.content;m.updatedAt=t;}
 else if(input.action==='saveBlocks'){if(!can(m,'edit')||m.template!=='custom')throw Error('Sem permissão de edição.');for(const block of input.blocks){if(block.url){let url;try{url=new URL(block.url);}catch(_){throw Error('Use um endereço HTTPS válido.');}if(url.protocol!=='https:'||url.username||url.password)throw Error('Use um endereço HTTPS válido.');}}m.blocks=structuredClone(input.blocks);m.layout=input.layout;m.updatedAt=t;}
 else if(input.action==='sendChatMessage'){if(!can(m)||m.template!=='chat'||m.status!=='published')throw Error('Conversa indisponível.');if(!input.body.trim())throw Error('Escreva uma mensagem.');next.chatMessages??=[];next.chatMessages.push({id:id(),moduleId:m.id,sender:next.actor.email,body:input.body.trim(),createdAt:t});}
 else if(input.action==='markRead'){for(const n of next.notifications)if(input.ids.includes(n.id))n.readAt=t;}
 else if(input.action==='assignRole'){const member=next.members.find(x=>x.email===input.email);if(!member||member.role==='manager')throw Error('Membro indisponível.');member.role=input.role;}
 else throw Error('Ação desconhecida.');
 if(['saveModule','saveContent'].includes(input.action)&&m.status==='published'&&m.notifyOnUpdate){next.notifications.unshift({id:id(),moduleId:m.id,title:input.action==='saveContent'?'Conteúdo atualizado':'Aba publicada ou atualizada',message:m.name,createdAt:t,readAt:null});next.notifications=next.notifications.slice(0,200);}
 next.modules=next.modules.filter(x=>x.status!=='archived');next.version++;localStorage.setItem('nolvya-enterprise-v1:'+workspaceId,JSON.stringify(next));return next;
}

async function mutate(input,success){
 if(busy)return false;if(pending){bridge.notify('Atualize as ferramentas antes de salvar novamente. Seu rascunho continua nesta tela.');return false;}
 busy=true;document.querySelectorAll('[data-enterprise-submit]').forEach(el=>el.disabled=true);
 const wid=workspaceId;
 try{
  let next;
  if(context().isServer){const response=await fetch('/api/enterprise.php?workspaceId='+encodeURIComponent(wid),{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-CSRF-Token':context().csrf},body:JSON.stringify({...input,version:input.expectedVersion??data.version})});next=await response.json();if(!response.ok)throw Error(next.message||'Falha ao salvar.');}
  else next=offline(input);
  if(wid!==workspaceId)return false;
  data=next;dirty=false;error='';chrome();if(success)bridge.notify(success);return true;
 }catch(e){bridge.notify(e.message);const status=$('#enterpriseFormError');if(status)status.textContent=e.message;return false;}
 finally{busy=false;document.querySelectorAll('[data-enterprise-submit]').forEach(el=>el.disabled=false);}
}

async function upload(ticketId,file,expectedVersion=data.version){
 if(busy)return false;
 if(!context().isServer){bridge.notify('Anexos privados estão disponíveis na versão autenticada do servidor. O chamado já foi salvo.');return false;}
 if(file.size>1048576){bridge.notify('O print deve ter até 1 MB.');return false;}
 busy=true;document.querySelectorAll('[data-enterprise-submit]').forEach(el=>el.disabled=true);
 try{const form=new FormData();form.append('print',file);form.append('ticketId',ticketId);form.append('version',String(expectedVersion));const response=await fetch('/api/enterprise-file.php?workspaceId='+encodeURIComponent(workspaceId),{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':context().csrf},body:form});const next=await response.json();if(!response.ok)throw Error(next.message||'Falha ao enviar o print.');data=next;chrome();bridge.notify('Print anexado ao chamado.');return true;}
 catch(e){bridge.notify(e.message);const el=$('#enterpriseFormError');if(el)el.textContent=e.message;return false;}
 finally{busy=false;document.querySelectorAll('[data-enterprise-submit]').forEach(el=>el.disabled=false);}
}

function chrome(){
 let top=$('#enterpriseTop');if(!top){top=document.createElement('div');top.id='enterpriseTop';top.className='enterprise-top';$('.topbar-actions')?.prepend(top);}
 const unread=notifications().filter(n=>!n.readAt).length;
 top.innerHTML=`${data?.actor.role==='manager'?`<label class="enterprise-profile"><span class="sr-only">Simular perfil</span><select id="enterpriseRole" aria-label="Simular perfil"><option value="actual" ${!simulation?'selected':''}>Gestor · real</option><option value="it" ${simulation==='it'?'selected':''}>Simular TI</option><option value="user" ${simulation==='user'?'selected':''}>Simular Usuário</option></select></label>`:`<span class="enterprise-role">${esc(roles[role()])}</span>`}<button class="top-icon-btn enterprise-bell" data-enterprise="notifications" aria-label="Notificações${unread?', '+unread+' não lidas':''}" title="Notificações"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>${unread?`<span>${unread}</span>`:''}</button>`;
 $('#enterpriseNav')?.remove();const nav=document.createElement('div');nav.id='enterpriseNav';nav.className='enterprise-nav';
 const visible=modules().filter(m=>m.status==='published');
 nav.innerHTML=`${visible.length?'<div class="docs-nav-label">FERRAMENTAS DO ESPAÇO</div>':''}${visible.map(m=>`<button class="nav-button ${screen==='module'&&moduleId===m.id?'active':''}" data-enterprise="open" data-id="${esc(m.id)}" style="--module-accent:${esc(m.color)}"><span class="enterprise-module-icon">${esc(m.icon)}</span><span>${esc(m.name)}</span>${m.projectId?'<small>Projeto</small>':''}</button>`).join('')}`;
 $('#treeScroll')?.append(nav);
 document.body.classList.toggle('enterprise-simulated',!!simulation);
 window.NolvyaEnterpriseSimulation=!!simulation;
 document.body.classList.toggle('reader-mode',context().isReader||!!simulation);
}

function settings(){
 if(!data)return;
 const mount=$('#floatingRoot .nolvya-settings-modal #nvSettingsEnterprise');
 if(!mount)return;
 const section=document.createElement('section');
 const name=roles[role()]||'Usuário';
 const email=String(data.actor?.email||'Conta do espaço');
 const avatar=(email.split('@')[0].slice(0,2)||'NO').toUpperCase();
 const unread=notifications().filter(n=>!n.readAt).length;
 section.id='enterpriseSettings';
 section.className='nv-enterprise-settings';
 section.innerHTML=`
  <div class='nv-settings-section-head'><span class='nv-settings-section-mark nv-settings-section-mark-cyan' aria-hidden='true'>✧</span><div><span class='nv-settings-section-eyebrow'>PLATAFORMA CORPORATIVA</span><h3>Perfil e ferramentas</h3></div></div>
  <div class='nv-settings-profile'><span class='nv-settings-profile-avatar' aria-hidden='true'>${esc(avatar)}</span><span class='nv-settings-profile-info'><strong>${esc(email)}</strong><small>${context().isServer?'Perfil autenticado no servidor':'Perfil de demonstração local'}</small></span><span class='nv-settings-role'>${esc(name)}</span></div>
  <div class='nv-settings-subheading'>FERRAMENTAS E MÓDULOS</div>
  ${manager()?`<button type='button' class='nv-settings-action-card nv-settings-builder' data-enterprise='builder'><span class='nv-settings-action-icon' aria-hidden='true'>✣</span><span class='nv-settings-action-copy'><strong>Construtor de módulos <em>NOVO</em></strong><small>Crie e personalize abas operacionais, como escalas, TI e qualidade.</small></span><span class='nv-settings-card-arrow' aria-hidden='true'>↗</span></button>`:''}
  <button type='button' class='nv-settings-action-card nv-settings-notifications' data-enterprise='notifications'><span class='nv-settings-action-icon' aria-hidden='true'>♧</span><span class='nv-settings-action-copy'><strong>Notificações internas</strong><small>${unread?`${unread} aviso${unread===1?'':'s'} não lido${unread===1?'':'s'}`:'Consulte os avisos, escalas e chamados do espaço.'}</small></span><span class='nv-settings-card-arrow' aria-hidden='true'>↗</span></button>
  ${simulation?`<p class='nv-settings-simulation'>Simulação visual ativa. A identidade real continua validada no servidor.</p>`:''}
 `;
 mount.replaceChildren(section);
}
async function open(next,idValue){
 if(dirty&&!confirm('Descartar o rascunho não salvo desta ferramenta?'))return;
 dirty=false;screen=next;moduleId=idValue||null;bridge.open();await load();draw();
}
function layout(title,subtitle,body,actions=''){
 $('#view').innerHTML=`<div class="enterprise-page ${screen==='builder'?'enterprise-builder-page':''}"><header class="enterprise-page-head"><div><div class="eyebrow">NOLVYA ONE · ${esc(context().workspace.name)}</div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="enterprise-actions">${actions}</div></header>${simulation?`<div class="enterprise-banner">Simulação de ${esc(roles[role()])}. A conta real continua sendo Gestor. <button data-enterprise="resetRole">Encerrar simulação</button></div>`:''}${error?`<div class="enterprise-error" role="alert">${esc(error)} <button data-enterprise="refresh">Atualizar ferramentas</button></div>`:''}${body}</div>`;
 $('#breadcrumb').textContent=context().workspace.name+' / '+title;
}
function draw(){
 if(!screen)return;if(!data){layout('Ferramentas','Estruture o trabalho do seu espaço.',`<div class="enterprise-empty">${error?'Tente atualizar as ferramentas.':'Carregando ferramentas…'}</div>`);return;}
 if(screen==='builder'){if(!manager()){layout('Acesso restrito','O construtor está disponível para Gestores.','<div class="enterprise-empty">Seu perfil permite consultar as abas publicadas e suas notificações.</div>');return;}builder();}
 else if(screen==='notifications')inbox();else if(screen==='module')moduleView();
}
function builderTemplateMeta(key){
 const map={
  chat:{category:'communication',sector:'COMUNICAÇÃO',tone:'rose',icon:'☏',tags:['Conversas em equipe','Canais','Avisos']},
  custom:{category:'custom',sector:'CONSTRUTOR LIVRE',tone:'violet',icon:'◫',tags:['Conteúdo personalizado','Blocos','Organização']},
  helpdesk:{category:'it',sector:'SUPORTE DE TI',tone:'cyan',icon:'⌘',tags:['Chamados','Atendimento','Histórico']},
  codekb:{category:'it',sector:'ENGENHARIA & TI',tone:'indigo',icon:'⌁',tags:['Snippets','Documentação','Procedimentos']},
  schedules:{category:'wfm',sector:'WFM & ESCALAS',tone:'purple',icon:'◷',tags:['Turnos','Pausas','Escalas']},
  quality:{category:'quality',sector:'QUALIDADE',tone:'emerald',icon:'✧',tags:['Monitoria','Feedback','Auditorias']},
  operations:{category:'operations',sector:'GESTÃO OPERACIONAL',tone:'amber',icon:'⬡',tags:['Acessos','Comunicados','Estações de trabalho']}
 };
 return map[key]||map.custom;
}
function filterBuilderTemplates(){
 const root=$('#enterpriseBuilder');
 if(!root)return;
 const cat=root.dataset.category||'all';
 const q=(root.querySelector('#enterpriseTemplateSearch')?.value||'').trim().toLocaleLowerCase('pt-BR');
 let visible=0;
 root.querySelectorAll('[data-template-card]').forEach(card=>{
  const show=(cat==='all'||card.dataset.category===cat)&&card.dataset.search.includes(q);
  card.hidden=!show;
  if(show)visible++;
 });
 root.querySelectorAll('[data-enterprise="filterTemplates"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.category===cat)));
 const empty=root.querySelector('#enterpriseFilterEmpty');
 if(empty)empty.hidden=visible!==0;
}
function builder(){
 const all=data.modules.filter(m=>m.status!=='archived');
 const published=all.filter(m=>m.status==='published').length;
 const drafts=all.filter(m=>m.status!=='published').length;
 const withAlerts=all.filter(m=>m.notifyOnUpdate).length;
 const stats=[
  {caption:'ABAS CRIADAS',value:all.length,description:'No espaço de trabalho',icon:'◫',tone:'violet'},
  {caption:'PUBLICADAS',value:published,description:'Acesso conforme o perfil',icon:'✓',tone:'emerald'},
  {caption:'RASCUNHOS E OCULTAS',value:drafts,description:'Sob controle dos Gestores',icon:'◌',tone:'amber'},
  {caption:'AVISOS CONFIGURADOS',value:withAlerts,description:'Abas com avisos habilitados',icon:'♧',tone:'cyan'}
 ];
 const categories=[['all','Todos'],['it','TI & Dev'],['wfm','Escalas'],['quality','Qualidade'],['operations','Gestão'],['communication','Comunicação'],['custom','Personalizado']];
 const stateNames={draft:'Rascunho',published:'Publicada',hidden:'Oculta'};
 const templateCards=templates.map(([key,title,description,phase])=>{
  const meta=builderTemplateMeta(key);
  return `<article class="eb-template-card" data-template-card data-tone="${meta.tone}" data-category="${meta.category}" data-search="${esc((title+' '+description+' '+meta.tags.join(' ')).toLocaleLowerCase('pt-BR'))}">
   <div class="eb-template-top"><span class="eb-template-icon" aria-hidden="true">${meta.icon}</span><span class="eb-template-sector">${esc(meta.sector)}</span></div>
   <div class="eb-template-copy"><h3>${esc(title)}</h3><p>${esc(description)}</p></div>
   <div class="eb-template-tags">${meta.tags.map(tag=>`<span>${esc(tag)}</span>`).join('')}</div>
   <div class="eb-template-bottom"><div class="eb-template-access"><small>PERMISSÕES</small><span>Acesso configurável por perfil</span></div><button type="button" class="eb-template-create" ${phase<=5?`data-enterprise="configure" data-template="${esc(key)}"`:'disabled'}>${phase<=5?'Configurar e criar':'Em preparação'} <span aria-hidden="true">→</span></button></div>
  </article>`;
 }).join('');
 const moduleCards=all.map(m=>{
  const proj=m.projectId?context().projects.find(p=>p.id===m.projectId)?.name||'Projeto indisponível':'Global · neste espaço';
  const accent=/^#[0-9a-fA-F]{6}$/.test(m.color||'')?m.color:'#9c8bff';
  const status=stateNames[m.status]||'Rascunho';
  return `<article class="eb-module-card" style="--eb-module-accent:${accent}">
   <div class="eb-module-top"><span class="eb-module-icon" aria-hidden="true">${esc(m.icon)}</span><span class="eb-module-status ${esc(m.status)}"><span aria-hidden="true"></span>${status}</span></div>
   <h3>${esc(m.name)}</h3><p>${esc(m.description||'Aba personalizada do espaço de trabalho.')}</p>
   <div class="eb-module-meta"><span aria-hidden="true">⌗</span>${esc(proj)}</div>
   <div class="eb-module-actions"><button type="button" data-enterprise="open" data-id="${esc(m.id)}">Abrir</button><button type="button" data-enterprise="configure" data-id="${esc(m.id)}">Configurar</button><button type="button" class="eb-module-archive" data-enterprise="archive" data-id="${esc(m.id)}">Arquivar</button></div>
  </article>`;
 }).join('');
 const members=data.members.map(m=>`<div class="enterprise-member eb-member"><span>${esc(m.email)}</span>${m.role==='manager'?'<strong>Gestor</strong>':`<select data-enterprise-member="${esc(m.email)}" aria-label="Perfil de ${esc(m.email)}"><option value="user" ${m.role==='user'?'selected':''}>Usuário</option><option value="it" ${m.role==='it'?'selected':''}>TI</option></select>`}</div>`).join('');
 const audit=data.audit.slice(0,20).map(a=>`<p class="eb-audit-item">${esc(date(a.at))} · ${esc(a.actor)} · ${esc({saveModule:'Configuração de aba',saveContent:'Edição de conteúdo',archiveModule:'Arquivamento',assignRole:'Alteração de perfil'}[a.action]||a.action)}</p>`).join('');
 layout('Construtor de Ferramentas & Módulos','Crie e personalize ferramentas operacionais, organize projetos e controle quem pode acessar cada módulo.',`
 <div id="enterpriseBuilder" class="eb-builder" data-category="all">
  <div class="eb-stats">${stats.map(x=>`<div class="eb-stat" data-tone="${x.tone}"><div><span class="eb-stat-caption">${x.caption}</span><strong>${x.value}</strong><small>${x.description}</small></div><span class="eb-stat-icon" aria-hidden="true">${x.icon}</span></div>`).join('')}</div>
  <section class="eb-section" aria-labelledby="eb-active-heading">
   <div class="eb-section-head"><div><div class="eb-kicker">GERENCIADOR DE ABAS</div><h2 id="eb-active-heading">Abas ativas no espaço <span class="eb-count">${all.length}</span></h2><p>Abra, configure, publique ou arquive os módulos já criados.</p></div></div>
   <div class="eb-module-grid">${all.length?moduleCards:`<div class="eb-empty"><div class="eb-empty-icon" aria-hidden="true">◫</div><h3>Seu espaço está pronto para a primeira ferramenta</h3><p>Comece por um template ou monte sua própria aba com as permissões que desejar.</p><button type="button" class="eb-empty-create" data-enterprise="configure">Criar minha primeira aba <span aria-hidden="true">→</span></button></div>`}</div>
  </section>
  <section class="eb-section" aria-labelledby="eb-templates-heading">
   <div class="eb-section-head eb-template-section-head"><div><div class="eb-kicker">CATÁLOGO CORPORATIVO</div><h2 id="eb-templates-heading">Biblioteca de templates <span class="eb-count">${templates.length}</span></h2><p>Modelos prontos para personalizar, com controle de acesso por perfil.</p></div><div class="eb-search-wrap"><span aria-hidden="true">⌕</span><input type="search" id="enterpriseTemplateSearch" placeholder="Buscar ferramentas..." aria-label="Buscar templates" autocomplete="off"></div></div>
   <div class="eb-filters" role="group" aria-label="Filtrar templates por categoria">${categories.map(([key,label])=>`<button type="button" data-enterprise="filterTemplates" data-category="${key}" aria-pressed="${key==='all'}">${label}</button>`).join('')}</div>
   <div class="eb-template-grid">${templateCards}</div>
   <div id="enterpriseFilterEmpty" class="eb-empty eb-filter-empty" hidden>Nenhum template corresponde aos filtros. Experimente outra categoria ou pesquisa.</div>
  </section>
  <section class="eb-section eb-team-section" aria-labelledby="eb-team-heading"><div class="eb-section-head"><div><div class="eb-kicker">GOVERNANÇA</div><h2 id="eb-team-heading">Perfis e permissões</h2><p>Gerencie o perfil corporativo dos membros do espaço, mantendo o controle de acesso do servidor.</p></div></div><div class="eb-team-panel"><div class="eb-team-note">Somente Gestores podem criar, publicar e arquivar abas. O perfil TI edita apenas os módulos nos quais recebeu permissão.</div>${members||'<p class="eb-team-empty">Adicione membros ao espaço para atribuir perfis de acesso.</p>'}</div></section>
  <details class="eb-audit"><summary>Histórico de alterações <span aria-hidden="true">⌄</span></summary><div>${audit||'<p class="eb-audit-item">Nenhuma alteração registrada.</p>'}</div></details>
 </div>`, `<span class="eb-access-pill"><i aria-hidden="true"></i> Permissões por perfil</span><button type="button" class="primary-btn eb-header-create" data-enterprise="configure"><span aria-hidden="true">＋</span> Criar nova aba / módulo</button>`);
 filterBuilderTemplates();
}
function configure(idValue,templateKey='custom'){
 const expectedVersion=data.version;
 if(!manager())return;
 const editing=!!data.modules.find(x=>x.id===idValue);
 const configPresets={
   custom:{icon:'🧩',color:'#9c8bff'},
   chat:{icon:'💬',color:'#f43f5e'},
   helpdesk:{icon:'💻',color:'#06b6d4'},
   codekb:{icon:'⚡',color:'#6366f1'},
   schedules:{icon:'🕒',color:'#a78bfa'},
   quality:{icon:'🛡️',color:'#10b981'},
   operations:{icon:'🏢',color:'#f59e0b'}
 };
 const activePreset=configPresets[templateKey]||configPresets.custom;
 const item=templates.find(t=>t[0]===templateKey);
 const m=data.modules.find(x=>x.id===idValue)||{
  template:templateKey,name:templateKey==='custom'?'':(item?.[1]||''),
  icon:activePreset.icon,color:activePreset.color,
  description:templateKey==='custom'?'':(item?.[2]||''),projectId:null,status:'draft',
  permissions:{view:['user','it','manager'],edit:['custom','quality','operations'].includes(templateKey)?['manager']:['it','manager']},
  notifyOnUpdate:true
 };
 const palette=[['#9c8bff','Roxo Nolvya'],['#06b6d4','Ciano TI'],['#10b981','Esmeralda'],['#f59e0b','Âmbar'],['#f43f5e','Rosa'],['#6366f1','Índigo']];
 const icons=['🧩','💻','🕒','🛡️','⚡','💬','🏢','📊','📁','🎧','🚨','📌'];
 const color=/^#[0-9a-f]{6}$/i.test(m.color||'')?m.color:'#9c8bff';
 const available=templates.filter(t=>t[3]<=5);
 const itCanEdit=!['custom','quality','operations'].includes(m.template||templateKey);
 bridge.modal(`
 <div class="ecm-shell">
   <header class="ecm-header">
     <div class="ecm-kicker">NOLVYA ONE <span aria-hidden="true">/</span> CONFIGURAÇÕES DE FERRAMENTAS <span class="ecm-rbac-tag">ACESSO POR PERFIL</span></div>
     <h2 id="ecm-title">${editing?'Personalizar ferramenta':'Criar e parametrizar nova aba'}</h2>
     <p>Organize identidade, visibilidade, permissões e parâmetros operacionais em um só lugar.</p>
   </header>
   <form id="enterpriseModuleForm" class="enterprise-form ecm-form" aria-labelledby="ecm-title">
     <div class="ecm-columns">
       <div class="ecm-left">
         <div class="ecm-section-label"><span class="ecm-section-number">01</span> Identidade e apresentação</div>
         <label class="ecm-field">Template base
          <select name="template" class="field" ${editing?'disabled':''}>${available.map(([key,title])=>`<option value="${esc(key)}" ${key===(m.template||'custom')?'selected':''}>${esc(title)}</option>`).join('')}</select>
         </label>
         <label class="ecm-field">Nome da aba <span class="ecm-field-caption">Visível na barra lateral</span>
          <input name="name" class="field" maxlength="100" value="${esc(m.name)}" placeholder="Ex.: Suporte de TI, Escalas, Qualidade..." required>
         </label>
         <div class="ecm-identity-block">
           <div class="ecm-mini-label">Escolha um ícone</div>
           <div class="ecm-icon-grid" role="group" aria-label="Ícones para a aba">${icons.map(symbol=>`<button type="button" class="ecm-icon-choice" data-ecm-icon="${esc(symbol)}" aria-label="Selecionar ícone ${esc(symbol)}" aria-pressed="${symbol===m.icon}">${esc(symbol)}</button>`).join('')}</div>
           <label class="ecm-custom-icon">Ícone personalizado<input name="icon" maxlength="12" value="${esc(m.icon)}" class="field" aria-label="Ícone personalizado" required></label>
           <div class="ecm-color-title"><span class="ecm-mini-label">Cor de destaque</span><span class="ecm-color-readout">${esc(color.toUpperCase())}</span></div>
           <div class="ecm-color-row" role="group" aria-label="Cores sugeridas">${palette.map(([hex,label])=>`<button type="button" class="ecm-color-choice" style="--ecm-swatch:${hex}" data-ecm-color="${hex}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${hex.toLowerCase()===color.toLowerCase()}"></button>`).join('')}<label class="ecm-custom-color" title="Escolher outra cor"><input type="color" name="color" value="${esc(color)}" aria-label="Cor personalizada"></label></div>
         </div>
         <label class="ecm-field">Descrição operacional
          <textarea name="description" class="field" maxlength="500" rows="3" placeholder="Descreva a finalidade desta ferramenta...">${esc(m.description)}</textarea>
         </label>
         <div class="ecm-paired">
           <label class="ecm-field">Escopo
             <select name="projectId" class="field"><option value="">Global · neste espaço</option>${context().projects.map(p=>`<option value="${esc(p.id)}" ${p.id===m.projectId?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
           </label>
           <label class="ecm-field">Publicação
             <select name="status" class="field"><option value="draft" ${m.status==='draft'?'selected':''}>Rascunho · Gestores</option><option value="published" ${m.status==='published'?'selected':''}>Publicada · conforme acesso</option><option value="hidden" ${m.status==='hidden'?'selected':''}>Oculta · Gestores</option></select>
           </label>
         </div>
       </div>
       <div class="ecm-right">
         <div class="ecm-section-label"><span class="ecm-section-number">02</span> Governança e configurações</div>
         <section class="ecm-preview-panel" aria-label="Prévia no menu lateral">
           <div><div class="ecm-mini-label">PRÉVIA NA BARRA LATERAL</div><p>Visualização antes da publicação</p></div>
           <div class="ecm-preview-pill" style="--ecm-preview-color:${esc(color)}"><span class="ecm-preview-icon">${esc(m.icon)}</span><b class="ecm-preview-name">${esc(m.name||'Nova ferramenta')}</b><i class="ecm-preview-status ${esc(m.status)}" aria-hidden="true"></i></div>
         </section>
         <fieldset class="ecm-panel ecm-permissions">
           <legend>Permissões por perfil</legend>
           <p>As permissões são validadas pelo servidor; apenas Gestores administram abas.</p>
           <div class="ecm-permission-table" role="group" aria-label="Matriz de acesso">
             <div class="ecm-permission-head"><span>Perfil</span><span>Visualizar</span><span>Editar conteúdo</span></div>
             ${Object.entries(roles).map(([key,name])=>`<div class="ecm-permission-row"><strong>${esc(name)}</strong><input type="checkbox" name="view-${key}" aria-label="${esc(name)}: visualizar" ${m.permissions.view.includes(key)?'checked':''} ${key==='manager'?'disabled':''}><input type="checkbox" name="edit-${key}" aria-label="${esc(name)}: editar conteúdo" ${m.permissions.edit.includes(key)?'checked':''} ${key!=='it'||!itCanEdit?'disabled':''}></div>`).join('')}
           </div>
           <small>Interações específicas, como abrir chamados, seguem as regras de cada módulo.</small>
         </fieldset>
         <section class="ecm-panel ecm-sla" aria-labelledby="ecm-sla-heading">
          <div class="ecm-panel-heading"><h3 id="ecm-sla-heading">Regras de SLA</h3><span>Horas corridas</span></div>
          <p>Os prazos configurados se aplicam aos novos chamados dos módulos de suporte.</p>
          <div class="ecm-sla-grid">${[['critical','Crítica',2],['high','Alta',8],['normal','Normal',24],['low','Baixa',48]].map(([key,label,defaultValue])=>`<label class="ecm-sla-item" data-priority="${key}">${label}<span><input name="sla-${key}" type="number" min="1" max="720" required value="${esc(m.slaHours?.[key]||defaultValue)}" aria-label="SLA ${label} em horas"><small>h</small></span></label>`).join('')}</div>
         </section>
         <section class="ecm-panel ecm-notify" aria-labelledby="ecm-notify-heading"><h3 id="ecm-notify-heading">Notificações internas</h3>
           <label class="ecm-notify-toggle"><span><strong>Notificar ao publicar ou atualizar</strong><small>Envia avisos internos conforme as permissões do módulo.</small></span><input name="notify" type="checkbox" ${m.notifyOnUpdate?'checked':''}></label>
         </section>
         <p class="ecm-guidance">Os dados e permissões são persistidos pelo servidor do Nolvya One. Nenhuma aba será publicada sem salvar.</p>
       </div>
     </div>
     <div class="ecm-form-footer"><p id="enterpriseFormError" class="enterprise-error-text" role="alert" aria-live="polite"></p><div class="ecm-form-actions"><button type="button" class="ghost-btn" data-enterprise="cancelForm">Cancelar</button><button type="submit" class="primary-btn" data-enterprise-submit>${editing?'Salvar alterações':'Salvar e criar aba'}</button></div></div>
   </form>
 </div>`,'enterprise-config-modal');
 const modal=$('#floatingRoot .enterprise-config-modal');
 if(modal)modal.setAttribute('aria-labelledby','ecm-title');
 const form=$('#enterpriseModuleForm');
 if(!form)return;
 const get=(name)=>form.elements.namedItem(name);
 const iconField=get('icon'),colorField=get('color'),nameField=get('name'),statusField=get('status'),templateField=get('template');
 function refreshPreview(){
   const p=form.querySelector('.ecm-preview-pill');
   if(p)p.style.setProperty('--ecm-preview-color',colorField.value);
   form.querySelector('.ecm-preview-icon').textContent=iconField.value||'🧩';
   form.querySelector('.ecm-preview-name').textContent=nameField.value.trim()||'Nova ferramenta';
   const dot=form.querySelector('.ecm-preview-status');dot.className='ecm-preview-status '+statusField.value;
   form.querySelector('.ecm-color-readout').textContent=colorField.value.toUpperCase();
   form.querySelectorAll('[data-ecm-icon]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ecmIcon===iconField.value)));
   form.querySelectorAll('[data-ecm-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ecmColor.toLowerCase()===colorField.value.toLowerCase())));
 }
 function refreshEditPolicy(){
   const t=templateField.value;
   const editor=get('edit-it');
   if(editor){
     const allowed=!['custom','quality','operations'].includes(t);
     editor.disabled=!allowed;
     if(!allowed)editor.checked=false;
     else if(!editing)editor.checked=true;
   }
 }
 form.addEventListener('click',e=>{
   const icon=e.target.closest('[data-ecm-icon]');
   if(icon){iconField.value=icon.dataset.ecmIcon;refreshPreview();return;}
   const colorButton=e.target.closest('[data-ecm-color]');
   if(colorButton){colorField.value=colorButton.dataset.ecmColor;refreshPreview();}
 });
 form.addEventListener('input',e=>{
   if([iconField,colorField,nameField].includes(e.target))refreshPreview();
 });
 form.addEventListener('change',e=>{
   if(e.target===statusField){refreshPreview();return;}
   if(e.target===templateField&&!editing){
     const preset=configPresets[templateField.value]||configPresets.custom;
     const selected=templates.find(t=>t[0]===templateField.value);
     nameField.value=templateField.value==='custom'?'':(selected?.[1]||'');
     get('description').value=templateField.value==='custom'?'':(selected?.[2]||'');
     iconField.value=preset.icon;
     colorField.value=preset.color;
     refreshEditPolicy();refreshPreview();
   }
   if(e.target===get('edit-it')&&e.target.checked)get('view-it').checked=true;
   if(e.target===get('view-it')&&!e.target.checked)get('edit-it').checked=false;
 });
 refreshPreview();
 form.addEventListener('submit',async e=>{
   e.preventDefault();
   const fd=new FormData(form);
   const view=['manager',...['user','it'].filter(r=>fd.has('view-'+r))];
   const edit=['manager',...(fd.has('edit-it')?['it']:[])];
   const errorNode=$('#enterpriseFormError');
   if(edit.some(r=>!view.includes(r))){errorNode.textContent='Quem edita também precisa poder visualizar.';return;}
   if(!String(fd.get('name')||'').trim()){errorNode.textContent='Informe um nome para a ferramenta.';nameField.focus();return;}
   const module={
    name:String(fd.get('name')).trim(),
    icon:fd.get('icon'),color:fd.get('color'),description:fd.get('description'),
    projectId:fd.get('projectId')||null,status:fd.get('status'),
    template:m.id?m.template:fd.get('template'),
    slaHours:Object.fromEntries(['low','normal','high','critical'].map(key=>[key,Number(fd.get('sla-'+key))])),
    permissions:{view,edit},notifyOnUpdate:fd.has('notify')
   };
   errorNode.textContent='';
   if(await mutate({action:'saveModule',expectedVersion,...(m.id?{moduleId:m.id}:{}),module},'Aba salva com sucesso.')){
     bridge.closeModal();screen='builder';draw();
   }
 });
}
function moduleView(){
 const expectedVersion=data.version;
 const m=data.modules.find(x=>x.id===moduleId);if(!can(m)){layout('Aba indisponível','Esta aba não está disponível para seu perfil.','<div class="enterprise-empty">Ela pode ter sido ocultada ou ter suas permissões alteradas.</div>');return;}
 if(['custom','chat'].includes(m.template)){window.NolvyaWorkspaceContent.render(m,{data:()=>data,manager,role,can,context,layout,mutate,dirty:value=>{dirty=value;}});return;}
 if(m.template==='operations'){window.NolvyaOperations.render(m,{data:()=>data,manager,role,context,layout,mutate,modal:bridge.modal,closeModal:bridge.closeModal});return;}
 if(m.template==='quality'){window.NolvyaQuality.render(m,{data:()=>data,manager,role,context,layout,mutate,modal:bridge.modal,closeModal:bridge.closeModal});return;}
 if(m.template==='schedules'){window.NolvyaSchedules.render(m,{data:()=>data,manager,context,layout,mutate,modal:bridge.modal,closeModal:bridge.closeModal});return;}
 if(['helpdesk','codekb'].includes(m.template)){window.NolvyaHelpdesk.render(m,{data:()=>data,role,can,manager,context,layout,mutate,modal:bridge.modal,closeModal:bridge.closeModal,notify:bridge.notify,upload});return;}
 layout(m.name,m.description||'Conteúdo compartilhado do espaço.',`<div class="enterprise-module-meta" style="--module-accent:${esc(m.color)}"><span>${esc(m.icon)}</span><b>${esc(m.projectId?context().projects.find(p=>p.id===m.projectId)?.name||'Projeto':'Global · neste espaço')}</b><small>${m.status==='published'?'Publicada':m.status==='draft'?'Rascunho':'Oculta'} · Atualizada ${esc(date(m.updatedAt))}</small></div>${can(m,'edit')?`<form id="enterpriseContentForm" class="enterprise-content-form"><label for="enterpriseContent">Conteúdo da aba</label><textarea id="enterpriseContent" class="field" maxlength="30000" rows="14" placeholder="Escreva procedimentos, orientações ou informações da equipe…">${esc(m.content)}</textarea><div class="enterprise-content-footer"><span id="enterpriseDraftStatus" role="status">Conteúdo salvo</span><button class="primary-btn" type="submit" data-enterprise-submit>Salvar conteúdo</button></div><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p></form>`:`<article class="enterprise-content">${m.content?esc(m.content):'<span class="info-note">Nenhum conteúdo publicado nesta aba ainda.</span>'}</article>`}`,manager()?`<button class="ghost-btn" data-enterprise="builder">Todas as ferramentas</button><button class="primary-btn" data-enterprise="configure" data-id="${esc(m.id)}">Configurar aba</button>`:'');
 $('#enterpriseContent')?.addEventListener('input',()=>{dirty=true;$('#enterpriseDraftStatus').textContent='Rascunho não salvo';});
 $('#enterpriseContentForm')?.addEventListener('submit',async e=>{e.preventDefault();const text=$('#enterpriseContent').value;if(await mutate({action:'saveContent',expectedVersion,moduleId:m.id,content:text},'Conteúdo salvo.'))draw();});
}
function inbox(){
 const list=notifications();layout('Notificações','Atualizações das ferramentas às quais seu perfil tem acesso.',`<div class="enterprise-inbox">${list.length?list.map(n=>`<article class="enterprise-notification ${n.readAt?'read':'unread'}"><div><small>${esc(date(n.createdAt))}</small><h3>${esc(n.title)}</h3><p>${esc(n.message)}</p><small>${n.readAt?'Lida em '+esc(date(n.readAt)):'Não lida'}</small></div><div class="enterprise-actions"><button class="ghost-btn" data-enterprise="open" data-id="${esc(n.moduleId)}">Abrir aba</button>${n.readAt?'':`<button class="primary-btn" data-enterprise="read" data-id="${esc(n.id)}">Marcar como lida</button>`}</div></article>`).join(''):'<div class="enterprise-empty">Tudo em dia. Atualizações das abas aparecerão aqui.</div>'}</div>`,list.some(n=>!n.readAt)?'<button class="ghost-btn" data-enterprise="readAll">Marcar todas como lidas</button>':'');
}

document.addEventListener('click',async e=>{
 const legacy=e.target.closest('button[data-view],button[data-action]');
 if(dirty&&legacy&&(legacy.dataset.view||['openPage','projectFocus','selectWorkspace','newPage','createWorkspace','addChild','newProject','addToProject'].includes(legacy.dataset.action))){if(!confirm('Descartar o rascunho não salvo desta ferramenta?')){e.preventDefault();e.stopImmediatePropagation();return;}dirty=false;}
 const button=e.target.closest('[data-enterprise]');if(!button)return;e.preventDefault();e.stopImmediatePropagation();const action=button.dataset.enterprise,idValue=button.dataset.id;
 if(action==='filterTemplates'){const root=$('#enterpriseBuilder');if(root){root.dataset.category=button.dataset.category||'all';filterBuilderTemplates();}}else if(action==='builder')await open('builder');else if(action==='notifications')await open('notifications');else if(action==='open')await open('module',idValue);
 else if(action==='configure'){await load();configure(idValue,button.dataset.template||'custom');}
 else if(action==='cancelForm')bridge.closeModal();
 else if(action==='resetRole'){simulation=null;chrome();draw();}
 else if(action==='refresh'){if(dirty&&!confirm('Descartar o rascunho local e carregar a versão atual?'))return;dirty=false;pending=null;await load(true);draw();}
 else if(action==='archive'){if(!manager())return;bridge.modal('<h2>Arquivar esta aba?</h2><p>A aba sairá da navegação. O conteúdo será preservado no histórico do servidor.</p><div class="modal-actions"><button class="ghost-btn" data-enterprise="cancelForm">Cancelar</button><button class="primary-btn" data-enterprise="confirmArchive" data-id="'+esc(idValue)+'" data-enterprise-submit>Arquivar aba</button></div>');}
 else if(action==='confirmArchive'){if(await mutate({action:'archiveModule',moduleId:idValue},'Aba arquivada.')){bridge.closeModal();screen='builder';draw();}}
 else if(action==='read'||action==='readAll'){const ids=action==='read'?[idValue]:notifications().filter(n=>!n.readAt).map(n=>n.id);if(await mutate({action:'markRead',ids}))draw();}
},true);
document.addEventListener('input',e=>{if(e.target.id==='enterpriseTemplateSearch')filterBuilderTemplates();});
document.addEventListener('change',async e=>{
 if(e.target.id==='enterpriseRole'){if(data?.actor.role!=='manager')return;if(dirty&&!confirm('Descartar o rascunho para simular outro perfil?')){chrome();return;}dirty=false;simulation=e.target.value==='actual'?null:e.target.value;bridge.closeModal();chrome();if(screen)draw();else bridge.refresh();}
 if(e.target.matches('[data-enterprise-member]')){if(!manager())return;await mutate({action:'assignRole',email:e.target.dataset.enterpriseMember,role:e.target.value},'Perfil atualizado.');draw();}
});
window.addEventListener('nolvya:settings',()=>{load().then(settings);});
window.addEventListener('nolvya:render',()=>{if(context().view!=='enterprise'){screen=null;dirty=false;}load().then(()=>{chrome();if(context().view==='enterprise')draw();});});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)load(true);});
setInterval(()=>{if(!document.hidden&&!busy)load(true);},10000);
load();
})();


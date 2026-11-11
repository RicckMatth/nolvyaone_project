/* Gestão da operação. O servidor valida membros, projetos, bloqueios e recibos. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const date = value => new Date(value).toLocaleString('pt-BR');
  const $ = selector => document.querySelector(selector);
  const statuses = {operational:'Operante',faulty:'Com defeito',maintenance:'Em manutenção'};
  let module,api,tab='messages';
  const messages = () => (api.data().operationMessages||[]).filter(item=>item.moduleId===module.id && (api.manager()||item.recipients.includes(api.data().actor.email)));
  const stations = () => (api.data().stations||[]).filter(item=>item.moduleId===module.id);
  function render(current,bridge){
    module=current;api=bridge;
    const manager=api.manager();
    const nav=`<div class="operations-tabs"><button class="ghost-btn ${tab==='messages'?'active':''}" data-operations="tab" data-tab="messages">Mensagens</button><button class="ghost-btn ${tab==='stations'?'active':''}" data-operations="tab" data-tab="stations">Mapa de PAs</button>${manager?`<button class="ghost-btn ${tab==='access'?'active':''}" data-operations="tab" data-tab="access">Acessos</button>`:''}</div>`;
    const actions=manager&&api.context().isServer?(tab==='messages'?'<button class="primary-btn" data-operations="compose">Nova mensagem</button>':tab==='stations'?'<button class="primary-btn" data-operations="station">Nova PA</button>':''):'';
    api.layout(module.name,module.description||'Acessos, comunicados e posições de trabalho.',(api.context().isServer?'':'<p class="info-note">Entre na versão conectada para alterar acessos e registrar operações.</p>')+nav+(tab==='access'&&manager?accessPanel():tab==='stations'?stationPanel():messagePanel()),actions);
  }
  function accessPanel(){
    const projects=api.context().projects;
    const rows=api.data().memberAccess||[];
    return `<section class="operations-panel"><h2>Controle de acessos</h2><p class="info-note">O bloqueio restringe as ferramentas corporativas deste espaço. O login e os documentos da conta permanecem sob a gestão original do espaço. Gestores são definidos pelo proprietário.</p><div class="operations-list">${rows.map(row=>`<article class="operations-card"><div><b>${esc(row.email)}</b><small>${esc(row.role==='ti_admin'?'TI Admin':row.role==='manager'?'Gestor':row.role==='it'?'TI':'Usuário')} · ${row.blocked?'Bloqueado':'Ativo'}</small></div>${row.role==='manager'?'<span>Gestor do espaço</span>':`<div class="operations-actions"><label>Perfil <select class="field" data-operations-role="${esc(row.email)}"><option value="user" ${row.role==='user'?'selected':''}>Usuário</option><option value="it" ${row.role==='it'?'selected':''}>TI</option><option value="ti_admin" ${row.role==='ti_admin'?'selected':''}>TI Admin</option></select></label><button class="ghost-btn" data-operations="access" data-email="${esc(row.email)}">Projetos e bloqueio</button></div>`}<div class="operations-projects">${row.projects===null?'Todos os projetos':row.projects.length?row.projects.map(id=>esc(projects.find(p=>p.id===id)?.name||id)).join(' · '):'Sem projetos atribuídos'}</div></article>`).join('')||'<div class="enterprise-empty">Adicione membros ao espaço para configurar acessos.</div>'}</div></section>`;
  }
  function messagePanel(){
    const all=messages().slice().reverse();
    return `<section class="operations-panel"><h2>Mensagens e comunicados</h2><div class="operations-list">${all.map(item=>`<article class="operations-card"><div class="operations-card-head"><div><small>${item.kind==='broadcast'?'Comunicado oficial':'Mensagem direta'} · ${esc(date(item.createdAt))}</small><h3>${esc(item.title)}</h3><small>De ${esc(item.sender)}</small></div><span>${item.kind==='broadcast'?'📣':'✉️'}</span></div><p>${esc(item.body)}</p>${api.manager()?`<details><summary>Destinatários e confirmações</summary>${item.recipients.map(email=>`<div class="operations-receipt"><span>${esc(email)}</span><small>${item.receipts[email]?'Confirmado em '+esc(date(item.receipts[email])):'Pendente'}</small></div>`).join('')}</details>`:item.kind==='broadcast'?(item.acknowledgedAt?`<small>Leitura confirmada em ${esc(date(item.acknowledgedAt))}</small>`:api.context().isServer?`<button class="primary-btn" data-operations="ack" data-id="${esc(item.id)}">Confirmar leitura</button>`:'<small>Entre na versão conectada para confirmar.</small>'):'<small>Mensagem recebida</small>'}</article>`).join('')||'<div class="enterprise-empty">Nenhuma mensagem disponível.</div>'}</div></section>`;
  }
  function stationPanel(){
    const rows=stations();
    return `<section class="operations-panel"><h2>Mapa de posições de atendimento</h2><div class="operations-stats">${Object.entries(statuses).map(([key,label])=>`<div><strong>${rows.filter(row=>row.status===key).length}</strong><span>${label}</span></div>`).join('')}</div><div class="operations-station-grid">${rows.map(row=>`<article class="operations-card operations-station ${esc(row.status)}"><div class="operations-card-head"><h3>${esc(row.desk)}</h3><span>${esc(statuses[row.status])}</span></div><p>${esc(row.projectId?api.context().projects.find(p=>p.id===row.projectId)?.name||row.projectId:'Global')}</p><dl><dt>PC</dt><dd>${esc(row.computer||'—')}</dd><dt>Headset</dt><dd>${esc(row.headset||'—')}</dd><dt>Ramal</dt><dd>${esc(row.extension||'—')}</dd></dl>${row.note?`<p>${esc(row.note)}</p>`:''}${api.manager()&&api.context().isServer?`<div class="operations-actions"><button class="ghost-btn" data-operations="station" data-id="${esc(row.id)}">Editar</button><button class="ghost-btn" data-operations="archive" data-id="${esc(row.id)}">Arquivar</button></div>`:''}</article>`).join('')||'<div class="enterprise-empty">Nenhuma posição cadastrada.</div>'}</div></section>`;
  }
  function accessForm(email){ const expectedVersion=api.data().version;
    const row=(api.data().memberAccess||[]).find(item=>item.email===email);if(!row)return;
    const projects=api.context().projects;
    api.modal(`<h2>Acesso de ${esc(email)}</h2><form id="operationsAccessForm" class="enterprise-form"><p class="info-note">Escolha os projetos permitidos. Projetos sem marcação deixam de aparecer nas ferramentas Enterprise.</p><fieldset><legend>Projetos</legend>${projects.map(p=>`<label class="operations-check"><input type="checkbox" name="project" value="${esc(p.id)}" ${row.projects===null||row.projects.includes(p.id)?'checked':''}> ${esc(p.name)}</label>`).join('')||'<p>Nenhum projeto neste espaço.</p>'}</fieldset><label class="operations-check"><input type="checkbox" name="blocked" ${row.blocked?'checked':''}> Bloquear acesso corporativo neste espaço</label><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p><div class="modal-actions"><button type="button" class="ghost-btn" id="operationsCancel">Cancelar</button><button class="primary-btn" data-enterprise-submit>Salvar acesso</button></div></form>`);
    $('#operationsCancel').onclick=()=>api.closeModal();
    $('#operationsAccessForm').onsubmit=async event=>{event.preventDefault();const fd=new FormData(event.currentTarget);if(await api.mutate({action:'setMemberAccess',expectedVersion,moduleId:module.id,email,projects:fd.getAll('project'),blocked:fd.has('blocked')},'Acesso atualizado.')){api.closeModal();render(module,api);}};
  }
  function compose(){ const expectedVersion=api.data().version;
    const people=(api.data().memberAccess||[]).filter(row=>row.email!==api.data().actor.email);
    api.modal(`<h2>Nova mensagem</h2><form id="operationsMessageForm" class="enterprise-form"><label>Tipo<select name="kind" id="operationsKind" class="field"><option value="direct">Mensagem direta</option><option value="broadcast">Comunicado oficial</option></select></label><label id="operationsRecipientLabel">Destinatário<select name="recipient" class="field">${people.map(row=>`<option value="${esc(row.email)}">${esc(row.email)}</option>`).join('')}</select></label><label>Título<input class="field" name="title" maxlength="160" required></label><label>Mensagem<textarea class="field" name="body" maxlength="4000" rows="5" required></textarea></label><p class="info-note">Comunicados são enviados aos membros atuais do espaço e exigem confirmação individual de leitura.</p><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p><div class="modal-actions"><button type="button" class="ghost-btn" id="operationsCancel">Cancelar</button><button class="primary-btn" data-enterprise-submit>Enviar</button></div></form>`);
    $('#operationsCancel').onclick=()=>api.closeModal();
    $('#operationsKind').onchange=event=>{$('#operationsRecipientLabel').hidden=event.target.value==='broadcast';};
    $('#operationsMessageForm').onsubmit=async event=>{event.preventDefault();const fd=new FormData(event.currentTarget);const kind=fd.get('kind');if(!confirm(kind==='broadcast'?'Enviar comunicado a todos os membros do espaço?':'Enviar mensagem direta?'))return;const input={expectedVersion,action:kind==='broadcast'?'sendBroadcast':'sendDirectMessage',moduleId:module.id,title:fd.get('title'),body:fd.get('body')};if(kind==='direct')input.recipient=fd.get('recipient');if(await api.mutate(input,'Mensagem enviada.')){api.closeModal();render(module,api);}};
  }
  function stationForm(id){ const expectedVersion=api.data().version;
    const row=stations().find(item=>item.id===id);
    const projects=api.context().projects.filter(p=>!module.projectId||p.id===module.projectId);
    api.modal(`<h2>${row?'Editar PA':'Nova PA'}</h2><form id="operationsStationForm" class="enterprise-form"><label>Posição<input class="field" name="desk" maxlength="80" required value="${esc(row?.desk||'')}"></label><label>Projeto<select class="field" name="projectId"><option value="">Global</option>${projects.map(p=>`<option value="${esc(p.id)}" ${p.id===row?.projectId?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><div class="enterprise-form-row"><label>PC<input class="field" name="computer" maxlength="100" value="${esc(row?.computer||'')}"></label><label>Headset<input class="field" name="headset" maxlength="100" value="${esc(row?.headset||'')}"></label></div><label>Ramal<input class="field" name="extension" maxlength="60" value="${esc(row?.extension||'')}"></label><label>Status<select class="field" name="status">${Object.entries(statuses).map(([key,label])=>`<option value="${key}" ${key===row?.status?'selected':''}>${label}</option>`).join('')}</select></label><label>Observação<textarea class="field" name="note" maxlength="500">${esc(row?.note||'')}</textarea></label><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p><div class="modal-actions"><button type="button" class="ghost-btn" id="operationsCancel">Cancelar</button><button class="primary-btn" data-enterprise-submit>Salvar PA</button></div></form>`);
    $('#operationsCancel').onclick=()=>api.closeModal();
    $('#operationsStationForm').onsubmit=async event=>{event.preventDefault();const fd=new FormData(event.currentTarget);const input={action:'saveStation',expectedVersion,moduleId:module.id,...(row?{stationId:row.id}:{}),desk:fd.get('desk'),projectId:fd.get('projectId')||null,computer:fd.get('computer'),headset:fd.get('headset'),extension:fd.get('extension'),status:fd.get('status'),note:fd.get('note')};if(await api.mutate(input,'PA salva.')){api.closeModal();render(module,api);}};
  }
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-operations]');if(!button)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!module||!api)return;
    const action=button.dataset.operations;
    if(action==='tab'){tab=button.dataset.tab;render(module,api);}
    if(action==='access'&&api.manager()&&api.context().isServer)accessForm(button.dataset.email);
    if(action==='compose'&&api.manager()&&api.context().isServer)compose();
    if(action==='station'&&api.manager()&&api.context().isServer)stationForm(button.dataset.id);
    if(action==='archive'&&api.manager()&&api.context().isServer&&confirm('Arquivar esta posição de atendimento?')){if(await api.mutate({action:'archiveStation',moduleId:module.id,stationId:button.dataset.id},'PA arquivada.'))render(module,api);}
    if(action==='ack'&&api.context().isServer&&confirm('Confirmar leitura deste comunicado?')){if(await api.mutate({action:'acknowledgeBroadcast',moduleId:module.id,messageId:button.dataset.id},'Leitura confirmada.'))render(module,api);}
  },true);
  document.addEventListener('change',async event=>{
    const select=event.target.closest('[data-operations-role]');
    if(!select||!api?.manager()||!api.context().isServer)return;
    if(await api.mutate({action:'assignRole',email:select.dataset.operationsRole,role:select.value},'Perfil atualizado.'))render(module,api);
    else render(module,api);
  });
  window.NolvyaOperations=Object.freeze({render});
})();


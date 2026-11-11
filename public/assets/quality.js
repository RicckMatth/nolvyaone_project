/* Monitoria de qualidade. Toda gravação é validada pelo servidor. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const date = value => value ? new Date(value).toLocaleString('pt-BR') : 'Pendente';
  const $ = selector => document.querySelector(selector);
  let module, api;
  const rows = () => (api.data().qualityReviews || []).filter(row => row.moduleId === module.id && (api.manager() || (module.status === 'published' && row.status === 'published' && row.employee === api.data().actor.email)));
  function render(current, bridge) {
    module=current;api=bridge;
    const all=rows(), manager=api.manager(), online=api.context().isServer;
    const published=all.filter(row=>row.status==='published');
    const average=published.length?Math.round(published.reduce((sum,row)=>sum+row.score,0)/published.length):null;
    const pending=published.filter(row=>!row.acknowledgedAt).length;
    const cards=all.slice().reverse().map(row=>`<article class="quality-card"><div class="quality-card-head"><div><small>${esc(row.status==='draft'?'Rascunho':'Publicado em '+date(row.publishedAt))}</small><h3>${esc(row.subject)}</h3><p>${esc(row.employee)}</p></div><strong class="quality-score">${row.score}%</strong></div><div class="quality-bar"><span style="width:${row.score}%"></span></div><p>${esc(row.feedback||'Feedback pendente')}</p>${row.actionPlan?`<p><b>Plano de ação:</b> ${esc(row.actionPlan)}</p>`:''}<details><summary>Checklist e não conformidades</summary>${row.items.map(item=>`<div class="quality-item"><span>${item.compliant?'✓':'✕'} ${esc(item.label)} · peso ${item.weight}</span>${item.note?`<small>${esc(item.note)}</small>`:''}</div>`).join('')}</details><div class="quality-card-foot">${row.status==='draft'?`<button class="ghost-btn" data-quality="edit" data-id="${esc(row.id)}">Editar</button><button class="primary-btn" data-quality="publish" data-id="${esc(row.id)}">Publicar feedback</button>`:row.acknowledgedAt?`<span>Ciência registrada por ${esc(row.acknowledgedBy)} em ${esc(date(row.acknowledgedAt))}${row.response?` · Resposta: ${esc(row.response)}`:''}</span>`:manager?'<span>Aguardando ciência do colaborador</span>':online?`<button class="primary-btn" data-quality="ack" data-id="${esc(row.id)}">Dar ciência</button>`:'<span>Entre na versão conectada para registrar ciência.</span>'}</div></article>`).join('');
    api.layout(module.name,module.description||'Avaliações, não conformidades e feedbacks.',`<div class="quality-summary"><div><strong>${published.length}</strong><span>Avaliações publicadas</span></div><div><strong>${average===null?'—':average+'%'}</strong><span>Média de qualidade</span></div><div><strong>${pending}</strong><span>Aguardando ciência</span></div></div>${!api.context().isServer?'<p class="info-note">Entre na versão conectada para salvar avaliações e registrar ciência.</p>':''}<section class="quality-list">${cards||'<div class="enterprise-empty">Nenhuma avaliação disponível.</div>'}</section>`,manager&&api.context().isServer?'<button class="primary-btn" data-quality="new">Nova avaliação</button>':'');
  }
  function form(row) { const expectedVersion=api.data().version;
    const members=(api.data().members||[]).filter(person=>person.role!=='manager');
    const items=row?.items||[{label:'Identificação e abertura',weight:1,compliant:true,note:''},{label:'Conformidade do processo',weight:1,compliant:true,note:''},{label:'Comunicação e encerramento',weight:1,compliant:true,note:''}];
    api.modal(`<h2>${row?'Editar monitoria':'Nova monitoria'}</h2><form id="qualityForm" class="enterprise-form"><label>Colaborador<select name="employee" class="field" required>${members.map(person=>`<option value="${esc(person.email)}" ${person.email===row?.employee?'selected':''}>${esc(person.email)}</option>`).join('')}</select></label><label>Atendimento ou processo<input class="field" name="subject" maxlength="160" required value="${esc(row?.subject||'')}"></label><fieldset><legend>Checklist de conformidade</legend><div id="qualityItems">${items.map(item=>itemForm(item)).join('')}</div><button type="button" class="ghost-btn" id="qualityAdd">Adicionar critério</button></fieldset><label>Feedback<textarea class="field" name="feedback" maxlength="3000" rows="3">${esc(row?.feedback||'')}</textarea></label><label>Plano de ação<textarea class="field" name="actionPlan" maxlength="3000" rows="3">${esc(row?.actionPlan||'')}</textarea></label><p class="info-note">A nota é calculada automaticamente pelos pesos dos critérios. Descreva cada não conformidade; avaliações abaixo de 100% exigem plano de ação para publicação.</p><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p><div class="modal-actions"><button type="button" class="ghost-btn" id="qualityCancel">Cancelar</button><button class="primary-btn" data-enterprise-submit>Salvar rascunho</button></div></form>`,'enterprise-config-modal');
    $('#qualityCancel').onclick=()=>api.closeModal();
    $('#qualityAdd').onclick=()=>{if($('#qualityItems').children.length<20)$('#qualityItems').insertAdjacentHTML('beforeend',itemForm({label:'',weight:1,compliant:true,note:''}));};
    $('#qualityForm').onsubmit=async event=>{event.preventDefault();const fields=[...$('#qualityItems').children].map(el=>({label:el.querySelector('[data-field="label"]').value,weight:Number(el.querySelector('[data-field="weight"]').value),compliant:el.querySelector('[data-field="compliant"]').checked,note:el.querySelector('[data-field="note"]').value}));const fd=new FormData(event.currentTarget);const ok=await api.mutate({action:'saveQualityReview',expectedVersion,moduleId:module.id,...(row?{reviewId:row.id}:{}),employee:fd.get('employee'),subject:fd.get('subject'),items:fields,feedback:fd.get('feedback'),actionPlan:fd.get('actionPlan')},'Avaliação salva como rascunho.');if(ok){api.closeModal();render(module,api);}};
  }
  function itemForm(item){return `<div class="quality-form-item"><input class="field" data-field="label" aria-label="Critério" maxlength="120" required placeholder="Critério" value="${esc(item.label)}"><input class="field" data-field="weight" aria-label="Peso" type="number" min="1" max="10" required value="${item.weight}"><label><input data-field="compliant" type="checkbox" ${item.compliant?'checked':''}> Conforme</label><input class="field" data-field="note" aria-label="Observação ou não conformidade" maxlength="500" placeholder="Descreva a não conformidade" value="${esc(item.note)}"></div>`;}
  document.addEventListener('click',async event=>{
    const button=event.target.closest('[data-quality]');if(!button)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!module||!api)return;
    const row=rows().find(item=>item.id===button.dataset.id);
    if(button.dataset.quality==='new'&&api.manager()&&api.context().isServer)form(null);
    if(button.dataset.quality==='edit'&&api.manager()&&row?.status==='draft')form(row);
    if(button.dataset.quality==='publish'&&api.manager()&&row?.status==='draft'){
      if(!confirm('Publicar este feedback e notificar o colaborador?'))return;
      if(await api.mutate({action:'publishQualityReview',moduleId:module.id,reviewId:row.id},'Feedback publicado.'))render(module,api);
    }
    if(button.dataset.quality==='ack'&&row?.status==='published'){
      api.modal(`<h2>Registrar ciência do feedback</h2><p>Confirmo que li a avaliação de ${esc(row.subject)}. A ciência registra minha conta e o horário do servidor; ela não significa concordância com a nota.</p><label>Resposta opcional<textarea class="field" id="qualityResponse" maxlength="2000" rows="3"></textarea></label><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p><div class="modal-actions"><button class="ghost-btn" id="qualityCancel">Cancelar</button><button class="primary-btn" id="qualityConfirm" data-enterprise-submit>Dar ciência</button></div>`);
      $('#qualityCancel').onclick=()=>api.closeModal();
      $('#qualityConfirm').onclick=async()=>{if(await api.mutate({action:'acknowledgeQualityReview',moduleId:module.id,reviewId:row.id,response:$('#qualityResponse').value},'Ciência registrada.')){api.closeModal();render(module,api);}};
    }
  },true);
  window.NolvyaQuality=Object.freeze({render});
})();


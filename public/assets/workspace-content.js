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
  function render(current,bridge){
    if(module?.id!==current.id)editing=false;
    module=current;api=bridge;
    if(!api.can(module,'edit'))editing=false;
    if(module.template==='chat'){chat();return;}
    if(!editing){draft=structuredClone(module.blocks??(module.content?[{type:'text',text:module.content,url:''}]:[]));layout=module.layout||'document';version=api.data().version;}
    const editable=api.can(module,'edit');
    const actions=editable?`<button class="${editing?'primary-btn':'ghost-btn'}" data-workspace="${editing?'save':'edit'}">${editing?'Salvar alterações':'Editar página'}</button>${editing?'<button class="ghost-btn" data-workspace="cancel">Cancelar</button>':''}`:'';
    const toolbar=editing?`<div class="workspace-toolbar"><label>Organização <select id="workspaceLayout" class="field">${[['document','Documento'],['cards','Cards'],['columns','Duas colunas']].map(([key,name])=>`<option value="${key}" ${layout===key?'selected':''}>${name}</option>`).join('')}</select></label><div class="workspace-palette">${Object.entries(names).map(([key,name])=>`<button class="ghost-btn" data-workspace="add" data-type="${key}">+ ${name}</button>`).join('')}</div></div>`:'';
    api.layout(module.name,module.description||'Um espaço para organizar o que importa.',toolbar+`<div class="workspace-blocks ${esc(layout)}">${draft.map((item,index)=>editing?`<section class="workspace-edit-block"><div class="workspace-block-tools"><span>${names[item.type]}</span><button class="ghost-btn" data-workspace="up" data-index="${index}" aria-label="Mover bloco para cima" ${index===0?'disabled':''}>↑</button><button class="ghost-btn" data-workspace="down" data-index="${index}" aria-label="Mover bloco para baixo" ${index===draft.length-1?'disabled':''}>↓</button><button class="ghost-btn" data-workspace="remove" data-index="${index}">Remover</button></div>${item.type==='divider'?'<hr>':`<label>${item.type==='image'?'Legenda':item.type==='checklist'?'Um item por linha':'Conteúdo'}<textarea class="field" data-block-text="${index}" rows="${item.type==='heading'?2:4}">${esc(item.text)}</textarea></label>${['image','links'].includes(item.type)?`<label>Endereço HTTPS<input class="field" data-block-url="${index}" type="url" value="${esc(item.url)}" placeholder="https://"></label>`:''}`}</section>`:`<section class="workspace-block">${block(item)}</section>`).join('')||`<div class="workspace-empty"><h2>Construa sua página</h2><p>Organize textos, imagens, listas e links em um documento ou painel de cards.</p>${editable?'<button class="primary-btn" data-workspace="edit">Adicionar conteúdo</button>':''}</div>`}</div><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p>`,actions);
    if(editing)$('#workspaceLayout').onchange=e=>{layout=e.target.value;api.dirty(true);render(module,api);};
  }
  function chat(){
    const inputBefore=$('#workspaceChatInput');
    const focused=inputBefore===document.activeElement;
    const selection=focused?[inputBefore.selectionStart,inputBefore.selectionEnd]:null;
    const list=(api.data().chatMessages||[]).filter(item=>item.moduleId===module.id);
    const saved=$('#workspaceChatInput')?.value||'';
    api.layout(module.name,module.description||'Conversa da equipe · mensagens compartilhadas neste canal.',`<section class="workspace-chat"><div class="workspace-chat-history" role="log" aria-label="Mensagens do canal">${list.map(item=>`<article class="workspace-message ${item.sender===api.data().actor.email?'own':''}"><header><b>${esc(item.sender)}</b><time>${esc(new Date(item.createdAt).toLocaleString('pt-BR'))}</time></header><p>${esc(item.body)}</p></article>`).join('')||'<div class="workspace-empty"><h2>Comece a conversa</h2><p>Todos os membros com acesso a esta aba podem participar.</p></div>'}</div><form id="workspaceChatForm"><label class="field-label" for="workspaceChatInput">Sua mensagem</label><textarea id="workspaceChatInput" class="field" maxlength="4000" rows="3" required placeholder="Escreva para a equipe…">${esc(saved)}</textarea><div class="workspace-chat-footer"><span>Visível aos membros deste canal</span><button class="primary-btn" data-enterprise-submit ${module.status!=='published'?'disabled':''}>Enviar mensagem</button></div><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p></form></section>`);
    $('#workspaceChatForm').onsubmit=async e=>{e.preventDefault();if(await api.mutate({action:'sendChatMessage',moduleId:module.id,body:$('#workspaceChatInput').value},'Mensagem enviada.')){$('#workspaceChatInput').value='';api.dirty(false);chat();}};
    if(focused){$('#workspaceChatInput').focus();$('#workspaceChatInput').setSelectionRange(...selection);}
  }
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
    if(action==='save'){if(!await api.mutate({action:'saveBlocks',moduleId:module.id,blocks:draft,layout,expectedVersion:version},'Página salva.'))return;editing=false;module=api.data().modules.find(m=>m.id===module.id);api.dirty(false);}
    render(module,api);
  });
  window.NolvyaWorkspaceContent={render};
})();


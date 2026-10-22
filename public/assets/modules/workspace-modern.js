(function(){
 'use strict';
 // Move the stylesheet behind the existing embedded rules without changing the nonce policy.
 const style=document.querySelector('link[href="/assets/workspace-modern.css"]');if(style)document.head.append(style);
 const scheme=matchMedia('(prefers-color-scheme: light)');
 const applySystemTheme=()=>{if(AppState?.settings?.theme==='System')document.body.dataset.theme=scheme.matches?'Light':'Dark'};
 const oldShell=renderShell;renderShell=function(){oldShell();applySystemTheme()};
 scheme.addEventListener('change',applySystemTheme);
 const pt=()=>currentLocale()==='pt-BR';const L=(a,b)=>pt()?a:b;
 homePage=function(){
  const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
  const projects=AppState.projects.filter(p=>!p.archived),tasks=AppState.tasks.filter(t=>!t.archived),pending=tasks.filter(t=>t.status!=='Done');
  const overdue=pending.filter(t=>t.dueDate&&Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)?t.dueDate+'T00:00:00':t.dueDate)<today);
  const completed=new Set(AppState.events.filter(e=>e.type==='task_completed'&&Date.parse(e.timestamp)>=Date.now()-7*864e5&&Date.parse(e.timestamp)<=Date.now()&&tasks.some(t=>t.id===e.entityId)).map(e=>e.entityId)).size;
  const metrics=[[projects.length,L('Projetos não arquivados','Unarchived projects')],[completed,L('Tarefas concluídas · 7 dias','Tasks completed · 7 days')],[overdue.length,L('Tarefas atrasadas','Overdue tasks')],[pending.filter(t=>t.status==='Blocked').length,L('Tarefas bloqueadas','Blocked tasks')]];
  const upcoming=pending.filter(t=>t.dueDate).sort((a,b)=>Date.parse(a.dueDate)-Date.parse(b.dueDate)).slice(0,5);
  const priority=projects.slice().sort((a,b)=>projectTasks(b.id).filter(t=>t.status==='Blocked').length-projectTasks(a.id).filter(t=>t.status==='Blocked').length).slice(0,5);
  const greeting=now.getHours()<12?L('Bom dia','Good morning'):now.getHours()<18?L('Boa tarde','Good afternoon'):L('Boa noite','Good evening');
  return head(L('CENTRAL DE TRABALHO','WORKSPACE OVERVIEW'),`${greeting}, ${esc(AppState.user.name)}.`,L('O que precisa da sua atenção, em um só lugar.','What needs your attention, in one place.'),button(L('+ Criar projeto','+ Create project'),'new-project','primary'))+
  `<div class="command-metrics">${metrics.map(([value,label])=>`<article class="command-metric"><small>${label}</small><strong>${value}</strong></article>`).join('')}</div><div class="command-links"><a href="#/projects">${L('Explorar projetos','Explore projects')} →</a><a href="#/spreadsheets">${L('Abrir planilhas','Open spreadsheets')} →</a><a href="#/notes">${L('Minhas notas','My notes')} →</a><a href="#/bills">${L('Contas e vencimentos','Bills and due dates')} →</a></div><div class="command-layout"><section class="panel"><h2>${L('Próximas entregas','Upcoming tasks')}</h2><div class="command-list">${upcoming.map(t=>`<div class="command-item"><div><a href="#/entity/${encodeURIComponent(t.id)}">${esc(entityName(t))}</a><small>${esc(t.dueDate)} · ${esc(labelStatus(t.status))}</small></div>${badge(labelPriority(t.priority))}</div>`).join('')||`<p class="meta">${L('Nenhuma tarefa com prazo pendente.','No pending tasks with a due date.')}</p>`}</div></section><section class="panel"><h2>${L('Projetos em foco','Projects in focus')}</h2>${priority.map(p=>`<div class="command-item"><div><a href="#/projects/${encodeURIComponent(p.id)}">${esc(p.name)}</a><small>${projectTasks(p.id).filter(t=>t.status!=='Done').length} ${L('tarefas pendentes','pending tasks')}</small></div><div><small>${projectProgress(p.id)}%</small><progress class="command-progress" max="100" value="${projectProgress(p.id)}" aria-label="${esc(p.name)}"></progress></div></div>`).join('')||`<p class="meta">${L('Seu primeiro projeto começa aqui.','Your first project starts here.')}</p>`}</section></div><details><summary>${L('Explorar meu mapa de conexões','Explore my relationship map')}</summary>${graphMarkup('worldGraph',true)}</details>`;
 };
 // The backend remains authoritative; the view must not invite prohibited edits.
 const readonly=!['owner','admin','member'].includes(NolvyaServer.boot.workspace?.role);
 if(readonly){
  const writes=new Set([...mutatingActions,'undo','redo','save-flow','flow-add','flow-edit-node','flow-remove-node','flow-connect-form','flow-unlink','bill-new','bill-edit','bill-delete','bill-toggle-paid','note-new','note-add','note-delete','nb-up','nb-down','reset','import','onboard-finish','save-entity','confirm-delete']);
  function lock(root=document){root.querySelectorAll('[data-action]').forEach(el=>{if(writes.has(el.dataset.action)){el.hidden=true;if(el.tagName==='BUTTON')el.disabled=true}});root.querySelectorAll('[data-task-status], [draggable="true"]').forEach(el=>{if('disabled' in el)el.disabled=true;el.draggable=false});}
  for(const event of ['click','submit','change'])document.addEventListener(event,e=>{const el=e.target.closest('[data-action],[data-task-status]');if(event==='submit'||el&&(writes.has(el.dataset.action)||el.hasAttribute('data-task-status'))){e.preventDefault();e.stopImmediatePropagation();toast(L('Este workspace é somente leitura.','This workspace is read-only.'),'info')}},true);
  const renderPrevious=render;render=function(){renderPrevious();lock();};
  StorageService.save=function(){return;};
  new MutationObserver(()=>lock()).observe(document.body,{childList:true,subtree:true});
 }
})();

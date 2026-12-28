(()=>{'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():'id-'+Date.now().toString(36)+Math.random().toString(36).slice(2);
const today=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return v.year+'-'+v.month+'-'+v.day};
const brDate=v=>{if(!v)return 'Sem data';let d=new Date(v+'T12:00:00');return Number.isNaN(+d)?v:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});};
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const icon=(n)=>'<svg class="icon"><use href="#i-'+n+'"/></svg>';
const rtIcon=(kind)=>{const paths={check:'M5 12l4 4L19 6',water:'M12 3s-5 5.2-5 9a5 5 0 0010 0c0-3.8-5-9-5-9z',book:'M4 5.5A2.5 2.5 0 016.5 3H20v16H6.5A2.5 2.5 0 014 16.5v-11zM8 7h8M8 11h8',dumbbell:'M6 9v6M9 7v10M15 7v10M18 9v6M3 11h18',study:'M4 5h16v14H4zM8 9h8M8 13h5',work:'M5 7h14v12H5zM9 7V5h6v2M8 11h8',calendar:'M5 5h14v14H5zM8 3v4M16 3v4M5 10h14',target:'M12 4a8 8 0 108 8M12 8a4 4 0 104 4',spark:'M12 3l1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z',default:'M12 4v16M4 12h16'};return '<span class="rt-icon rt-icon-'+kind+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[kind]||paths.default)+'"></path></svg></span>';};
const rtTaskKind=x=>{const s=((x?.title||'')+' '+(x?.category||'')).toLowerCase();if(/água|beber|hidr/.test(s))return 'water';if(/ler|livro|leitura|estud|curso|inglês|ingles/.test(s))return /estud|curso|inglês|ingles/.test(s)?'study':'book';if(/exerc|treino|academ|corrida|caminh/.test(s))return 'dumbbell';if(/reuni|trabalho|projeto|relat|apresent/.test(s))return 'work';if(/meta|objetivo|planej/.test(s))return 'target';return 'check';};
const rtHabitKind=h=>{const s=((h?.name||'')+' '+(h?.unit||'')).toLowerCase();if(/água|beber|hidr/.test(s))return 'water';if(/ler|livro|leitura/.test(s))return 'book';if(/exerc|treino|academ|corrida/.test(s))return 'dumbbell';if(/estud|curso|idioma/.test(s))return 'study';return 'spark';};
const types={task:{title:'Tarefa',plural:'tarefas',store:'tasks',fields:[['title','Título','text',1],['description','Detalhes','textarea'],['dueDate','Data','date'],['time','Horário','time'],['priority','Prioridade','select',['Baixa','Média','Alta']],['category','Categoria','text'],['projectId','Projeto','text']]},project:{title:'Projeto',plural:'projetos',store:'projects',fields:[['name','Nome','text',1],['description','Descrição','textarea'],['dueDate','Prazo','date'],['status','Status','select',['Ativo','Pausado','Concluído']],['color','Cor','color'],['icon','Ícone','text']]},note:{title:'Anotação',plural:'anotações',store:'notes',fields:[['title','Título','text',1],['content','Conteúdo','textarea',1],['pinned','Fixar no início','checkbox']]},goal:{title:'Objetivo',plural:'objetivos',store:'goals',fields:[['name','Objetivo','text',1],['type','Tipo','select',['Pessoal','Financeiro','Hábito']],['target','Meta','number',1],['current','Progresso atual','number'],['unit','Unidade','text'],['dueDate','Prazo','date']]},transaction:{title:'Lançamento',plural:'lançamentos',store:'transactions',fields:[['description','Descrição','text',1],['type','Movimentação','select',['Despesa','Receita']],['amount','Valor (R$)','number',1],['category','Categoria','text'],['date','Data','date',1],['note','Observação','textarea']]},reminder:{title:'Lembrete',plural:'lembretes',store:'reminders',fields:[['title','Lembrete','text',1],['date','Data','date',1],['time','Horário','time'],['repeat','Repetição','select',['Não repetir','Diário','Semanal','Mensal']],['category','Categoria','text'],['completed','Concluído','checkbox']]}};
let bridge=()=>window.NolvyaBridge;let data=()=>{let b=bridge();let st=b?.state?.();if(!st)return null;if(!st.personal)st.personal={tasks:[],projects:[],notes:[],goals:[],transactions:[],reminders:[]};for(const t of Object.values(types)){if(!Array.isArray(st.personal[t.store]))st.personal[t.store]=[];if(Array.isArray(st.personal[t.plural])&&st.personal[t.plural].length){st.personal[t.store].push(...st.personal[t.plural]);delete st.personal[t.plural];}}return st.personal;};
let active='home',query='',working=false;
const routineState={date:today(),tab:'day',priority:'Todas'};
const projectState={status:'Todos',sort:'recent',layout:'grid',selectedId:null,detailTab:'tasks',taskFilter:'open'};
const timerState={minutes:25,seconds:25*60,running:false,taskId:null,interval:null};
function parseDate(s){return new Date((s||today())+'T12:00:00');}
function fmtDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function addDays(s,n){const d=parseDate(s);d.setDate(d.getDate()+n);return fmtDate(d);}
function addMonths(s,n){const d=parseDate(s),day=d.getDate();d.setMonth(d.getMonth()+n);if(d.getDate()!==day)d.setDate(0);return fmtDate(d);}
function weekDays(s){const d=parseDate(s),dow=(d.getDay()+6)%7,mon=new Date(d);mon.setDate(d.getDate()-dow);return Array.from({length:7},(_,i)=>{const x=new Date(mon);x.setDate(mon.getDate()+i);return fmtDate(x);});}
function reminderMatchesDate(r,dk){if(r.completed)return false;if(!r.date)return dk===today();if(r.date===dk)return true;if(dk<r.date)return false;if(r.repeat==='Diário')return true;if(r.repeat==='Semanal')return parseDate(r.date).getDay()===parseDate(dk).getDay();if(r.repeat==='Mensal')return parseDate(r.date).getDate()===parseDate(dk).getDate();return false;}
function nextOccurrence(r){const base=r.date||today();if(r.repeat==='Diário')return addDays(base,1);if(r.repeat==='Semanal')return addDays(base,7);if(r.repeat==='Mensal')return addMonths(base,1);return null;}
function fmtTimer(sec){const s=Math.max(0,sec|0);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function playChime(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=660;g.gain.setValueAtTime(0.08,ctx.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.55);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+0.55);}catch(_){}}
function stopTimer(){if(timerState.interval){clearInterval(timerState.interval);timerState.interval=null;}timerState.running=false;}
function startTimer(){if(timerState.running)return;if(timerState.seconds<=0)timerState.seconds=timerState.minutes*60;timerState.running=true;timerState.interval=setInterval(()=>{timerState.seconds--;const el=$('[data-routine-timer-display]');if(el)el.textContent=fmtTimer(timerState.seconds);if(timerState.seconds<=0){stopTimer();playChime();bridge()?.notify?.('Bloco de foco concluído.');render();}},1000);}
const rows=(key)=>data()?.[types[key].store]||[];
function save(){bridge()?.save?.();}
function title(view){return({home:'Visão geral',routine:'Minha rotina',projects:'Projetos',notes:'Anotações',goals:'Objetivos',finance:'Finanças',reminders:'Lembretes',search:'Buscar'})[view]||'Visão geral';}
function empty(label,btn){return '<div class="life-empty"><b>Ainda não há '+label+'.</b>Adicione o primeiro item para começar.<br><button class="life-btn small primary" data-life-add="'+btn+'" style="margin-top:13px">＋ Adicionar</button></div>'}
function head(eyebrow,h1,sub,actions=''){return '<header class="life-heading"><div><p class="life-eyebrow">'+eyebrow+'</p><h1>'+h1+'</h1><p>'+sub+'</p></div><div class="life-actions">'+actions+'</div></header>'}
function addButton(key,label){return '<button class="life-btn primary" data-life-add="'+key+'">＋ '+label+'</button>'}
function stat(label,value,caption,ico){return '<article class="life-card life-stat"><span class="label">'+label+'</span><strong>'+value+'</strong><small>'+caption+'</small><span class="stat-icon">'+icon(ico)+'</span></article>'}
function todo(item){return '<div class="life-row '+(item.completed?'life-done':'')+'"><input class="life-check" type="checkbox" data-life-toggle="task" data-id="'+esc(item.id)+'" '+(item.completed?'checked':'')+'><div class="life-row-main"><strong>'+esc(item.title)+'</strong><small>'+esc(item.time||'')+(item.time?' · ':'')+esc(item.category||'Sem categoria')+(item.dueDate?' · '+brDate(item.dueDate):'')+'</small></div><span class="life-badge '+(item.priority==='Alta'?'high':'')+'">'+esc(item.priority||'Média')+'</span><button class="life-link" data-life-edit="task" data-id="'+esc(item.id)+'">Editar</button></div>'}
function reminderItem(x){const d=x.date?new Date(x.date+'T12:00:00'):new Date();return '<div class="life-agenda-item"><span class="life-agenda-time">'+esc(x.time||'—')+'</span><div><strong>'+esc(x.title)+'</strong><small>'+brDate(x.date)+(x.category?' · '+esc(x.category):'')+'</small></div></div>'}
function legacyRenderHome(){
 const p=data(),tasks=p.tasks||[],projects=p.projects||[],reminders=p.reminders||[],notes=p.notes||[],goals=p.goals||[];
 const now=new Date(),todayKey=today(),first=(window.__NEXT_BOOTSTRAP__?.name||'Erick Matheus').trim().split(/\s+/)[0]||'Erick';
 const weekday=now.toLocaleDateString('pt-BR',{weekday:'long'}).toUpperCase(),dateLabel=now.toLocaleDateString('pt-BR',{day:'2-digit'}).toUpperCase()+' '+now.toLocaleDateString('pt-BR',{month:'short'}).replace('.','').toUpperCase()+' '+now.getFullYear();
 const done=tasks.filter(x=>x.completed).length,total=tasks.length,percent=total?Math.round(done/total*100):0;
 const todayTasks=tasks.filter(x=>!x.dueDate||x.dueDate===todayKey).sort((a,b)=>Number(a.completed)-Number(b.completed)).slice(0,4);
 const showTasks=todayTasks.length?todayTasks:tasks.filter(x=>!x.completed).slice(0,4);
 const agenda=reminders.filter(x=>!x.completed).sort((a,b)=>((a.date||'').localeCompare(b.date||''))||((a.time||'').localeCompare(b.time||''))).filter(x=>!x.date||x.date>=todayKey).slice(0,2);
 const note=notes.find(x=>x.pinned)||notes[0]||null,goal=goals[0]||null;
 const dayBars=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const key=d.toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});const n=tasks.filter(x=>x.completed&&x.dueDate===key).length;return '<i style="height:'+Math.max(8,Math.min(100,n*28))+'%"></i>'}).join('');
 const taskRows=showTasks.length?showTasks.map(x=>{const project=projects.find(y=>y.id===x.projectId);const meta=project?.name||x.category||'Pessoal';const tag=x.category||(project?'Projeto':'Pessoal');return '<div class="life-home-task '+(x.completed?'is-done':'')+'"><button class="life-home-check" data-life-toggle="task" data-id="'+esc(x.id)+'" aria-label="'+(x.completed?'Reabrir tarefa':'Concluir tarefa')+'">'+(x.completed?'✓':'')+'</button><div class="life-home-task-copy"><b>'+esc(x.title)+'</b><small>'+esc(meta)+'</small></div><span class="life-home-tag '+(project?'is-project':'')+'">'+esc(tag.toUpperCase())+'</span><span class="life-home-time">'+esc(x.completed?'Concluído':x.time||'Hoje')+'</span></div>'}).join(''):'<div class="life-home-empty">Nada pendente para hoje. Adicione uma tarefa e organize seu próximo passo.</div>';
 const agendaHtml=agenda.length?agenda.map((x,i)=>'<div class="life-home-event"><span class="life-home-event-time">'+esc(x.time||'—')+'</span><i class="life-home-event-bar event-'+i+'"></i><div><b>'+esc(x.title)+'</b><small>'+esc(x.category||'Lembrete pessoal')+(x.date&&x.date!==todayKey?' · '+brDate(x.date):'')+'</small></div></div>').join(''):'<div class="life-home-empty compact">Sua agenda está livre. <button class="life-link" data-life-add="reminder">Adicionar lembrete</button></div>';
 const noteText=note?.content||'Pequenos passos também levam a lugares grandes.';
 const projectHtml=projects.slice(0,2).map(x=>{const linked=tasks.filter(t=>t.projectId===x.id);const pct=linked.length?Math.round(linked.filter(t=>t.completed).length/linked.length*100):0;return '<div class="life-home-project"><span class="life-home-project-icon">'+esc(x.icon||x.name.slice(0,1).toUpperCase())+'</span><span class="life-home-project-copy"><b>'+esc(x.name)+'</b><small>'+esc(x.description||'Projeto pessoal')+'</small></span><span class="life-home-mini-progress"><i style="width:'+pct+'%"></i></span><span class="life-home-pct">'+pct+'%</span></div>'}).join('');
 let goalHtml='';if(goal){const pct=Number(goal.target)?Math.min(100,Math.round(Number(goal.current||0)/Number(goal.target)*100)):0;const cur=goal.unit==='R$'?money(goal.current):esc(goal.current||0)+' '+esc(goal.unit||'');const target=goal.unit==='R$'?money(goal.target):esc(goal.target||0)+' '+esc(goal.unit||'');goalHtml='<div class="life-home-goal-amount"><strong>'+cur+'</strong><span>de '+target+'</span></div><div class="life-home-goal-line"><i style="width:'+pct+'%"></i></div><div class="life-home-goal-foot"><span>'+esc(goal.name)+'</span><b>'+pct+'% concluído</b></div>'}else goalHtml='<div class="life-home-goal-empty"><span>Seu próximo objetivo começa com uma decisão.</span><button class="life-link" data-life-add="goal">＋ Criar objetivo</button></div>';
 return '<div class="life-home life-page"><section class="life-home-welcome"><div><p class="life-home-eyebrow">'+weekday+' · SEU DIA EM FOCO</p><h1>Bom dia, '+esc(first)+'<span>.</span></h1><p>Um passo de cada vez. Seu espaço está pronto para hoje.</p></div><div class="life-home-date"><b>'+dateLabel.split(' ').slice(0,2).join(' ')+'</b><span>·</span>'+dateLabel.split(' ').slice(-1)[0]+'</div></section>'+
 '<section class="life-home-overview"><article class="life-home-focus"><div><div class="life-home-focus-label"><i></i>FOCO DE HOJE</div><h2>Avance no que<br>realmente importa.</h2><p>Você está construindo consistência. Continue.</p></div><div class="life-home-focus-bottom"><div class="life-home-progress"><i style="width:'+percent+'%"></i></div><span>'+done+' de '+total+' prioridades</span><button class="life-link" data-view="routine">Abrir rotina <b>↗</b></button></div></article>'+
 '<article class="life-home-week"><div class="life-home-week-head"><span>Seu ritmo nesta semana</span><small>ÚLTIMOS 7 DIAS</small></div><div><div class="life-home-week-number">'+percent+'<span>%</span></div><p><b>'+done+' concluídas</b> de '+total+' tarefas registradas</p></div><div class="life-home-spark">'+dayBars+'</div></article></section>'+
 '<div class="life-home-section-head"><h2>O que pede sua atenção</h2><small>HOJE · '+showTasks.length+' ITENS</small><button data-view="routine">Ver rotina completa ↗</button></div>'+
 '<section class="life-home-work-grid"><article class="life-home-panel life-home-task-panel">'+taskRows+'<div class="life-home-add-task"><button data-life-add="task">＋ &nbsp;Adicionar tarefa</button></div></article><div class="life-home-side-stack"><article class="life-home-panel life-home-calendar"><div class="life-home-panel-title"><b>Na sua agenda</b><small>HOJE, '+dateLabel.split(' ').slice(0,2).join(' ')+'</small></div>'+agendaHtml+'</article>'+
 '<article class="life-home-panel life-home-note"><span class="life-home-note-kicker">✳ &nbsp;'+(note?'LEMBRETE PARA VOCÊ':'UMA IDEIA PARA HOJE')+'</span><blockquote>“'+esc(noteText)+'”</blockquote><div><span>'+(note?'Salvo nas suas anotações':'Uma frase para seguir em frente')+'</span><button class="life-link" '+(note?'data-life-edit="note" data-id="'+esc(note.id)+'"':'data-life-add="note"')+'>'+(note?'Ver anotação':'Salvar anotação')+' ↗</button></div></article></div></section>'+
 '<section class="life-home-bottom"><article class="life-home-panel life-home-project-panel"><div class="life-home-panel-title"><b>Projetos em movimento</b><button class="life-link" data-view="projects">Ver todos ↗</button></div>'+(projectHtml||'<div class="life-home-empty compact">Seus projetos aparecerão aqui. <button class="life-link" data-life-add="project">Criar projeto</button></div>')+'</article>'+
 '<article class="life-home-panel life-home-goal-panel"><div class="life-home-panel-title"><b>Objetivo do mês</b><button class="life-link" data-view="goals">•••</button></div>'+goalHtml+'</article></section></div>';
}
function routineView(){
 const p=data(),todayKey=today(),sel=routineState.date||todayKey;
 const tasks=p.tasks||[],reminders=p.reminders||[],projects=p.projects||[],habits=(p.goals||[]).filter(g=>g.type==='Hábito');
 const week=weekDays(sel);
 const dayTasks=tasks.filter(x=>x.dueDate===sel);
 const dayDone=dayTasks.filter(x=>x.completed).length,dayTotal=dayTasks.length;
 const dayPct=dayTotal?Math.round(dayDone/dayTotal*100):0;
 const overdue=tasks.filter(x=>!x.completed&&x.dueDate&&x.dueDate<todayKey);
 const upcoming=tasks.filter(x=>!x.completed&&x.dueDate&&x.dueDate>todayKey);
 const unscheduled=tasks.filter(x=>!x.completed&&!x.dueDate);
 const doneList=tasks.filter(x=>x.completed);

 const q=query;
 const prioRank={Alta:0,Média:1,Baixa:2};
 const matchSearch=x=>{
  if(!q)return true;
  const proj=projects.find(pr=>pr.id===x.projectId)?.name||'';
  return [x.title,x.description,x.category,proj].join(' ').toLowerCase().includes(q);
 };
 const matchPrio=x=>routineState.priority==='Todas'||(x.priority||'Média')===routineState.priority;

 let visibleTasks=[];
 if(routineState.tab==='day')visibleTasks=dayTasks;
 else if(routineState.tab==='overdue')visibleTasks=overdue;
 else if(routineState.tab==='upcoming')visibleTasks=upcoming;
 else if(routineState.tab==='unscheduled')visibleTasks=unscheduled;
 else if(routineState.tab==='done')visibleTasks=doneList;
 visibleTasks=visibleTasks.filter(x=>matchSearch(x)&&matchPrio(x)).slice().sort((a,b)=>{
  if(routineState.tab==='day'||routineState.tab==='done'){
   const c=Number(!!a.completed)-Number(!!b.completed);if(c)return c;
  }
  if(routineState.tab==='overdue'||routineState.tab==='upcoming'){
   const d=(a.dueDate||'').localeCompare(b.dueDate||'');if(d)return d;
  }
  const ta=a.time||'99:99',tb=b.time||'99:99';
  const tc=ta.localeCompare(tb);if(tc)return tc;
  return (prioRank[a.priority||'Média']??1)-(prioRank[b.priority||'Média']??1);
 });

 const selDateObj=parseDate(sel);
 const dateTitle=sel===todayKey?'Hoje':sel===addDays(todayKey,1)?'Amanhã':sel===addDays(todayKey,-1)?'Ontem':selDateObj.toLocaleDateString('pt-BR',{weekday:'long'});
 const dateSub=selDateObj.toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
 const plannedMinutes=dayTasks.reduce((sum,t)=>sum+(t.time?30:0),0);
 const summaryHtml='<section class="rt-summary-grid" aria-label="Resumo da rotina">'+
  '<article class="rt-summary-card is-mint"><div><span class="rt-summary-label">Tarefas do dia</span><strong>'+dayDone+' <small>/ '+dayTotal+'</small></strong><span class="rt-summary-caption">'+dayPct+'% concluídas</span></div><div class="rt-summary-ring" style="--value:'+dayPct+'%"><b>'+dayPct+'%</b></div></article>'+
  '<article class="rt-summary-card is-amber"><div><span class="rt-summary-label">Atrasadas</span><strong>'+overdue.length+'</strong><span class="rt-summary-caption">'+(overdue.length?'Precisam de atenção':'Tudo em dia')+'</span></div>'+rtIcon(overdue.length?'target':'check')+'</article>'+
  '<article class="rt-summary-card is-sky"><div><span class="rt-summary-label">Tempo planejado</span><strong>'+Math.floor(plannedMinutes/60)+'h '+String(plannedMinutes%60).padStart(2,'0')+' min</strong><span class="rt-summary-caption">Estimativa do dia</span></div><div class="rt-summary-bar"><i style="width:'+Math.min(100,plannedMinutes?Math.round(plannedMinutes/480*100):0)+'%"></i></div></article>'+
  '<article class="rt-summary-card is-lilac"><div><span class="rt-summary-label">Hábitos</span><strong>'+habits.filter(h=>Number(h.current||0)>=Number(h.target||1)).length+' <small>/ '+habits.length+'</small></strong><span class="rt-summary-caption">Registros na data selecionada</span></div>'+rtIcon('spark')+'</article>'+
 '</section>';

 const dayStripHtml=week.map(dk=>{
  const dObj=parseDate(dk);
  const wShort=dObj.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','').toUpperCase();
  const pendingCount=tasks.filter(t=>!t.completed&&t.dueDate===dk).length+reminders.filter(r=>reminderMatchesDate(r,dk)).length;
  const isSel=dk===sel,isToday=dk===todayKey;
  return '<button type="button" class="rt-day'+(isSel?' is-selected':'')+(isToday?' is-today':'')+'" data-rt-date="'+dk+'"><span class="rt-day-w">'+esc(wShort)+'</span><strong class="rt-day-n">'+String(dObj.getDate()).padStart(2,'0')+'</strong><span class="rt-day-dot'+(pendingCount?' has-items':'')+'">'+(pendingCount?pendingCount:'')+'</span></button>';
 }).join('');

 const tabs=[
  ['day','Do dia',dayTasks.filter(x=>!x.completed).length],
  ['overdue','Atrasadas',overdue.length],
  ['upcoming','Próximas',upcoming.length],
  ['unscheduled','Sem data',unscheduled.length],
  ['done','Concluídas',doneList.length]
 ];

 const taskRowsHtml=visibleTasks.length?visibleTasks.map(x=>{
  const proj=projects.find(pr=>pr.id===x.projectId);
  const prio=x.priority||'Média';
  const prioCls=prio==='Alta'?'is-high':prio==='Baixa'?'is-low':'is-mid';
  const isFocused=timerState.taskId===x.id;
  const metaParts=[];
  if(x.time)metaParts.push(esc(x.time));
  if(x.dueDate&&(routineState.tab!=='day'||x.dueDate!==sel))metaParts.push(brDate(x.dueDate));
  if(x.category)metaParts.push(esc(x.category));
  if(proj)metaParts.push(esc(proj.name));
  return '<div class="rt-task '+prioCls+(x.completed?' is-done':'')+(isFocused?' is-focused':'')+'">'+
   rtIcon(rtTaskKind(x))+'<input class="rt-check" type="checkbox" data-life-toggle="task" data-id="'+esc(x.id)+'" '+(x.completed?'checked':'')+' aria-label="Alternar tarefa">'+
   '<div class="rt-task-body">'+
    '<div class="rt-task-title-row"><strong>'+esc(x.title)+'</strong><span class="rt-prio '+prioCls+'">'+esc(prio)+'</span></div>'+
    (x.description?'<p class="rt-task-desc">'+esc(x.description)+'</p>':'')+
    (metaParts.length?'<div class="rt-task-meta">'+metaParts.join(' · ')+'</div>':'')+
   '</div>'+
   '<div class="rt-task-actions">'+
    (!x.dueDate?'<button type="button" class="rt-act-btn" data-rt-schedule-today="'+esc(x.id)+'" title="Agendar para hoje">Hoje</button>':'')+
    (!x.completed?'<button type="button" class="rt-act-btn'+(isFocused?' is-active':'')+'" data-rt-focus-task="'+esc(x.id)+'" title="Vincular ao bloco de foco">'+(isFocused?'Focando':'Focar')+'</button>':'')+
    '<button type="button" class="rt-act-btn" data-life-edit="task" data-id="'+esc(x.id)+'">Editar</button>'+
   '</div>'+
  '</div>';
 }).join(''):'<div class="rt-empty"><strong>Nenhuma tarefa nesta lista.</strong><span>Use a barra acima para adicionar uma tarefa rápida ou altere o filtro.</span></div>';

 const dayAgendaItems=[
  ...dayTasks.filter(t=>t.time).map(t=>({kind:'task',id:t.id,title:t.title,time:t.time,meta:t.category||(projects.find(pr=>pr.id===t.projectId)?.name)||'Tarefa',completed:!!t.completed})),
  ...reminders.filter(r=>reminderMatchesDate(r,sel)).map(r=>({kind:'reminder',id:r.id,title:r.title,time:r.time||'',meta:(r.repeat&&r.repeat!=='Não repetir'?r.repeat:'Lembrete')+(r.category?' · '+r.category:''),completed:!!r.completed}))
 ].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));

 const periods=[
  {label:'Manhã',items:dayAgendaItems.filter(i=>i.time&&i.time<'12:00')},
  {label:'Tarde',items:dayAgendaItems.filter(i=>i.time&&i.time>='12:00'&&i.time<'18:00')},
  {label:'Noite',items:dayAgendaItems.filter(i=>i.time&&i.time>='18:00')},
  {label:'Dia todo',items:dayAgendaItems.filter(i=>!i.time)}
 ].filter(g=>g.items.length);

 const agendaHtml=periods.length?periods.map(g=>'<div class="rt-period"><div class="rt-period-label">'+g.label+'</div>'+g.items.map(it=>'<div class="rt-agenda-row'+(it.completed?' is-done':'')+'">'+rtIcon(it.kind==='reminder'?'calendar':rtTaskKind(it))+'<span class="rt-agenda-time">'+esc(it.time||'—')+'</span><input class="rt-check sm" type="checkbox" data-life-toggle="'+it.kind+'" data-id="'+esc(it.id)+'" '+(it.completed?'checked':'')+'><div class="rt-agenda-copy"><strong>'+esc(it.title)+'</strong><small>'+esc(it.meta)+'</small></div><button type="button" class="rt-act-link" data-life-edit="'+it.kind+'" data-id="'+esc(it.id)+'">Editar</button></div>').join('')+'</div>').join(''):'<div class="rt-empty compact"><span>Sem horários ou lembretes para este dia.</span><button type="button" class="rt-link-btn" data-rt-add-reminder>＋ Adicionar lembrete</button></div>';

 const focusedTask=timerState.taskId?tasks.find(t=>t.id===timerState.taskId):null;
 const habitsHtml=habits.length?habits.map(h=>{
  const cur=Number(h.current||0),tgt=Math.max(1,Number(h.target||1)),pct=Math.min(100,Math.round(cur/tgt*100));
  return '<div class="rt-habit'+(cur>=tgt?' is-complete':'')+'">'+rtIcon(rtHabitKind(h))+'<div class="rt-habit-top"><div><strong>'+esc(h.name)+'</strong><small>'+cur+' / '+tgt+(h.unit?' '+esc(h.unit):'')+'</small></div><div class="rt-habit-btns"><button type="button" class="rt-step-btn" data-rt-habit-step="-1" data-id="'+esc(h.id)+'" aria-label="Diminuir">−</button><button type="button" class="rt-step-btn" data-rt-habit-step="1" data-id="'+esc(h.id)+'" aria-label="Aumentar">+</button><button type="button" class="rt-act-link" data-life-edit="goal" data-id="'+esc(h.id)+'">•••</button></div></div><div class="rt-habit-bar"><i style="width:'+pct+'%"></i></div></div>';
 }).join(''):'<div class="rt-empty compact"><span>Nenhum hábito diário cadastrado.</span><button type="button" class="rt-link-btn" data-rt-add-habit>＋ Criar hábito</button></div>';

 return '<div class="life-page rt-page">'+
  '<header class="rt-header">'+
   '<div class="rt-title-block">'+
    '<span class="rt-kicker">ROTINA DIÁRIA</span>'+
    '<h1>Minha rotina</h1>'+
    '<p class="rt-date-sub"><strong>'+esc(dateTitle)+'</strong> · '+esc(dateSub)+'</p>'+
   '</div>'+
   '<div class="rt-header-right">'+
    '<div class="rt-progress-box" aria-label="Progresso do dia">'+
     '<div class="rt-progress-meta"><span>Progresso do dia</span><strong>'+dayDone+'/'+dayTotal+' ('+dayPct+'%)</strong></div>'+
     '<div class="rt-progress-track"><i style="width:'+dayPct+'%"></i></div>'+
    '</div>'+
    '<div class="rt-header-actions">'+
     '<button type="button" class="rt-btn" data-rt-add-reminder>＋ Lembrete</button>'+
     '<button type="button" class="rt-btn primary" data-rt-add-task>＋ Nova tarefa</button>'+
    '</div>'+
   '</div>'+
  '</header>'+summaryHtml+

  '<section class="rt-week-bar" aria-label="Navegação da semana">'+
   '<div class="rt-week-nav">'+
    '<button type="button" class="rt-icon-btn" data-rt-week="-7" aria-label="Semana anterior">‹</button>'+
    '<button type="button" class="rt-today-btn'+(sel===todayKey?' is-active':'')+'" data-rt-date="'+todayKey+'">Hoje</button>'+
    '<button type="button" class="rt-icon-btn" data-rt-week="7" aria-label="Próxima semana">›</button>'+
   '</div>'+
   '<div class="rt-week-days">'+dayStripHtml+'</div>'+
  '</section>'+

  '<div class="rt-layout">'+
   '<div class="rt-main-col">'+
    '<form class="rt-quick-add" data-rt-quick-form>'+
     '<div class="rt-quick-top">'+
      '<input type="text" name="title" placeholder="Adicionar tarefa para '+esc(dateTitle.toLowerCase())+' (Enter para salvar)…" autocomplete="off" required>'+
      '<button type="submit" class="rt-btn primary">Adicionar</button>'+
     '</div>'+
     '<div class="rt-quick-opts">'+
      '<label><span>Horário</span><input type="time" name="time"></label>'+
      '<label><span>Prioridade</span><select name="priority"><option value="Média" selected>Média</option><option value="Alta">Alta</option><option value="Baixa">Baixa</option></select></label>'+
      '<label><span>Bloco</span><select name="category"><option value="">Geral</option><option value="Manhã">Manhã</option><option value="Tarde">Tarde</option><option value="Noite">Noite</option><option value="Trabalho">Trabalho</option><option value="Pessoal">Pessoal</option><option value="Saúde">Saúde</option><option value="Estudos">Estudos</option></select></label>'+
      '<label><span>Projeto</span><select name="projectId"><option value="">Sem projeto</option>'+projects.map(pr=>'<option value="'+esc(pr.id)+'">'+esc(pr.name)+'</option>').join('')+'</select></label>'+
     '</div>'+
    '</form>'+

    '<section class="rt-panel">'+
     '<div class="rt-toolbar">'+
      '<div class="rt-tabs" role="tablist">'+tabs.map(([k,lbl,cnt])=>'<button type="button" role="tab" aria-selected="'+(routineState.tab===k)+'" class="rt-tab'+(routineState.tab===k?' is-active':'')+'" data-rt-tab="'+k+'">'+lbl+'<span>'+cnt+'</span></button>').join('')+'</div>'+
      '<div class="rt-filters">'+
       '<select class="rt-select" data-rt-prio-filter aria-label="Filtrar por prioridade"><option value="Todas"'+(routineState.priority==='Todas'?' selected':'')+'>Todas prioridades</option><option value="Alta"'+(routineState.priority==='Alta'?' selected':'')+'>Alta</option><option value="Média"'+(routineState.priority==='Média'?' selected':'')+'>Média</option><option value="Baixa"'+(routineState.priority==='Baixa'?' selected':'')+'>Baixa</option></select>'+
       '<input class="rt-search" data-life-search placeholder="Filtrar tarefas…" value="'+esc(query)+'">'+
      '</div>'+
     '</div>'+
     (routineState.tab==='overdue'&&overdue.length?'<div class="rt-bulk-bar"><span>'+overdue.length+' tarefa(s) em atraso</span><button type="button" class="rt-link-btn" data-rt-reschedule-overdue>Mover todas para hoje</button></div>':'')+
     (routineState.tab==='done'&&doneList.length?'<div class="rt-bulk-bar"><span>'+doneList.length+' tarefa(s) concluída(s)</span><button type="button" class="rt-link-btn danger" data-rt-clear-done>Limpar concluídas</button></div>':'')+
     '<div class="rt-task-list">'+taskRowsHtml+'</div>'+
    '</section>'+
   '</div>'+

   '<aside class="rt-side-col">'+
    '<section class="rt-panel rt-side-panel">'+
     '<div class="rt-side-head"><div><h2>Agenda do dia</h2><p>'+dayAgendaItems.length+' compromisso(s) · '+esc(brDate(sel))+'</p></div><button type="button" class="rt-link-btn" data-rt-add-reminder>＋ Lembrete</button></div>'+
     '<div class="rt-agenda-list">'+agendaHtml+'</div>'+
    '</section>'+

    '<section class="rt-panel rt-side-panel rt-timer-panel">'+
     '<div class="rt-side-head"><div><h2>Bloco de foco</h2><p>'+(focusedTask?esc(focusedTask.title):'Selecione uma tarefa ou inicie um ciclo')+'</p></div>'+(focusedTask?'<button type="button" class="rt-link-btn" data-rt-clear-focus>Desvincular</button>':'')+'</div>'+
     '<div class="rt-timer-presets">'+[25,50,5,15].map(m=>'<button type="button" class="rt-preset'+(timerState.minutes===m?' is-active':'')+'" data-rt-preset="'+m+'">'+m+'m</button>').join('')+'</div>'+
     '<div class="rt-timer-readout" data-routine-timer-display>'+fmtTimer(timerState.seconds)+'</div>'+
     '<div class="rt-timer-controls">'+
      '<button type="button" class="rt-btn primary" data-rt-timer-toggle>'+(timerState.running?'Pausar':'Iniciar')+'</button>'+
      '<button type="button" class="rt-btn" data-rt-timer-reset>Reiniciar</button>'+
     '</div>'+
    '</section>'+

    '<section class="rt-panel rt-side-panel">'+
     '<div class="rt-side-head"><div><h2>Hábitos</h2><p>Acompanhamento diário</p></div><button type="button" class="rt-link-btn" data-rt-add-habit>＋ Novo</button></div>'+
     '<div class="rt-habits-list">'+habitsHtml+'</div>'+
    '</section>'+
   '</aside>'+
  '</div>'+
 '</div>';
}
function projectStats(proj,tasks){
 const linked=tasks.filter(t=>t.projectId===proj.id);
 const done=linked.filter(t=>t.completed).length;
 const open=linked.length-done;
 const highOpen=linked.filter(t=>!t.completed&&t.priority==='Alta').length;
 const pct=linked.length?Math.round(done/linked.length*100):(proj.status==='Concluído'?100:0);
 return {linked,done,open,highOpen,pct};
}
function projectDetailView(proj){
 const p=data(),tasks=p.tasks||[],todayKey=today();
 const st=projectStats(proj,tasks);
 const overdueProject=proj.dueDate&&proj.dueDate<todayKey&&proj.status!=='Concluído';
 const unlinkedTasks=tasks.filter(t=>!t.completed&&t.projectId!==proj.id);
 const q=query;
 const filtered=st.linked.filter(t=>!q||[t.title,t.description,t.category].join(' ').toLowerCase().includes(q));
 const shown=filtered.filter(t=>projectState.taskFilter==='all'?true:projectState.taskFilter==='done'?t.completed:!t.completed).sort((a,b)=>{
  const c=Number(!!a.completed)-Number(!!b.completed);if(c)return c;
  const pa={Alta:0,Média:1,Baixa:2};const pd=(pa[a.priority||'Média']??1)-(pa[b.priority||'Média']??1);if(pd)return pd;
  return (a.dueDate||'9999-99-99').localeCompare(b.dueDate||'9999-99-99');
 });
 const colGroups=[
  {title:'Prioridade Alta',key:'Alta',items:filtered.filter(t=>!t.completed&&t.priority==='Alta')},
  {title:'Prioridade Média',key:'Média',items:filtered.filter(t=>!t.completed&&(t.priority||'Média')==='Média')},
  {title:'Prioridade Baixa',key:'Baixa',items:filtered.filter(t=>!t.completed&&t.priority==='Baixa')},
  {title:'Concluídas',key:'done',items:filtered.filter(t=>t.completed)}
 ];
 const nextDue=st.linked.filter(t=>!t.completed&&t.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate))[0];
 const statusBadgeCls=proj.status==='Concluído'?'is-done':proj.status==='Pausado'?'is-paused':'is-active';

 return '<div class="life-page pj-page">'+
  '<div class="pj-breadcrumb"><button type="button" class="rt-btn" data-pj-back>← Todos os projetos</button><span class="pj-crumb-sep">/</span><span>'+esc(proj.name)+'</span></div>'+
  '<header class="pj-detail-head" style="--pj-color:'+esc(proj.color||'#6b9637')+'">'+
   '<div class="pj-detail-title">'+
    '<span class="pj-swatch" style="background:'+esc(proj.color||'#6b9637')+'">'+esc((proj.icon||proj.name.slice(0,2)).slice(0,2))+'</span>'+
    '<div>'+
     '<div class="pj-title-row"><h1>'+esc(proj.name)+'</h1><span class="pj-status '+statusBadgeCls+'">'+esc(proj.status||'Ativo')+'</span></div>'+
     (proj.description?'<p class="pj-detail-desc">'+esc(proj.description)+'</p>':'<p class="pj-detail-desc muted">Sem descrição cadastrada.</p>')+
    '</div>'+
   '</div>'+
   '<div class="pj-detail-actions">'+
    '<select class="rt-select" data-pj-set-status="'+esc(proj.id)+'" aria-label="Alterar status">'+['Ativo','Pausado','Concluído'].map(s=>'<option value="'+s+'"'+(proj.status===s?' selected':'')+'>'+s+'</option>').join('')+'</select>'+
    '<button type="button" class="rt-btn" data-pj-duplicate="'+esc(proj.id)+'">Duplicar</button>'+
    '<button type="button" class="rt-btn" data-life-edit="project" data-id="'+esc(proj.id)+'">Editar</button>'+
    (proj.status!=='Concluído'?'<button type="button" class="rt-btn primary" data-pj-complete="'+esc(proj.id)+'">Concluir projeto</button>':'')+
   '</div>'+
  '</header>'+

  '<section class="pj-metrics-strip">'+
   '<div class="pj-metric"><span>Progresso</span><strong>'+st.pct+'%</strong><div class="pj-bar"><i style="width:'+st.pct+'%;background:'+esc(proj.color||'#6b9637')+'"></i></div></div>'+
   '<div class="pj-metric"><span>Tarefas abertas</span><strong>'+st.open+'</strong><small>'+st.done+' concluída(s) de '+st.linked.length+'</small></div>'+
   '<div class="pj-metric"><span>Prioridade alta</span><strong>'+st.highOpen+'</strong><small>'+(st.highOpen?'Requerem atenção':'Nenhuma crítica')+'</small></div>'+
   '<div class="pj-metric'+(overdueProject?' is-overdue':'')+'"><span>Prazo do projeto</span><strong>'+(proj.dueDate?esc(brDate(proj.dueDate)):'Sem prazo')+'</strong><small>'+(overdueProject?'Atrasado':nextDue?'Próx. tarefa: '+brDate(nextDue.dueDate):'Sem entregas próximas')+'</small></div>'+
  '</section>'+

  '<div class="pj-detail-grid">'+
   '<div class="pj-detail-main">'+
    '<form class="rt-quick-add" data-pj-quick-task="'+esc(proj.id)+'">'+
     '<div class="rt-quick-top">'+
      '<input type="text" name="title" placeholder="Adicionar tarefa em '+esc(proj.name)+' (Enter para salvar)…" autocomplete="off" required>'+
      '<button type="submit" class="rt-btn primary">Adicionar</button>'+
     '</div>'+
     '<div class="rt-quick-opts">'+
      '<label><span>Prazo</span><input type="date" name="dueDate"></label>'+
      '<label><span>Prioridade</span><select name="priority"><option value="Média" selected>Média</option><option value="Alta">Alta</option><option value="Baixa">Baixa</option></select></label>'+
      '<label><span>Etapa</span><input type="text" name="category" placeholder="Ex: Planejamento, Entrega…" maxlength="80"></label>'+
     '</div>'+
    '</form>'+

    '<section class="rt-panel">'+
     '<div class="rt-toolbar">'+
      '<div class="rt-tabs">'+
       '<button type="button" class="rt-tab'+(projectState.detailTab==='tasks'?' is-active':'')+'" data-pj-detail-tab="tasks">Lista<span>'+st.linked.length+'</span></button>'+
       '<button type="button" class="rt-tab'+(projectState.detailTab==='board'?' is-active':'')+'" data-pj-detail-tab="board">Quadro<span>'+st.open+'</span></button>'+
      '</div>'+
      '<div class="rt-filters">'+
       (projectState.detailTab==='tasks'?'<select class="rt-select" data-pj-task-filter aria-label="Filtrar tarefas"><option value="open"'+(projectState.taskFilter==='open'?' selected':'')+'>Abertas ('+st.open+')</option><option value="done"'+(projectState.taskFilter==='done'?' selected':'')+'>Concluídas ('+st.done+')</option><option value="all"'+(projectState.taskFilter==='all'?' selected':'')+'>Todas ('+st.linked.length+')</option></select>':'')+
       '<input class="rt-search" data-life-search placeholder="Filtrar tarefas…" value="'+esc(q)+'">'+
      '</div>'+
     '</div>'+
     (projectState.detailTab==='tasks'?
      '<div class="rt-task-list">'+(shown.length?shown.map(t=>{
       const prio=t.priority||'Média',prioCls=prio==='Alta'?'is-high':prio==='Baixa'?'is-low':'is-mid';
       return '<div class="rt-task '+prioCls+(t.completed?' is-done':'')+'">'+
        '<input class="rt-check" type="checkbox" data-life-toggle="task" data-id="'+esc(t.id)+'" '+(t.completed?'checked':'')+'>'+
        '<div class="rt-task-body"><div class="rt-task-title-row"><strong>'+esc(t.title)+'</strong><span class="rt-prio '+prioCls+'">'+esc(prio)+'</span></div>'+(t.description?'<p class="rt-task-desc">'+esc(t.description)+'</p>':'')+'<div class="rt-task-meta">'+(t.dueDate?brDate(t.dueDate):'Sem prazo')+(t.category?' · '+esc(t.category):'')+'</div></div>'+
        '<div class="rt-task-actions"><button type="button" class="rt-act-btn" data-pj-focus-routine="'+esc(t.id)+'">Focar</button><button type="button" class="rt-act-btn" data-pj-unlink-task="'+esc(t.id)+'" title="Desvincular do projeto">Desvincular</button><button type="button" class="rt-act-btn" data-life-edit="task" data-id="'+esc(t.id)+'">Editar</button></div>'+
       '</div>';
      }).join(''):'<div class="rt-empty"><strong>Nenhuma tarefa encontrada.</strong><span>Adicione acima ou vincule uma tarefa existente ao lado.</span></div>')+'</div>'
     :
      '<div class="pj-board">'+colGroups.map(col=>'<div class="pj-col"><div class="pj-col-head"><strong>'+col.title+'</strong><span>'+col.items.length+'</span></div><div class="pj-col-body">'+(col.items.length?col.items.map(t=>'<div class="pj-board-card'+(t.completed?' is-done':'')+'"><div class="pj-board-top"><input class="rt-check sm" type="checkbox" data-life-toggle="task" data-id="'+esc(t.id)+'" '+(t.completed?'checked':'')+'><strong>'+esc(t.title)+'</strong></div><div class="pj-board-meta">'+(t.dueDate?brDate(t.dueDate):'Sem prazo')+(t.category?' · '+esc(t.category):'')+'</div><div class="pj-board-foot">'+(!t.completed?(['Alta','Média','Baixa'].filter(pr=>pr!==(t.priority||'Média')).map(pr=>'<button type="button" class="rt-act-link" data-pj-task-prio="'+pr+'" data-id="'+esc(t.id)+'">'+pr+'</button>').join('')):'')+'<button type="button" class="rt-act-link" data-life-edit="task" data-id="'+esc(t.id)+'">Editar</button></div></div>').join(''):'<div class="pj-col-empty">Vazio</div>')+'</div></div>').join('')+'</div>'
     )+
    '</section>'+
   '</div>'+

   '<aside class="pj-detail-side">'+
    '<section class="rt-panel rt-side-panel">'+
     '<div class="rt-side-head"><div><h2>Vincular tarefa existente</h2><p>Traga tarefas soltas para este projeto</p></div></div>'+
     (unlinkedTasks.length?
      '<form class="pj-link-form" data-pj-link-existing="'+esc(proj.id)+'"><select class="rt-select" name="taskId" required><option value="">Selecione uma tarefa…</option>'+unlinkedTasks.slice(0,40).map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+(t.dueDate?' ('+brDate(t.dueDate)+')':'')+'</option>').join('')+'</select><button type="submit" class="rt-btn primary">Vincular</button></form>'
     :'<div class="rt-empty compact"><span>Todas as tarefas abertas já estão vinculadas a este projeto.</span></div>')+
    '</section>'+
   '</aside>'+
  '</div>'+
 '</div>';
}
function projectsView(){
 const p=data(),all=p.projects||[],tasks=p.tasks||[],todayKey=today();
 if(projectState.selectedId){
  const found=all.find(x=>x.id===projectState.selectedId);
  if(found)return projectDetailView(found);
  projectState.selectedId=null;
 }
 const counts={
  Todos:all.length,
  Ativo:all.filter(x=>(x.status||'Ativo')==='Ativo').length,
  Pausado:all.filter(x=>x.status==='Pausado').length,
  Concluído:all.filter(x=>x.status==='Concluído').length
 };
 const openTasksCount=tasks.filter(t=>!t.completed&&t.projectId&&all.some(pr=>pr.id===t.projectId)).length;
 const overdueCount=all.filter(x=>x.dueDate&&x.dueDate<todayKey&&x.status!=='Concluído').length;
 const q=query;
 let list=all.filter(x=>{
  if(projectState.status!=='Todos'&&(x.status||'Ativo')!==projectState.status)return false;
  if(!q)return true;
  const linkedTitles=tasks.filter(t=>t.projectId===x.id).map(t=>t.title).join(' ');
  return [x.name,x.description,x.status,linkedTitles].join(' ').toLowerCase().includes(q);
 });
 list=list.slice().sort((a,b)=>{
  if(projectState.sort==='name')return (a.name||'').localeCompare(b.name||'','pt-BR');
  if(projectState.sort==='due')return (a.dueDate||'9999-99-99').localeCompare(b.dueDate||'9999-99-99');
  if(projectState.sort==='progress')return projectStats(b,tasks).pct-projectStats(a,tasks).pct;
  return (b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0);
 });

 const cardsHtml=list.map(x=>{
  const st=projectStats(x,tasks);
  const status=x.status||'Ativo';
  const statusCls=status==='Concluído'?'is-done':status==='Pausado'?'is-paused':'is-active';
  const isOverdue=x.dueDate&&x.dueDate<todayKey&&status!=='Concluído';
  const color=x.color||'#6b9637';
  if(projectState.layout==='list'){
   return '<tr class="pj-row">'+
    '<td><button type="button" class="pj-row-name" data-pj-open="'+esc(x.id)+'"><span class="pj-swatch sm" style="background:'+esc(color)+'">'+esc((x.icon||x.name.slice(0,2)).slice(0,2))+'</span><span><strong>'+esc(x.name)+'</strong>'+(x.description?'<small>'+esc(x.description)+'</small>':'')+'</span></button></td>'+
    '<td><span class="pj-status '+statusCls+'">'+esc(status)+'</span></td>'+
    '<td><div class="pj-table-prog"><div class="pj-bar"><i style="width:'+st.pct+'%;background:'+esc(color)+'"></i></div><span>'+st.done+'/'+st.linked.length+' ('+st.pct+'%)</span></div></td>'+
    '<td class="'+(isOverdue?'is-overdue':'')+'">'+(x.dueDate?brDate(x.dueDate):'—')+'</td>'+
    '<td class="pj-row-acts"><button type="button" class="rt-act-btn" data-pj-open="'+esc(x.id)+'">Abrir</button><button type="button" class="rt-act-btn" data-pj-add-task="'+esc(x.id)+'">＋ Tarefa</button><button type="button" class="rt-act-btn" data-life-edit="project" data-id="'+esc(x.id)+'">Editar</button></td>'+
   '</tr>';
  }
  return '<article class="pj-card" style="--pj-color:'+esc(color)+'">'+
   '<div class="pj-card-top">'+
    '<span class="pj-swatch" style="background:'+esc(color)+'">'+esc((x.icon||x.name.slice(0,2)).slice(0,2))+'</span>'+
    '<div class="pj-card-head-meta">'+
     '<span class="pj-status '+statusCls+'">'+esc(status)+'</span>'+
     (x.dueDate?'<span class="pj-due'+(isOverdue?' is-overdue':'')+'">'+(isOverdue?'Atrasado · ':'')+brDate(x.dueDate)+'</span>':'<span class="pj-due">Sem prazo</span>')+
    '</div>'+
   '</div>'+
   '<button type="button" class="pj-card-link" data-pj-open="'+esc(x.id)+'">'+
    '<h3>'+esc(x.name)+'</h3>'+
    '<p>'+esc(x.description||'Sem descrição. Clique para abrir e gerenciar tarefas.')+'</p>'+
   '</button>'+
   '<div class="pj-card-prog">'+
    '<div class="pj-prog-meta"><span>'+st.done+' de '+st.linked.length+' tarefas</span><strong>'+st.pct+'%</strong></div>'+
    '<div class="pj-bar"><i style="width:'+st.pct+'%;background:'+esc(color)+'"></i></div>'+
   '</div>'+
   '<div class="pj-card-foot">'+
    '<button type="button" class="rt-act-btn" data-pj-open="'+esc(x.id)+'">Abrir</button>'+
    '<button type="button" class="rt-act-btn" data-pj-add-task="'+esc(x.id)+'">＋ Tarefa</button>'+
    '<button type="button" class="rt-act-btn" data-pj-duplicate="'+esc(x.id)+'">Duplicar</button>'+
    '<button type="button" class="rt-act-btn" data-life-edit="project" data-id="'+esc(x.id)+'">Editar</button>'+
   '</div>'+
  '</article>';
 }).join('');

 return '<div class="life-page pj-page">'+
  '<header class="rt-header">'+
   '<div class="rt-title-block"><span class="rt-kicker">PORTFÓLIO</span><h1>Projetos</h1><p class="rt-date-sub">Organize entregas, acompanhe progresso real por tarefas e controle prazos.</p></div>'+
   '<div class="rt-header-actions"><button type="button" class="rt-btn primary" data-life-add="project">＋ Novo projeto</button></div>'+
  '</header>'+
  '<section class="pj-summary">'+
   '<div class="pj-stat"><span>Total</span><strong>'+counts.Todos+'</strong></div>'+
   '<div class="pj-stat"><span>Ativos</span><strong>'+counts.Ativo+'</strong></div>'+
   '<div class="pj-stat"><span>Concluídos</span><strong>'+counts.Concluído+'</strong></div>'+
   '<div class="pj-stat"><span>Tarefas abertas</span><strong>'+openTasksCount+'</strong></div>'+
   '<div class="pj-stat'+(overdueCount?' is-overdue':'')+'"><span>Prazos vencidos</span><strong>'+overdueCount+'</strong></div>'+
  '</section>'+
  '<section class="rt-panel">'+
   '<div class="rt-toolbar">'+
    '<div class="rt-tabs">'+[['Todos','Todos',counts.Todos],['Ativo','Ativos',counts.Ativo],['Pausado','Pausados',counts.Pausado],['Concluído','Concluídos',counts.Concluído]].map(([k,lbl,cnt])=>'<button type="button" class="rt-tab'+(projectState.status===k?' is-active':'')+'" data-pj-status="'+k+'">'+lbl+'<span>'+cnt+'</span></button>').join('')+'</div>'+
    '<div class="rt-filters">'+
     '<select class="rt-select" data-pj-sort aria-label="Ordenar projetos"><option value="recent"'+(projectState.sort==='recent'?' selected':'')+'>Mais recentes</option><option value="due"'+(projectState.sort==='due'?' selected':'')+'>Prazo próximo</option><option value="progress"'+(projectState.sort==='progress'?' selected':'')+'>Maior progresso</option><option value="name"'+(projectState.sort==='name'?' selected':'')+'>Nome (A–Z)</option></select>'+
     '<div class="pj-layout-switch"><button type="button" class="'+(projectState.layout==='grid'?'is-active':'')+'" data-pj-layout="grid" aria-label="Grade">Grade</button><button type="button" class="'+(projectState.layout==='list'?'is-active':'')+'" data-pj-layout="list" aria-label="Lista">Lista</button></div>'+
     '<input class="rt-search" data-life-search placeholder="Buscar projetos…" value="'+esc(q)+'">'+
    '</div>'+
   '</div>'+
   (list.length?
    (projectState.layout==='list'?
     '<div class="pj-table-wrap"><table class="pj-table"><thead><tr><th>Projeto</th><th>Status</th><th>Progresso</th><th>Prazo</th><th>Ações</th></tr></thead><tbody>'+cardsHtml+'</tbody></table></div>'
    :'<div class="pj-grid">'+cardsHtml+'</div>')
   :'<div class="rt-empty"><strong>Nenhum projeto encontrado.</strong><span>Crie seu primeiro projeto para agrupar tarefas e acompanhar entregas.</span><button type="button" class="rt-btn primary" data-life-add="project">＋ Criar projeto</button></div>')+
  '</section>'+
 '</div>';
}
function notesView(){let p=data().notes.filter(x=>!query||[x.title,x.content].join(' ').toLowerCase().includes(query));return '<div class="life-page">'+head('CAPTURE O QUE IMPORTA','Anotações','Pensamentos rápidos, decisões e referências pessoais.',addButton('note','Nova anotação'))+(p.length?'<div class="life-grid life-note-grid">'+p.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)).map(x=>'<article class="life-card life-note"><h3>'+esc(x.pinned?'✦ ':'')+esc(x.title)+'</h3><p>'+esc(x.content||'')+'</p><div class="life-note-foot"><span>'+new Date(x.updatedAt||Date.now()).toLocaleDateString('pt-BR')+'</span><button class="life-link" data-life-edit="note" data-id="'+esc(x.id)+'">Editar · Excluir</button></div></article>').join('')+'</div>':empty('anotações','note'))+'</div>'}
function goalsView(){let p=data().goals.filter(x=>!query||x.name.toLowerCase().includes(query));return '<div class="life-page">'+head('DIREÇÃO COM INTENÇÃO','Objetivos','Defina uma meta e acompanhe cada avanço.',addButton('goal','Novo objetivo'))+(p.length?'<div class="life-grid life-goal-grid">'+p.map(x=>{let ratio=Math.max(0,Math.min(100,Number(x.target)?Number(x.current||0)/Number(x.target)*100:0));return '<article class="life-card life-goal"><div class="life-card-head"><div><span class="life-badge">'+esc(x.type||'Pessoal')+'</span></div><button class="life-link" data-life-edit="goal" data-id="'+esc(x.id)+'">Editar</button></div><strong>'+esc(x.name)+'</strong><div class="life-progress"><i style="width:'+ratio+'%"></i></div><div class="life-goal-line"><span>'+esc(x.current||0)+' / '+esc(x.target||0)+' '+esc(x.unit||'')+'</span><span>'+Math.round(ratio)+'%'+(x.dueDate?' · '+brDate(x.dueDate):'')+'</span></div></article>'}).join('')+'</div>':empty('objetivos','goal'))+'</div>'}
function financeView(){const p=data(),tx=p.transactions.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')),income=tx.filter(x=>x.type==='Receita').reduce((n,x)=>n+Number(x.amount||0),0),out=tx.filter(x=>x.type!=='Receita').reduce((n,x)=>n+Number(x.amount||0),0),balance=income-out;
const months=Array.from({length:6},(_,i)=>{const d=new Date();d.setMonth(d.getMonth()-(5-i));const key=d.toLocaleDateString('en-CA').slice(0,7);const sum=tx.filter(x=>(x.date||'').slice(0,7)===key).reduce((n,x)=>n+(x.type==='Receita'?1:-1)*Number(x.amount||0),0);return{label:d.toLocaleDateString('pt-BR',{month:'short'}),sum}});
const max=Math.max(1,...months.map(x=>Math.abs(x.sum)));
return '<div class="life-page">'+head('CLAREZA NAS ESCOLHAS','Finanças','Registre entradas e saídas para enxergar seu mês.',addButton('transaction','Novo lançamento'))+'<div class="life-finance-hero"><section class="life-card life-balance"><p class="life-eyebrow">SALDO REGISTRADO</p><strong>'+money(balance)+'</strong><p>Calculado a partir dos lançamentos adicionados.</p><div class="life-balance-stats"><span>Receitas<b>'+money(income)+'</b></span><span>Despesas<b>'+money(out)+'</b></span></div></section><section class="life-card"><div class="life-card-head"><div><h2>Últimos seis meses</h2><p>Resultado líquido por mês.</p></div></div><div class="life-chart">'+months.map(x=>'<div class="life-bar" style="height:'+Math.max(7,Math.abs(x.sum)/max*100)+'%"><span>'+x.label+'</span></div>').join('')+'</div></section></div><section class="life-card"><div class="life-card-head"><div><h2>Lançamentos</h2><p>Histórico registrado neste espaço.</p></div></div>'+(tx.length?'<table class="life-table"><thead><tr><th>Descrição</th><th>Categoria</th><th>Data</th><th>Valor</th><th></th></tr></thead><tbody>'+tx.map(x=>'<tr><td>'+esc(x.description)+'</td><td>'+esc(x.category||'—')+'</td><td>'+brDate(x.date)+'</td><td class="'+(x.type==='Receita'?'life-positive':'life-negative')+'">'+(x.type==='Receita'?'+':'−')+money(x.amount)+'</td><td><button class="life-link" data-life-edit="transaction" data-id="'+esc(x.id)+'">Editar</button></td></tr>').join('')+'</tbody></table>':empty('lançamentos','transaction'))+'</section></div>'}
function remindersView(){let p=data().reminders.filter(x=>!query||[x.title,x.category].join(' ').toLowerCase().includes(query)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));return '<div class="life-page">'+head('LEMBRETES NO TEMPO CERTO','Lembretes','Guarde datas importantes e pequenos compromissos.',addButton('reminder','Novo lembrete'))+(p.length?'<section class="life-card"><div class="life-list">'+p.map(x=>'<div class="life-row '+(x.completed?'life-done':'')+'"><input type="checkbox" class="life-check" data-life-toggle="reminder" data-id="'+esc(x.id)+'" '+(x.completed?'checked':'')+'><div class="life-reminder-date"><b>'+new Date((x.date||today())+'T12:00:00').getDate()+'</b><small>'+new Date((x.date||today())+'T12:00:00').toLocaleDateString('pt-BR',{month:'short'})+'</small></div><div class="life-row-main"><strong>'+esc(x.title)+'</strong><small>'+brDate(x.date)+(x.time?' · '+esc(x.time):'')+(x.repeat&&x.repeat!=='Não repetir'?' · '+esc(x.repeat):'')+'</small></div><button class="life-link" data-life-edit="reminder" data-id="'+esc(x.id)+'">Editar</button></div>').join('')+'</div></section>':empty('lembretes','reminder'))+'</div>'}
function searchView(){return '<div class="life-page">'+head('ENCONTRE COM RAPIDEZ','Buscar','Pesquise tarefas, projetos, anotações e lembretes.', '')+'<section class="life-card"><input class="life-search" style="width:100%;box-sizing:border-box" data-life-search placeholder="Digite para buscar…" value="'+esc(query)+'"><p style="color:#829087;font-size:11px">A busca filtra a seção atual. Use a navegação para escolher onde procurar.</p></section></div>'}
function renderHome(){return window.NolvyaUniverseUI?.dashboard(data(),'legacy')||legacyRenderHome()}
window.NolvyaLifeUI=Object.freeze({open:(kind,id='',extra={})=>{if(!bridge()?.context().isReader)openForm(kind,id,extra)}});
const views={home:renderHome,routine:routineView,projects:projectsView,notes:notesView,goals:goalsView,finance:financeView,reminders:remindersView,search:searchView};
function render(){if(active==='tools')return;const root=$('#view');if(!root)return;root.innerHTML=(views[active]||renderHome)();document.body.classList.add('nolvya-life');const personal=data();document.querySelectorAll('[data-count]').forEach(el=>{const kind=el.dataset.count;const n=kind==='tasks'?personal.tasks.filter(x=>!x.completed).length:kind==='projects'?personal.projects.filter(x=>x.status!=='Concluído').length:kind==='reminders'?personal.reminders.filter(x=>!x.completed).length:0;el.textContent=n?String(n):''});document.querySelectorAll('.side-nav [data-view],.life-mobile-nav [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===active));const crumb=$('#breadcrumb');if(crumb)crumb.innerHTML='<span class="hide-small">Espaço pessoal</span><span class="crumb-sep hide-small"> / </span><strong>'+title(active)+'</strong>';const top=$('.topbar .primary-btn');if(top){top.innerHTML='+ '+(active==='home'||active==='routine'?'Nova tarefa':'Novo item');top.dataset.lifeAdd=active==='projects'?'project':active==='notes'?'note':active==='goals'?'goal':active==='finance'?'transaction':active==='reminders'?'reminder':'task';}}
function fieldHtml(f,item,defaults){const [key,label,type,arg4,arg5]=f,options=Array.isArray(arg4)?arg4:(arg5||[]),required=Array.isArray(arg4)?false:!!arg4;let value=item?.[key]??defaults?.[key]??(key==='date'||key==='dueDate'?today():key==='priority'?'Média':key==='status'?'Ativo':key==='type'?(key==='type'&&active==='finance'?'Despesa':'Pessoal'):key==='color'?'#c5f36a':key==='icon'?'◈':key==='repeat'?'Não repetir':'');let content='';if(type==='textarea')content='<textarea name="'+key+'">'+esc(value)+'</textarea>';else if(key==='projectId')content='<select name="'+key+'"><option value="">Sem projeto</option>'+(data()?.projects||[]).map(p=>'<option value="'+esc(p.id)+'" '+(value===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>';else if(type==='select')content='<select name="'+key+'">'+options.map(o=>'<option '+(value===o?'selected':'')+'>'+o+'</option>').join('')+'</select>';else if(type==='checkbox')content='<input type="checkbox" name="'+key+'" '+(value?'checked':'')+'>';else content='<input name="'+key+'" type="'+type+'" value="'+esc(value)+'" '+(required?'required':'')+(type==='number'?' min="0" step="any"':'')+'>';return '<div class="life-field '+(type==='textarea'?'full':'')+'"><label>'+label+'</label>'+content+'</div>'}
function openForm(key,id,defaults){const config=types[key],list=rows(key),item=id?list.find(x=>x.id===id):null;if(!config)return;const root=document.createElement('div');root.className='life-modal-backdrop';root.innerHTML='<form class="life-modal" data-life-form="'+key+'" data-id="'+esc(item?.id||'')+'"><div class="life-modal-head"><div><h2>'+(item?'Editar ':'Novo ')+config.title.toLowerCase()+'</h2><p>As alterações ficam salvas no seu espaço pessoal.</p></div><button type="button" class="life-link" data-life-close>Fechar</button></div><div class="life-fields">'+config.fields.map(f=>fieldHtml(f,item,defaults)).join('')+'</div><div class="life-modal-actions"><button type="button" class="life-btn" data-life-close>Cancelar</button>'+(item?'<button type="button" class="life-btn" data-life-delete="'+key+'" data-id="'+esc(item.id)+'">Excluir</button>':'')+'<button class="life-btn primary" type="submit">Salvar</button></div></form>';document.body.append(root);root.querySelector('input,textarea,select')?.focus()}
function closeModal(el){el?.closest('.life-modal-backdrop')?.remove()}
document.addEventListener('nolvya:render',()=>{active=bridge()?.context?.().view||active;render()});
document.addEventListener('click',e=>{
 if(e.target.classList.contains('life-modal-backdrop')){closeModal(e.target);return}
 if(e.target.closest('[data-life-profile-toggle]')){$('.logout-form')?.classList.toggle('is-open');return}
 if(e.target.closest('[data-life-notify]')){bridge()?.notify?.('Você está em dia. Nenhuma notificação nova.');return}
 const nav=e.target.closest('[data-view]');
 if(nav&&nav.dataset.view&&!['tools','galaxy','favorites','editor'].includes(nav.dataset.view)){active=nav.dataset.view;bridge()?.setCurrentView?.(active);render();return}
 const rtDate=e.target.closest('[data-rt-date]');if(rtDate){routineState.date=rtDate.dataset.rtDate;routineState.tab='day';render();return}
 const rtWeek=e.target.closest('[data-rt-week]');if(rtWeek){routineState.date=addDays(routineState.date||today(),Number(rtWeek.dataset.rtWeek)||0);render();return}
 const rtTab=e.target.closest('[data-rt-tab]');if(rtTab){routineState.tab=rtTab.dataset.rtTab;render();return}
 if(e.target.closest('[data-rt-add-task]')){openForm('task',null,{dueDate:routineState.date||today()});return}
 if(e.target.closest('[data-rt-add-reminder]')){openForm('reminder',null,{date:routineState.date||today()});return}
 if(e.target.closest('[data-rt-add-habit]')){openForm('goal',null,{type:'Hábito',target:1,current:0,unit:'vez'});return}
 const rtSched=e.target.closest('[data-rt-schedule-today]');
 if(rtSched){const t=rows('task').find(x=>x.id===rtSched.dataset.rtScheduleToday);if(t){t.dueDate=today();t.updatedAt=Date.now();save();render();bridge()?.notify?.('Tarefa agendada para hoje.');}return}
 if(e.target.closest('[data-rt-reschedule-overdue]')){const tk=today();let n=0;rows('task').forEach(t=>{if(!t.completed&&t.dueDate&&t.dueDate<tk){t.dueDate=tk;t.updatedAt=Date.now();n++;}});if(n){save();routineState.date=tk;routineState.tab='day';render();bridge()?.notify?.(n+' tarefa(s) movida(s) para hoje.');}return}
 if(e.target.closest('[data-rt-clear-done]')){if(confirm('Remover todas as tarefas concluídas?')){const p=data();p.tasks=p.tasks.filter(t=>!t.completed);save();render();bridge()?.notify?.('Tarefas concluídas removidas.');}return}
 const rtFocus=e.target.closest('[data-rt-focus-task]');
 if(rtFocus){const id=rtFocus.dataset.rtFocusTask;timerState.taskId=timerState.taskId===id?null:id;render();return}
 if(e.target.closest('[data-rt-clear-focus]')){timerState.taskId=null;render();return}
 const rtPreset=e.target.closest('[data-rt-preset]');
 if(rtPreset){stopTimer();timerState.minutes=Number(rtPreset.dataset.rtPreset)||25;timerState.seconds=timerState.minutes*60;render();return}
 if(e.target.closest('[data-rt-timer-toggle]')){if(timerState.running)stopTimer();else startTimer();render();return}
 if(e.target.closest('[data-rt-timer-reset]')){stopTimer();timerState.seconds=timerState.minutes*60;render();return}
 const rtHabit=e.target.closest('[data-rt-habit-step]');
 if(rtHabit){const g=rows('goal').find(x=>x.id===rtHabit.dataset.id);if(g){const step=Number(rtHabit.dataset.rtHabitStep)||0;g.current=Math.max(0,Number(g.current||0)+step);g.updatedAt=Date.now();save();render();}return}
 const pjOpen=e.target.closest('[data-pj-open]');if(pjOpen){projectState.selectedId=pjOpen.dataset.pjOpen;query='';render();return}
 if(e.target.closest('[data-pj-back]')){projectState.selectedId=null;query='';render();return}
 const pjStatus=e.target.closest('[data-pj-status]');if(pjStatus){projectState.status=pjStatus.dataset.pjStatus;render();return}
 const pjLayout=e.target.closest('[data-pj-layout]');if(pjLayout){projectState.layout=pjLayout.dataset.pjLayout;render();return}
 const pjDTab=e.target.closest('[data-pj-detail-tab]');if(pjDTab){projectState.detailTab=pjDTab.dataset.pjDetailTab;render();return}
 const pjAddTask=e.target.closest('[data-pj-add-task]');if(pjAddTask){openForm('task',null,{projectId:pjAddTask.dataset.pjAddTask});return}
 const pjDup=e.target.closest('[data-pj-duplicate]');
 if(pjDup){const orig=rows('project').find(x=>x.id===pjDup.dataset.pjDuplicate);if(orig){const copy={...orig,id:uid(),name:(orig.name+' (cópia)').slice(0,160),status:'Ativo',createdAt:Date.now(),updatedAt:Date.now()};rows('project').unshift(copy);rows('task').filter(t=>t.projectId===orig.id).forEach(t=>{rows('task').unshift({...t,id:uid(),projectId:copy.id,completed:false,createdAt:Date.now(),updatedAt:Date.now()});});save();projectState.selectedId=copy.id;render();bridge()?.notify?.('Projeto duplicado com suas tarefas.');}return}
 const pjComp=e.target.closest('[data-pj-complete]');
 if(pjComp){const pr=rows('project').find(x=>x.id===pjComp.dataset.pjComplete);if(pr){pr.status='Concluído';pr.updatedAt=Date.now();save();render();bridge()?.notify?.('Projeto marcado como concluído.');}return}
 const pjUnlink=e.target.closest('[data-pj-unlink-task]');
 if(pjUnlink){const t=rows('task').find(x=>x.id===pjUnlink.dataset.pjUnlinkTask);if(t){t.projectId='';t.updatedAt=Date.now();save();render();bridge()?.notify?.('Tarefa desvinculada do projeto.');}return}
 const pjPrio=e.target.closest('[data-pj-task-prio]');
 if(pjPrio){const t=rows('task').find(x=>x.id===pjPrio.dataset.id);if(t){t.priority=pjPrio.dataset.pjTaskPrio;t.updatedAt=Date.now();save();render();}return}
 const pjFocus=e.target.closest('[data-pj-focus-routine]');
 if(pjFocus){timerState.taskId=pjFocus.dataset.pjFocusRoutine;active='routine';bridge()?.setCurrentView?.('routine');render();return}
 const add=e.target.closest('[data-life-add]');if(add){openForm(add.dataset.lifeAdd);return}
 const edit=e.target.closest('[data-life-edit]');if(edit){openForm(edit.dataset.lifeEdit,edit.dataset.id);return}
 const close=e.target.closest('[data-life-close]');if(close){closeModal(close);return}
 const del=e.target.closest('[data-life-delete]');if(del){if(confirm('Excluir este item?')){const p=data(),kind=del.dataset.lifeDelete,arr=types[kind].store;p[arr]=p[arr].filter(x=>x.id!==del.dataset.id);if(kind==='project'){p.tasks.forEach(t=>{if(t.projectId===del.dataset.id)t.projectId='';});if(projectState.selectedId===del.dataset.id)projectState.selectedId=null;}save();closeModal(del);render()}return}
 const toggle=e.target.closest('[data-life-toggle]');
 if(toggle){
  const kind=toggle.dataset.lifeToggle,row=rows(kind).find(x=>x.id===toggle.dataset.id);
  if(row){
   if(kind==='reminder'&&toggle.checked&&row.repeat&&row.repeat!=='Não repetir'){
    const nxt=nextOccurrence(row);
    if(nxt){row.date=nxt;row.completed=false;row.updatedAt=Date.now();save();setTimeout(()=>{render();bridge()?.notify?.('Próximo lembrete em '+brDate(nxt)+'.');},0);return}
   }
   row.completed=toggle.checked;row.updatedAt=Date.now();save();setTimeout(render,0);
  }
 }
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-rt-prio-filter]')){routineState.priority=e.target.value;render();return}
 if(e.target.matches('[data-pj-sort]')){projectState.sort=e.target.value;render();return}
 if(e.target.matches('[data-pj-task-filter]')){projectState.taskFilter=e.target.value;render();return}
 if(e.target.matches('[data-pj-set-status]')){const pr=rows('project').find(x=>x.id===e.target.dataset.pjSetStatus);if(pr){pr.status=e.target.value;pr.updatedAt=Date.now();save();render();bridge()?.notify?.('Status atualizado.');}return}
});
document.addEventListener('submit',e=>{
 const pqf=e.target.closest('[data-pj-quick-task]');
 if(pqf){
  e.preventDefault();
  const titleVal=(pqf.elements.title?.value||'').trim();
  if(!titleVal)return;
  const item={id:uid(),title:titleVal.slice(0,240),description:'',dueDate:(pqf.elements.dueDate?.value||'').slice(0,10),time:'',priority:pqf.elements.priority?.value||'Média',category:(pqf.elements.category?.value||'').slice(0,80),projectId:pqf.dataset.pjQuickTask,completed:false,createdAt:Date.now(),updatedAt:Date.now()};
  rows('task').unshift(item);
  save();
  render();
  $('.pj-detail-main .rt-quick-add input[name="title"]')?.focus();
  bridge()?.notify?.('Tarefa adicionada ao projeto.');
  return;
 }
 const plf=e.target.closest('[data-pj-link-existing]');
 if(plf){
  e.preventDefault();
  const tid=plf.elements.taskId?.value;
  const t=rows('task').find(x=>x.id===tid);
  if(t){t.projectId=plf.dataset.pjLinkExisting;t.updatedAt=Date.now();save();render();bridge()?.notify?.('Tarefa vinculada ao projeto.');}
  return;
 }
 const qf=e.target.closest('[data-rt-quick-form]');
 if(qf){
  e.preventDefault();
  const titleVal=(qf.elements.title?.value||'').trim();
  if(!titleVal)return;
  const item={id:uid(),title:titleVal.slice(0,240),description:'',dueDate:routineState.tab==='unscheduled'?'':(routineState.date||today()),time:(qf.elements.time?.value||'').slice(0,5),priority:qf.elements.priority?.value||'Média',category:(qf.elements.category?.value||'').slice(0,80),projectId:(qf.elements.projectId?.value||'').slice(0,90),completed:false,createdAt:Date.now(),updatedAt:Date.now()};
  rows('task').unshift(item);
  save();
  if(routineState.tab!=='day'&&routineState.tab!=='unscheduled')routineState.tab='day';
  render();
  $('.rt-quick-add input[name="title"]')?.focus();
  bridge()?.notify?.('Tarefa adicionada.');
  return;
 }
 const form=e.target.closest('[data-life-form]');if(!form)return;e.preventDefault();const key=form.dataset.lifeForm,config=types[key],item={...(rows(key).find(x=>x.id===form.dataset.id)||{}),id:form.dataset.id||uid(),createdAt:Date.now(),updatedAt:Date.now()};for(const f of config.fields){const [k,,t]=f,el=form.elements[k];item[k]=t==='checkbox'?el.checked:el.value;}if(key==='transaction'||key==='goal')for(const k of ['amount','target','current'])if(item[k]!==undefined)item[k]=Number(item[k]||0);let arr=rows(key),idx=arr.findIndex(x=>x.id===item.id);if(idx<0)arr.unshift(item);else arr[idx]=item;save();form.closest('.life-modal-backdrop').remove();render();bridge()?.notify?.('Salvo no seu espaço.');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.life-modal-backdrop')){$('.life-modal-backdrop').remove();return}});document.addEventListener('input',e=>{if(e.target.matches('[data-life-search]')){const inRt=e.target.classList.contains('rt-search');query=e.target.value.trim().toLowerCase();const pos=e.target.selectionStart;render();const next=$(inRt?'.rt-search':'[data-life-search]');next?.focus();next?.setSelectionRange(pos,pos)}});
const oldRender=window.NolvyaBridge?.refresh;window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){active='search';bridge()?.setCurrentView?.('search');render()}});
window.addEventListener('load',()=>{active=bridge()?.context?.().view||'routine';render()});
})();
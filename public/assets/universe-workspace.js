/* Shared presentation for the legacy and Pulse workspaces. No credentials or records are stored here. */
(()=>{'use strict';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes={
 aurora:['Aurora','Claro','#f5f0ff','#d9caff','#7656f4','#00a99d'],
 claro:['Executivo claro','Claro','#f3f5f9','#dce6fa','#3869d4','#168878'],
 pro:['Executivo escuro','Escuro','#101629','#243963','#9e8cff','#47d5cf'],
 noite:['Meia-noite','Escuro','#17133b','#39327d','#b8a2ff','#57d6df'],
 grafite:['Grafite','Escuro','#181b21','#333945','#b1b8c7','#56c3b5'],
 oceano:['Oceano','Escuro','#082b3b','#135575','#71ceff','#50e3c2'],
 floresta:['Floresta','Escuro','#102c25','#24533e','#a3e5a7','#68d6bb'],
 poente:['Poente','Claro','#fff0e7','#ffd3af','#bc4c2d','#a56416'],
 sakura:['Sakura','Claro','#fff0f5','#ffd1e2','#b93877','#7656d2'],
 areia:['Areia','Claro','#fbf3e3','#ebd9b9','#8a5a28','#477a64'],
 neon:['Neon','Escuro','#190e30','#402164','#d390ff','#52e6d0'],
 contraste:['Alto contraste','Escuro','#080808','#252525','#ffdf43','#63e7ff']
};
const key='nolvya.universe.appearance.v1';
let pref={theme:'aurora',scene:'galaxia',compact:false,reduce:false},hasPreference=false;
try{const x=JSON.parse(localStorage.getItem(key)||'{}');if(themes[x.theme]){pref.theme=x.theme;hasPreference=true;}if(['galaxia','planeta','mundo'].includes(x.scene))pref.scene=x.scene;pref.compact=x.compact===true;pref.reduce=x.reduce===true}catch(_){}
function apply(){const root=document.documentElement,t=themes[pref.theme];root.dataset.nvTheme=pref.theme;root.dataset.nvMode=t[1]==='Escuro'?'dark':'light';root.dataset.nvDensity=pref.compact?'compact':'normal';root.dataset.nvMotion=pref.reduce?'reduced':'normal';root.style.setProperty('--nv-bg',t[2]);root.style.setProperty('--nv-wash',t[3]);root.style.setProperty('--nv-accent',t[4]);root.style.setProperty('--nv-second',t[5]);}
function setMode(mode){if((themes[pref.theme][1]==='Escuro')===(mode==='dark'))return;pref.theme=mode==='dark'?'pro':'aurora';save()}
function save(){hasPreference=true;try{localStorage.setItem(key,JSON.stringify(pref))}catch(_){}apply()}
apply();
const icons={
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
 routine:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 2 2 4-4"/>',
 projects:'<path d="M3 7h7l2 2h9v11H3z"/><path d="M3 7V5h7l2 2h7"/>',
 notes:'<path d="M5 3h10l5 5v13H5zM14 3v6h6M8 13h9m-9 4h7"/>',
 goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 personal:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
 finance:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10h18m-5 5h3"/>',
 reminders:'<path d="M18 9a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8M9 20h6"/>',
 graph:'<circle cx="5" cy="12" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="m7 11 9-5m-9 7 9 5"/>',
 appearance:'<path d="M12 3a9 9 0 1 0 0 18c3 0 3-2 2-3s0-3 2-3h2c5 0 3-12-6-12z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="9" r="1"/>',
 tools:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
};
const icon=n=>'<svg class="nv-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(icons[n]||icons.tools)+'</svg>';
const pulse=()=>window.NolvyaUniversePulse;
const legacy=()=>window.NolvyaBridge;
const reader=()=>pulse()?.reader()??legacy()?.context().isReader??true;
const records=()=>pulse()?.data()||legacy()?.state()?.personal||{};
const go=v=>{if(pulse()){pulse().go(v);return}const b=legacy();if(!b)return;if(['galaxy','tools','favorites'].includes(v)||['home','routine','projects','notes','goals','finance','reminders'].includes(v)){const el=document.querySelector('[data-view="'+v+'"]');if(el)el.click();else{b.setCurrentView(v);b.refresh()}}};
const open=(kind,id='',extra={})=>{if(reader())return;if(pulse())pulse().open(kind,id,extra);else window.NolvyaLifeUI?.open(kind,id,extra)};
function action(label,act,cl=''){return '<button type="button" class="nv-btn '+cl+'" data-nv-action="'+E(act)+'">'+E(label)+'</button>'}
const dest=(label,v,cl='')=>'<button type="button" class="nv-btn '+cl+'" data-nv-go="'+E(v)+'">'+E(label)+'</button>';
function globe(){
 if(pref.scene==='mundo'){
  const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',hourCycle:'h23'}).format(new Date())),night=h<6||h>=18;
  return '<div class="nv-globe" aria-hidden="true"><svg viewBox="0 0 360 260" class="nv-orbit-art"><defs><radialGradient id="nv-earth" cx="28%" cy="25%"><stop stop-color="'+(night?'#5579ae':'#92e8ec')+'"/><stop offset=".53" stop-color="'+(night?'#213868':'#268bb0')+'"/><stop offset="1" stop-color="#172349"/></radialGradient><clipPath id="nv-earth-clip"><circle cx="180" cy="130" r="82"/></clipPath></defs><circle cx="180" cy="130" r="94" fill="none" stroke="var(--nv-second)" opacity=".5" stroke-dasharray="3 6"/><circle cx="180" cy="130" r="82" fill="url(#nv-earth)"/><g clip-path="url(#nv-earth-clip)" fill="'+(night?'#69977f':'#70b68c')+'"><path d="M105 87l22-18 21 5 9 17-11 16-12 1-2 15-15 1-10-13zM134 123l20 3 13 15-3 17-11 15-9 23-8-14 4-24-11-20zM171 80l17-20 33 2 32 16 18 21-15 14-22-9-15 11-9-10-14 8-14-10-14 2-7-13zM185 111l25 3 12 18-8 24-16 22-12-7-5-21-10-19zM233 158l25-2 11 15-10 12-24-4-7-12z"/></g><g fill="none" stroke="white" opacity=".21"><ellipse cx="180" cy="130" rx="40" ry="82"/><path d="M99 112q81 25 162 0m-159 37q78 22 157 0"/></g></svg></div>';
 }
 return '<div class="nv-globe" aria-hidden="true"><svg viewBox="0 0 360 260" class="nv-orbit-art '+(pref.scene==='planeta'?'nv-planet-scene':'')+'"><defs><radialGradient id="nv-core" cx="30%" cy="24%"><stop stop-color="#fff"/><stop offset=".24" stop-color="#c4b1ff"/><stop offset=".66" stop-color="var(--nv-accent)"/><stop offset="1" stop-color="#34206c"/></radialGradient><radialGradient id="nv-halo"><stop stop-color="var(--nv-accent)" stop-opacity=".25"/><stop offset="1" stop-color="var(--nv-accent)" stop-opacity="0"/></radialGradient></defs><circle cx="180" cy="130" r="123" fill="url(#nv-halo)"/><g fill="none" stroke="var(--nv-accent)" opacity=".46" stroke-width="1.2"><ellipse cx="180" cy="130" rx="154" ry="48" transform="rotate(-19 180 130)"/><ellipse cx="180" cy="130" rx="135" ry="69" transform="rotate(26 180 130)"/><circle cx="180" cy="130" r="92" stroke-dasharray="3 6"/></g><circle cx="180" cy="130" r="54" fill="url(#nv-core)"/><g fill="none" stroke="#fff" opacity=".28"><ellipse cx="180" cy="130" rx="25" ry="54"/><ellipse cx="180" cy="130" rx="43" ry="54"/><path d="M127 118q53 18 106 0m-103 30q50 18 100 0M180 76v108"/></g><circle cx="48" cy="165" r="9" fill="#ff8dba"/><circle cx="299" cy="87" r="11" fill="var(--nv-second)"/><circle cx="95" cy="66" r="6" fill="#ffac58"/><circle cx="259" cy="204" r="7" fill="var(--nv-accent)"/><g fill="var(--nv-accent)"><circle cx="31" cy="89" r="2"/><circle cx="324" cy="147" r="2"/><circle cx="246" cy="31" r="2"/><circle cx="105" cy="218" r="2"/></g></svg></div>'}
function weekChart(tasks){
 const now=new Date(),days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(d)});
 const rows=days.map(d=>{const items=tasks.filter(t=>t.dueDate===d);return {d,total:items.length,done:items.filter(t=>t.completed===true||t.status==='Concluída'||t.status==='Concluído').length}});
 const max=Math.max(1,...rows.map(r=>r.total));
 return '<div class="nv-week" role="group" aria-label="Tarefas por prazo nos últimos sete dias">'+rows.map(r=>'<div class="nv-week-day" title="'+E(r.d+': '+r.done+' de '+r.total)+'"><span class="nv-week-track"><i style="height:'+Math.round(r.done/max*100)+'%"></i><b style="height:'+Math.round((r.total-r.done)/max*100)+'%"></b></span><small>'+E(new Date(r.d+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''))+'</small><span class="nv-sr">'+r.done+' de '+r.total+' concluídas</span></div>').join('')+'</div>';
}
function dashboard(d,mode){
 const arr=k=>Array.isArray(d?.[k])?d[k]:[],tasks=arr('tasks'),projects=arr('projects'),notes=arr('notes'),goals=arr('goals');
 const done=t=>t.completed===true||t.status==='Concluída'||t.status==='Concluído';
 const td=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
 const today=tasks.filter(t=>t.dueDate===td),complete=today.filter(done).length;
 const pct=today.length?Math.round(complete/today.length*100):0;
 const first=(tasks.filter(t=>!done(t)).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999')))[0];
 const metrics=[['projects','Projetos',projects.length,'projects'],['routine','Tarefas',tasks.filter(t=>!done(t)).length,'routine'],['notes','Ideias e notas',notes.length,'notes'],['goals','Objetivos',goals.length,'goals']];
 return '<div class="nv-dashboard"><div class="nv-kicker"><span class="nv-dot"></span> SEU UNIVERSO</div><h1>Visão geral <em>conectada.</em></h1><p class="nv-lead">Seu espaço para organizar ideias, acompanhar projetos e avançar um passo de cada vez.</p>'+
 '<section class="nv-hero"><div><div class="nv-kicker">PRÓXIMO PASSO</div><h2>'+E(first?.title||'Seu próximo passo começa aqui.')+'</h2><p>'+E(first?.description||'Planeje sua rotina e conecte suas tarefas aos projetos.')+'</p><div class="nv-progress"><i style="width:'+pct+'%"></i></div><small>'+complete+' de '+today.length+' tarefas de hoje concluídas</small><div class="nv-actions">'+dest('Abrir rotina','routine','primary')+(!reader()?action('＋ Nova tarefa','new-task'):'')+'</div></div>'+globe()+'</section>'+
 '<div class="nv-metrics">'+metrics.map(([ic,label,n,v])=>'<button type="button" class="nv-metric" data-nv-go="'+v+'"><span class="nv-metric-icon">'+icon(ic)+'</span><span>'+E(label)+'</span><strong>'+n+'</strong><small>Explorar ↗</small></button>').join('')+'</div>'+
 '<div class="nv-panels"><section class="nv-panel"><div class="nv-panel-head"><h2>Projetos em movimento</h2>'+dest('Ver projetos','projects')+'</div>'+
 (projects.length?projects.slice(0,5).map(p=>{const list=tasks.filter(t=>t.projectId===p.id),n=list.filter(done).length,pc=list.length?Math.round(n/list.length*100):0;return '<div class="nv-record"><div><b>'+E(p.name)+'</b><small>'+E(p.status||'Projeto')+' · '+n+'/'+list.length+' tarefas</small></div><span>'+pc+'%</span></div><div class="nv-progress"><i style="width:'+pc+'%"></i></div>'}).join(''):'<p class="nv-empty">Seus projetos aparecerão aqui quando você criar o primeiro.</p>')+
 '</section><section class="nv-panel"><div class="nv-panel-head"><h2>Seu mapa</h2></div><p>Explore as conexões entre seus registros e organize sua vida por área.</p><div class="nv-actions">'+action('Mapa de conexões','graph')+action('Gestão pessoal','personal')+action('Personalizar visual','appearance')+action('Ferramentas rápidas','quick-tools')+'</div></section></div>'+
 '<div class="nv-panels"><section class="nv-panel"><h2>Ritmo da semana</h2><p>Tarefas com prazo nos últimos sete dias.</p>'+weekChart(tasks)+'</section><section class="nv-panel"><h2>Objetivos</h2>'+
 (goals.length?goals.slice(0,4).map(g=>{const target=Number(g.target)||0,current=Number(g.current)||0,pct=target?Math.min(100,Math.max(0,Math.round(current/target*100))):0;return '<div class="nv-record"><b>'+E(g.name)+'</b><span>'+pct+'%</span></div><div class="nv-progress"><i style="width:'+pct+'%"></i></div>'}).join(''):'<p class="nv-empty">Nenhum objetivo registrado.</p>')+dest('Ver objetivos','goals')+'</section></div></div>';
}
function dialog(title,body){let d=document.getElementById('nv-dialog');if(!d){d=document.createElement('dialog');d.id='nv-dialog';d.className='nv-dialog';document.body.append(d);d.addEventListener('click',e=>{if(e.target===d)d.close()})}if(d.open)d.close();d.innerHTML='<div class="nv-dialog-head"><h2>'+E(title)+'</h2><button type="button" data-nv-close aria-label="Fechar">×</button></div>'+body;d.showModal();return d}
function appearance(){dialog('Aparência do espaço','<p>Escolha um tema para este navegador. Seus registros permanecem no espaço atual.</p><div class="nv-theme-grid">'+Object.entries(themes).map(([id,t])=>'<button type="button" class="nv-theme-option" data-nv-theme-choice="'+id+'" aria-pressed="'+(pref.theme===id)+'"><span class="nv-swatch" style="--a:'+t[2]+';--b:'+t[3]+';--c:'+t[4]+'"></span><b>'+E(t[0])+'</b><small>'+t[1]+'</small></button>').join('')+'</div><label class="nv-setting">Visual do universo <select data-nv-pref="scene">'+[['galaxia','Galáxia'],['planeta','Planeta'],['mundo','Mundo']].map(([v,l])=>'<option value="'+v+'" '+(pref.scene===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label class="nv-setting"><input type="checkbox" data-nv-pref="compact" '+(pref.compact?'checked':'')+'> Layout compacto</label><label class="nv-setting"><input type="checkbox" data-nv-pref="reduce" '+(pref.reduce?'checked':'')+'> Reduzir animações</label>')}
const areas=['Saúde','Casa','Estudos','Família','Trabalho'];
let area='Saúde';
function personal(){const tasks=(records().tasks||[]).filter(t=>t.category==='Gestão pessoal · '+area);dialog('Gestão pessoal','<p>Organize tarefas por área. Elas também aparecem na sua rotina.</p><div class="nv-area-tabs">'+areas.map(a=>'<button type="button" class="nv-btn" data-nv-area="'+E(a)+'" aria-pressed="'+(a===area)+'">'+E(a)+'</button>').join('')+'</div><div class="nv-personal-list">'+(tasks.length?tasks.map(t=>'<div class="nv-record"><b>'+E(t.title)+'</b>'+(!reader()?'<button type="button" class="nv-btn" data-nv-edit="'+E(t.id)+'">Editar</button>':'')+'</div>').join(''):'<p class="nv-empty">Nenhum item nesta área.</p>')+'</div>'+(!reader()?'<div class="nv-actions">'+action('＋ Adicionar item','personal-add')+'</div>':''))}
let focusSeconds=25*60,focusDeadline=0,focusInterval=null;
function updateClock(){const el=document.getElementById('nv-clock');if(el)el.textContent=String(Math.floor(focusSeconds/60)).padStart(2,'0')+':'+String(focusSeconds%60).padStart(2,'0')}
function tick(){if(!focusDeadline)return;focusSeconds=Math.max(0,Math.ceil((focusDeadline-Date.now())/1000));updateClock();if(!focusSeconds){clearInterval(focusInterval);focusInterval=null;focusDeadline=0;const b=document.getElementById('nv-clock-toggle');if(b)b.textContent='Iniciar'}}
function quickTools(){const d=dialog('Ferramentas rápidas','<div class="nv-tool-grid"><section><h3>Foco</h3><p id="nv-clock" class="nv-clock"></p><div class="nv-actions"><button type="button" class="nv-btn" id="nv-clock-toggle" data-nv-clock="toggle">'+(focusDeadline?'Pausar':'Iniciar')+'</button><button type="button" class="nv-btn" data-nv-clock="reset">Reiniciar</button></div></section><section><h3>Porcentagem</h3><label>Valor <input id="nv-amount" inputmode="decimal" placeholder="100"></label><label>Percentual <input id="nv-percent" inputmode="decimal" placeholder="15"></label><output id="nv-result">Informe os valores.</output></section><section><h3>Contador de palavras</h3><label class="nv-sr" for="nv-words">Texto</label><textarea id="nv-words" rows="4" placeholder="Digite ou cole um texto"></textarea><output id="nv-word-count">0 palavras · 0 caracteres</output></section></div>');updateClock()}
document.addEventListener('input',e=>{if(!e.target.closest('#nv-dialog'))return;
 if(e.target.id==='nv-amount'||e.target.id==='nv-percent'){const parse=id=>Number(document.getElementById(id).value.trim().replace(',','.'));const a=parse('nv-amount'),b=parse('nv-percent');document.getElementById('nv-result').textContent=document.getElementById('nv-amount').value.trim()&&document.getElementById('nv-percent').value.trim()&&Number.isFinite(a*b)?(a*b/100).toLocaleString('pt-BR',{maximumFractionDigits:4}):'Informe valores válidos.'}
 if(e.target.id==='nv-words'){const t=e.target.value;document.getElementById('nv-word-count').textContent=(t.trim()?t.trim().split(/\s+/).length:0)+' palavras · '+t.length+' caracteres'}
});
function installNav(){const side=document.querySelector('.shell #sidebar')||document.querySelector('.app-shell #sidebar')||document.querySelector('aside#sidebar');if(!side||side.querySelector('.nv-nav-extras'))return;const nav=document.createElement('div');nav.className='nv-nav-extras';nav.innerHTML='<span class="nv-nav-label">Universo</span>'+(pulse()?[['personal','Gestão pessoal'],['appearance','Aparência'],['quick-tools','Ferramentas rápidas']]:[['graph','Conexões'],['personal','Gestão pessoal'],['appearance','Aparência'],['quick-tools','Ferramentas rápidas']]).map(([n,l])=>'<button type="button" class="nv-nav-button" data-nv-action="'+n+'">'+icon(n)+'<span>'+l+'</span></button>').join('');const anchor=side.querySelector('.tree-scroll,.side-bottom,.sidebar-footer');if(anchor)side.insertBefore(nav,anchor);else side.append(nav)}
document.addEventListener('click',e=>{const clock=e.target.closest('[data-nv-clock]');if(clock){e.preventDefault();if(clock.dataset.nvClock==='reset'){clearInterval(focusInterval);focusInterval=null;focusDeadline=0;focusSeconds=25*60}else if(focusDeadline){tick();clearInterval(focusInterval);focusInterval=null;focusDeadline=0}else{if(!focusSeconds)focusSeconds=25*60;focusDeadline=Date.now()+focusSeconds*1000;focusInterval=setInterval(tick,250)}updateClock();const b=document.getElementById('nv-clock-toggle');if(b)b.textContent=focusDeadline?'Pausar':'Iniciar';return}
 const toggle=e.target.closest('[data-act="theme"]');if(toggle&&pulse()){e.preventDefault();e.stopPropagation();const mode=themes[pref.theme][1]==='Escuro'?'light':'dark';setMode(mode);pulse().setMode(mode);return}
 const el=e.target.closest('[data-nv-action],[data-nv-go],[data-nv-close],[data-nv-theme-choice],[data-nv-area],[data-nv-edit]');if(!el)return;e.preventDefault();e.stopPropagation();
 if(el.hasAttribute('data-nv-close')){document.getElementById('nv-dialog')?.close();return}
 if(el.dataset.nvThemeChoice){pref.theme=el.dataset.nvThemeChoice;save();pulse()?.setMode(themes[pref.theme][1]==='Escuro'?'dark':'light');appearance();return}
 if(el.dataset.nvArea){area=el.dataset.nvArea;personal();return}
 if(el.dataset.nvEdit){document.getElementById('nv-dialog')?.close();open('task',el.dataset.nvEdit);return}
 if(el.dataset.nvGo){go(el.dataset.nvGo);return}
 const a=el.dataset.nvAction;if(a==='appearance')appearance();else if(a==='quick-tools')quickTools();else if(a==='personal')personal();else if(a==='graph'){if(pulse())go('graph');else go('galaxy')}else if(a==='new-task')open('task');else if(a==='personal-add'){document.getElementById('nv-dialog')?.close();open('task','',{category:'Gestão pessoal · '+area})}
},true);
document.addEventListener('change',e=>{const p=e.target.dataset.nvPref;if(p==='scene'&&['galaxia','planeta','mundo'].includes(e.target.value)){pref.scene=e.target.value;save();const g=document.querySelector('.nv-globe');if(g)g.outerHTML=globe();return}if(p==='compact'||p==='reduce'){pref[p]=e.target.checked;save()}});
const obs=new MutationObserver(installNav);obs.observe(document.documentElement,{childList:true,subtree:true});document.addEventListener('DOMContentLoaded',installNav);
window.NolvyaUniverseUI=Object.freeze({dashboard,appearance,personal,setMode,initializeMode:mode=>{if(!hasPreference)setMode(mode)}});
})();

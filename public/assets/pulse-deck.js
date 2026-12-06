(() => {
 'use strict';
 const labels={web:'Abrir site no PC',app:'Abrir programa no PC',key:'Atalho de teclado',page:'Abrir página do Deck'};
 const colors={lime:'Lima',cyan:'Azul',violet:'Violeta',amber:'Âmbar',slate:'Cinza'};
 const paths={web:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a15 15 0 0 1 0 16m0-16a15 15 0 0 0 0 16"/>',app:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',key:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h2m2 0h2m2 0h2m-9 4h8"/>',page:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8m-3-3 3 3-3 3"/>',deck:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const svg=x=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+(paths[x]||paths.deck)+'</svg>';
 const id=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const initial=()=>({pinned:false,profiles:[{id:'work',name:'Modo Trabalho',pages:[{id:'main',name:'Principal',keys:[{id:'sample-page',label:'Abrir foco',kind:'page',target:'focus',color:'lime'},{id:'sample-web',label:'Pesquisar',kind:'web',target:'https://www.google.com/',color:'cyan'},{id:'sample-app',label:'Abrir editor',kind:'app',target:'editor',color:'violet'},{id:'sample-key',label:'Copiar',kind:'key',target:'Ctrl+C',color:'amber'}]},{id:'focus',name:'Foco',keys:[{id:'sample-back',label:'Voltar ao início',kind:'page',target:'main',color:'lime'}]}]}]});
 let data=initial(), revision=0, ready=false, loading=false, dirty=false, conflict=false, error='', notice='', editing=false, draftKey=null, wide=false, profileId='work', pageId='main', saves=Promise.resolve(), editVersion=0, layoutTimer=null;
 const profile=()=>data.profiles.find(x=>x.id===profileId)||data.profiles[0];
 const page=()=>profile().pages.find(x=>x.id===pageId)||profile().pages[0];
 const root=()=>document.getElementById('nolvyaDeck');
 const mark=()=>{if(root())mount(root());syncCard();};
 const status=(s)=>{notice=s;const el=root()?.querySelector('.deck-notice');if(el)el.textContent=s;};
 async function request(body) {
  const r=await fetch('/api/pulse-deck.php',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json','X-CSRF-Token':window.__PULSE__?.csrf||''}:{},body:body?JSON.stringify(body):undefined});
  const out=await r.json();if(!r.ok)throw Object.assign(new Error(out.message||'Falha no servidor.'),{status:r.status});return out;
 }
 async function load(){
  if(ready||loading)return;loading=true;error='';
  try{const r=await request();revision=r.revision;data=r.layout||initial();ready=true;}
  catch(e){error=e.message||'Não foi possível carregar o Deck.';}
  finally{loading=false;mark();window.dispatchEvent(new Event('nolvya-deck-pin')); }
 }
 function save(){
  dirty=true;const epoch=++editVersion;syncCard();updateStatus();clearTimeout(layoutTimer);
  layoutTimer=setTimeout(()=>flush(epoch),160);
 }
 function flush(epoch=++editVersion){
  clearTimeout(layoutTimer);
  const layout=JSON.parse(JSON.stringify(data));
  saves=saves.then(async()=>{
   if(epoch!==editVersion||conflict||!dirty)return;
   try{const r=await request({revision,layout});revision=r.revision;if(epoch===editVersion){dirty=false;error='';}}
   catch(e){error=e.message||'Não foi possível salvar.';if(e.status===409)conflict=true;}
   finally{syncCard();updateStatus();}
  });
 }
 function updateStatus(){
  const el=root()?.querySelector('.deck-sync');
  if(el)el.textContent=error||(!ready?'Carregando…':dirty?'Alterações ainda não salvas':'Salvo na conta');
  const retry=root()?.querySelector('[data-deck=retry]');
  if(retry)retry.hidden=!error||conflict;
 }
 function card(){
  return '<section class="deck-card" id="deckToolCard"><div class="deck-card-mark">'+svg('deck')+'</div><div class="deck-card-copy"><span>ESTAÇÃO DE CONTROLE</span><h2>Stream Deck</h2><p>Seu painel de atalhos, do computador para o celular.</p><span class="deck-card-status" role="status"></span></div><div class="deck-card-actions"><button type="button" class="btn primary" data-act="nav" data-value="deck">Abrir Stream Deck</button><label><input type="checkbox" data-deck="pin" '+(data.pinned?'checked':'')+' '+(!ready?'disabled':'')+'> Fixar na barra lateral</label></div></section>';
 }
 function syncCard(){
  const card=document.getElementById('deckToolCard');if(!card)return;
  const cb=card.querySelector('input');cb.checked=data.pinned;cb.disabled=!ready||conflict;
  card.querySelector('.deck-card-status').textContent=error||(dirty?'Alterações ainda não salvas':'');
 }
 const act=(name,label,extra='')=>'<button type="button" class="deck-btn" data-deck="'+name+'" '+extra+'>'+esc(label)+'</button>';
 function installRow(){
  const st=window.NolvyaInstall?.state()||{};
  return '<div class="deck-info-line"><div><strong>Nolvya como app</strong><p>Abra o Nolvya inteiro pela tela inicial do celular.</p></div>'+(st.installed?'<span class="deck-chip">Instalado</span>':st.available?'<button type="button" class="deck-btn" data-act="install-app">Instalar app</button>':'<button type="button" class="deck-btn" data-act="install-help">Como instalar</button>')+'</div>';
 }
 function editForm(){
  if(!draftKey)return '';
  const k=draftKey;const options=(dict,cur)=>Object.entries(dict).map(([v,l])=>'<option value="'+esc(v)+'" '+(cur===v?'selected':'')+'>'+esc(l)+'</option>').join('');
  const pages=Object.fromEntries(profile().pages.filter(p=>p.id!==page().id).map(p=>[p.id,p.name]));
  return '<form class="deck-form" id="deckKeyForm"><h3>'+(k.id?'Editar botão':'Novo botão')+'</h3><label>Nome<input name="label" required maxlength="40" value="'+esc(k.label)+'"></label><label>Ação<select name="kind">'+options(labels,k.kind)+'</select></label><label>Cor<select name="color">'+options(colors,k.color)+'</select></label><label data-deck-target="text">Destino / atalho<input name="target" maxlength="500" value="'+esc(k.kind==='page'?'':k.target)+'"></label><label data-deck-target="page">Página de destino<select name="route"><option value="">Selecione</option>'+options(pages,k.target)+'</select></label><div class="deck-form-actions"><button class="deck-btn deck-primary" type="submit">Salvar botão</button>'+act('cancel-key','Cancelar')+(k.id?act('remove-key','Excluir botão'):'')+'</div></form>';
 }
 function formKind(){
  const f=document.getElementById('deckKeyForm');if(!f)return;
  const k=f.elements.kind.value, isPage=k==='page';f.querySelector('[data-deck-target=text]').hidden=isPage;f.querySelector('[data-deck-target=page]').hidden=!isPage;f.elements.target.required=!isPage;f.elements.route.required=isPage;
  f.elements.target.placeholder=k==='web'?'https://exemplo.com':k==='key'?'Ctrl+Shift+S':'Identificador, ex.: editor';
 }
 function mount(el){
  el.classList.toggle('deck-wide',wide);
  if(!ready){el.innerHTML='<section class="deck-wait"><h2>Stream Deck</h2><p>'+esc(error||'Carregando o painel da sua conta…')+'</p>'+(error?act('retry','Tentar novamente'):'')+'</section>';return;}
  const p=profile(), g=page();
  el.innerHTML='<header class="deck-hero"><div><span class="deck-eyebrow">NOLVYA ONE / FERRAMENTAS</span><h1>Stream Deck</h1><p>Monte no computador. Use no celular.</p></div><span class="deck-chip"><i></i> Windows ainda não conectado</span></header><div class="deck-layout"><section class="deck-console"><div class="deck-toolbar"><label><span class="deck-sr">Perfil</span><select data-deck="profile">'+data.profiles.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><div>'+act('edit',editing?'Concluir edição':'Editar painel','aria-pressed="'+editing+'"')+act('wide',wide?'Sair da tela cheia':'Tela cheia')+'</div></div><div class="deck-pages" aria-label="Páginas do painel">'+p.pages.map(x=>act('page',x.name,'data-id="'+esc(x.id)+'" aria-pressed="'+(x.id===g.id)+'"')).join('')+'</div><div class="deck-keys" aria-label="Botões de '+esc(g.name)+'">'+g.keys.map((k,i)=>'<div class="deck-cell"><button type="button" class="deck-key deck-color-'+(colors[k.color]?k.color:'slate')+'" data-deck="'+(editing?'edit-key':'run')+'" data-id="'+esc(k.id)+'">'+svg(k.kind)+'<strong>'+esc(k.label)+'</strong><small>'+esc(labels[k.kind])+'</small></button>'+(editing?'<div class="deck-reorder">'+act('move','←','data-step="-1" data-id="'+esc(k.id)+'" aria-label="Mover '+esc(k.label)+' para trás" '+(!i?'disabled':''))+act('move','→','data-step="1" data-id="'+esc(k.id)+'" aria-label="Mover '+esc(k.label)+' para frente" '+(i===g.keys.length-1?'disabled':''))+'</div>':'')+'</div>').join('')+(editing?'<div class="deck-cell">'+act('new-key','+ Novo botão','class-placeholder')+'</div>':'')+'</div>'+(!g.keys.length&&!editing?'<p class="deck-empty">Esta página está vazia. Use Editar painel para adicionar botões.</p>':'')+'<div class="deck-result"><span class="deck-sync" role="status"></span>'+act('retry','Tentar salvar de novo','hidden')+'<p class="deck-notice" role="status">'+esc(notice)+'</p></div></section><aside class="deck-info">'+(editing?'<form class="deck-create" id="deckAdd"><h3>Organizar painel</h3><label>Nome<input name="name" required maxlength="40"></label><div class="deck-form-actions"><button class="deck-btn" name="create" value="profile">Novo perfil</button><button class="deck-btn" name="create" value="page">Nova página</button><button class="deck-btn" name="create" value="rename-profile">Renomear perfil</button><button class="deck-btn" name="create" value="rename-page">Renomear página</button></div><div class="deck-form-actions">'+(data.profiles.length>1?act('remove-profile','Excluir perfil'):'')+(p.pages.length>1?act('remove-page','Excluir página'):'')+'</div></form>'+editForm():'')+'<section><span class="deck-eyebrow">GUIA RÁPIDO</span><h2>Seu computador</h2><p>O executável para Windows ainda está em desenvolvimento. Quando disponível, ele vai receber as ações depois de um pareamento único.</p><p>Por enquanto, você pode montar o painel e testar a navegação entre páginas. Ações do PC não são enviadas.</p>'+installRow()+'</section></aside></div>';
  formKind();updateStatus();
 }
 function rerender(focus){mark();if(focus)root()?.querySelector(focus)?.focus({preventScroll:true});}
 function isWeb(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-deck]');if(!b)return;const a=b.dataset.deck;
  if(a==='retry'){if(!ready)load();else{error='';flush();}return;}
  if(!ready)return;
  const g=page(), k=g.keys.find(x=>x.id===b.dataset.id);
  if(a==='wide'){wide=!wide;rerender('[data-deck=wide]');return;}
  if(a==='page'){pageId=b.dataset.id;draftKey=null;notice='';rerender('[data-deck=page][aria-pressed=true]');return;}
  if(a==='run'&&k){if(k.kind==='page'&&profile().pages.some(p=>p.id===k.target)){pageId=k.target;notice='Página aberta.';rerender('[data-deck=page][aria-pressed=true]');}else status('O executável do Windows ainda não está disponível. Nenhum comando foi enviado.');return;}
  if(conflict&&['edit-key','new-key','remove-key','move','remove-profile','remove-page'].includes(a)){status('O painel foi alterado em outra sessão. Copie as alterações desta aba antes de recarregar.');return;}
  if(a==='remove-profile'&&data.profiles.length>1&&confirm('Excluir este perfil e todos os seus botões?')){data.profiles=data.profiles.filter(x=>x.id!==profile().id);profileId=data.profiles[0].id;pageId=data.profiles[0].pages[0].id;draftKey=null;save();rerender('[data-deck=edit]');return;}
  if(a==='remove-page'&&profile().pages.length>1&&confirm('Excluir esta página e os atalhos que levam a ela?')){const p=profile();p.pages=p.pages.filter(x=>x.id!==g.id);for(const x of p.pages)x.keys=x.keys.filter(k=>k.kind!=='page'||k.target!==g.id);pageId=p.pages[0].id;draftKey=null;save();rerender('[data-deck=edit]');return;}
  if(a==='edit'){editing=!editing;draftKey=null;rerender('[data-deck=edit]');return;}
  if(a==='edit-key'&&k||a==='new-key'){draftKey=k?{...k}:{label:'',kind:'web',target:'',color:'lime'};rerender('#deckKeyForm input');return;}
  if(a==='cancel-key'){draftKey=null;rerender('[data-deck=edit]');return;}
  if(a==='remove-key'&&draftKey?.id){g.keys=g.keys.filter(x=>x.id!==draftKey.id);draftKey=null;save();rerender('[data-deck=edit]');return;}
  if(a==='move'&&k){const i=g.keys.indexOf(k), j=i+Number(b.dataset.step);if(j>=0&&j<g.keys.length){[g.keys[i],g.keys[j]]=[g.keys[j],g.keys[i]];save();rerender('[data-deck=edit-key][data-id="'+k.id+'"]');}}
 });
 document.addEventListener('change',e=>{
  const t=e.target;
  if(t.matches('[data-deck=pin]')&&ready&&!conflict){data.pinned=t.checked;save();window.dispatchEvent(new Event('nolvya-deck-pin'));document.querySelector('[data-deck=pin]')?.focus({preventScroll:true});}
  if(t.matches('[data-deck=profile]')){profileId=t.value;pageId=profile().pages[0].id;draftKey=null;rerender('[data-deck=profile]');}
  if(t.matches('#deckKeyForm [name=kind]'))formKind();
 });
 document.addEventListener('submit',e=>{
  const f=e.target;if(!['deckAdd','deckKeyForm'].includes(f.id)||!ready||!editing)return;e.preventDefault();
  if(conflict){status('Conflito de versões. Copie os dados que precisa antes de recarregar.');return;}
  const fields=new FormData(f);
  if(f.id==='deckAdd'){const name=String(fields.get('name')).trim();if(!name)return;const next={id:id(),name,keys:[]};const op=e.submitter?.value;if(op==='rename-profile')profile().name=name;else if(op==='rename-page')page().name=name;else if(op==='profile'){if(data.profiles.length>=10)return status('Limite de 10 perfis.');const first={id:id(),name:'Principal',keys:[]};data.profiles.push({id:next.id,name,pages:[first]});profileId=next.id;pageId=first.id;}else{if(profile().pages.length>=12)return status('Limite de 12 páginas por perfil.');profile().pages.push(next);pageId=next.id;}draftKey=null;}
  else{const g=page(), kind=String(fields.get('kind')), label=String(fields.get('label')).trim(), target=String(fields.get(kind==='page'?'route':'target')).trim();if(!label||!target||(kind==='web'&&!isWeb(target))||(kind==='app'&&!/^[a-zA-Z0-9_-]{1,64}$/.test(target))||(kind==='key'&&!/^[a-zA-Z0-9+ _.-]{1,64}$/.test(target)))return status('Revise o destino. Use uma URL HTTP/HTTPS ou um identificador de programa sem caminhos.');const current=g.keys.find(x=>x.id===draftKey?.id);if(!current&&g.keys.length>=24)return status('Limite de 24 botões por página.');const next={id:current?.id||id(),label,kind,target,color:fields.get('color')};if(current)Object.assign(current,next);else g.keys.push(next);draftKey=null;}
  notice='';save();rerender('[data-deck=edit]');
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&wide&&root()){wide=false;rerender('[data-deck=wide]');}});
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 window.addEventListener('nolvya-install-change',()=>{const line=root()?.querySelector('.deck-info-line');if(line)line.outerHTML=installRow();});
 window.NolvyaDeck={load,card,pinned:()=>data.pinned,view:()=>'<div id="nolvyaDeck"></div>',afterRender(){if(root())mount(root());if(document.getElementById('deckToolCard'))syncCard();if(root()||document.getElementById('deckToolCard'))load();}};
})();

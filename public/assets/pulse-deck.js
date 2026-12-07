(() => {
 'use strict';
 const labels={web:'Abrir site no PC',app:'Programas rápidos (Discord, Bloco de Notas, Calculadora)',winapp:'Abrir app instalado no Windows',key:'Atalho de teclado',native:'Atalho do Windows',page:'Abrir página do Deck'};
 const themes={graphite:'Grafite',paper:'Porcelana',ocean:'Oceano',studio:'Estúdio',carbon:'Carbono AMOLED'};
 const colors={lime:'Lima',cyan:'Azul',violet:'Violeta',amber:'Âmbar',slate:'Cinza'};
 const paths={web:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a15 15 0 0 1 0 16m0-16a15 15 0 0 0 0 16"/>',app:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',key:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h2m2 0h2m2 0h2m-9 4h8"/>',page:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8m-3-3 3 3-3 3"/>',deck:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const svg=x=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+(paths[x==='winapp'?'app':x]||paths.deck)+'</svg>';
 const id=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const initial=()=>({pinned:false,profiles:[{id:'work',name:'Modo Trabalho',pages:[{id:'main',name:'Principal',keys:[{id:'sample-page',label:'Abrir foco',kind:'page',target:'focus',color:'lime'},{id:'sample-web',label:'Pesquisar',kind:'web',target:'https://www.google.com/',color:'cyan'},{id:'sample-app',label:'Abrir editor',kind:'app',target:'editor',color:'violet'},{id:'sample-key',label:'Copiar',kind:'key',target:'Ctrl+C',color:'amber'}]},{id:'focus',name:'Foco',keys:[{id:'sample-back',label:'Voltar ao início',kind:'page',target:'main',color:'lime'}]}]}]});
 let data=initial(), revision=0, ready=false, loading=false, dirty=false, conflict=false, error='', notice='', editing=false, draftKey=null, wide=false, profileId='work', pageId='main', saves=Promise.resolve(), editVersion=0, layoutTimer=null;
 const profile=()=>data.profiles.find(x=>x.id===profileId)||data.profiles[0];
 const page=()=>profile().pages.find(x=>x.id===pageId)||profile().pages[0];
 const root=()=>document.getElementById('nolvyaDeck');
 const mark=()=>{if(root())mount(root());syncCard();};
 const status=(s)=>{notice=s;const el=root()?.querySelector('.deck-notice');if(el)el.textContent=s;const out=root()?.querySelector('.deck-stage-notice');if(wide&&out){out.textContent=s;setTimeout(()=>{if(out.textContent===s)out.textContent='';},3000);}};
 const appTargets={discord:'Discord',editor:'Bloco de Notas',calculator:'Calculadora'};
 const keyTargets={'Ctrl+C':'Copiar (Ctrl+C)',MediaPlayPause:'Reproduzir / pausar',VolumeUp:'Aumentar volume',VolumeDown:'Diminuir volume',VolumeMute:'Silenciar'};
 let qrRequest=null;
 const qrParams=new URLSearchParams(location.hash.slice(1));
 const qr=qrParams.get('deckCompanion'), qrName=qrParams.get('pc')||'', qrExpiry=Number(qrParams.get('expires'));
 if(qr&&/^[0-9a-f]{64}$/.test(qr)&&/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,62}$/.test(qrName)&&Number.isSafeInteger(qrExpiry)){
  qrRequest={fingerprint:qr,name:qrName,expiry:qrExpiry};
  history.replaceState(history.state,'',location.pathname+location.search);
 }
 const boundId=/^[0-9a-f]{32}:[0-9a-f]{32}$/;
 const boundKind=kind=>kind==='native'||kind==='winapp';
 let catalog=[],catalogOpen=false,catalogLoading=false,catalogError='',catalogMode='native',catalogQuery='';
 let releases=null,releaseChecked=false,trial=null,trialLoading=false;
 const downloadAsset=(value,key)=>typeof value==='string'&&/^\/downloads\/nolvya-deck\/Nolvya-Deck-Companion-[0-9]{1,8}\.[0-9]{1,8}\.[0-9]{1,8}-(x64|arm64)\.exe$/.test(value)&&value.endsWith('-'+key+'.exe');
 function windowsDownload(){
  const links=[['x64','Baixar para Windows x64'],['arm64','Baixar para Windows ARM64']].filter(([key])=>downloadAsset(releases?.[key],key));
  const trialCopy=trial?.active
   ? '<p class="deck-download-note">Teste gratuito ativo por '+Math.ceil((trial.remaining||0)/86400)+' dias.</p><a class="deck-btn" href="/deck-beta.php">Baixar Companion beta</a>'
   : trial?.claimed ? '<p class="deck-download-note">Seu teste gratuito já foi utilizado ou expirou.</p>'
   : '<p class="deck-download-note">Ative 7 dias grátis para testar o Companion sem código de convite.</p>'+act('trial-claim','Resgatar 7 dias grátis',trialLoading?'disabled':'');
  return '<h3>Companion para Windows</h3><p>Abre os programas no PC e pode ficar na bandeja.</p>'+
   (links.length?'<div class="deck-form-actions">'+links.map(([key,label])=>'<a class="deck-btn" download href="'+esc(releases[key])+'">'+esc(label)+'</a>').join('')+'</div>':trialCopy);
 }
 async function loadWindowsDownload(){
  if(releaseChecked)return;
  releaseChecked=true;
  try{const trialResponse=await request({op:'trial_status'});trial=trialResponse.trial||null;}catch{}
  try{
   const url='/downloads/nolvya-deck/releases.json';
   const response=await fetch(url,{cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(3500)});
   if(response.ok&&response.headers.get('content-type')?.includes('json')){
    const parsed=await response.json();
    releases=Object.fromEntries(Object.entries(parsed).filter(([key,value])=>['x64','arm64'].includes(key)&&downloadAsset(value,key)));
   }
  }catch{}
  const el=root()?.querySelector('[data-windows-download]');
  if(el)el.innerHTML=windowsDownload();
 }
 async function claimTrial(){
  if(trialLoading||trial?.claimed)return;
  trialLoading=true;const el=root()?.querySelector('[data-windows-download]');if(el)el.innerHTML=windowsDownload();
  try{const response=await request({op:'trial_claim'});trial=response.trial||null;}
  catch(e){status(e.message||'Não foi possível ativar o teste gratuito.');}
  finally{trialLoading=false;const current=root()?.querySelector('[data-windows-download]');if(current)current.innerHTML=windowsDownload();}
 }
 function iconURL(value){
  if(!value)return true;
  if(!isWeb(value)||value.length>500||/[\\\x00-\x20\x7f]/.test(value))return false;
  const host=new URL(value).hostname;
  return /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/i.test(host)&&!/\.(local|localhost|internal|test|invalid|onion|lan)$/i.test(host);
 }
 function keyIcon(k){
  return k.icon&&iconURL(k.icon)?'<img class="deck-link-icon" src="'+esc(k.icon)+'" alt="" width="24" height="24" referrerpolicy="no-referrer" hidden>'+svg(k.kind):svg(k.kind);
 }
 document.addEventListener('load',e=>{if(e.target?.matches?.('img.deck-link-icon'))e.target.hidden=false;},true);
 document.addEventListener('error',e=>{if(e.target?.matches?.('img.deck-link-icon'))e.target.hidden=true;},true);
 const normalizeSearch=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
 const catalogEntries=kind=>catalog.flatMap(pc=>(kind==='winapp'?pc.apps||[]:pc.entries||[]).map(entry=>({...entry,pc:pc.name,online:pc.online,ref:pc.id+':'+entry.id})));
 const filterCatalog=(kind,query)=>{const q=normalizeSearch(query);return catalogEntries(kind).filter(e=>!q||normalizeSearch(e.name+' '+e.pc).includes(q));};
 function catalogContent(){
  if(catalogLoading)return '<p role="status">Buscando programas e atalhos dos seus PCs…</p>';
  if(catalogError)return '<p role="status">'+esc(catalogError)+'</p>';
  if(!catalogEntries(catalogMode).length)return '<p>'+(catalogMode==='winapp'?'Ative o compartilhamento de programas no Companion no Windows para mostrar a lista aqui.':'Salve um atalho no Companion e sincronize para ele aparecer aqui.')+'</p>';
  const items=filterCatalog(catalogMode,catalogQuery);
  if(!items.length)return '<p role="status">Nenhum resultado para esta busca.</p>';
  const listing=items.slice(0,40).map(e=>'<div class="deck-catalog-item"><span class="deck-catalog-icon">'+keyIcon({kind:catalogMode,icon:e.icon})+'</span><span><strong>'+esc(e.name)+'</strong><small>'+esc(e.pc)+(e.online?' · Online':' · Offline')+'</small></span>'+act('pc-insert','Adicionar ao Deck','data-ref="'+esc(e.ref)+'" data-kind="'+catalogMode+'" aria-label="Adicionar '+esc(e.name)+' ao Deck"')+'</div>').join('');
  return '<div class="deck-catalog-list">'+listing+'</div>'+(items.length>40?'<p>Exibindo 40 de '+items.length+'. Refine a busca pelo nome do app ou do PC.</p>':'');
 }
 function catalogSection(){
  return '<h3>Programas e atalhos do PC</h3><p>Escolha direto do inventário do Windows ou use seus atalhos salvos.</p><div class="deck-form-actions">'+
   act('pc-apps','Ver aplicativos instalados',catalogOpen&&catalogMode==='winapp'?'aria-pressed="true"':'aria-pressed="false"')+
   act('pc-catalog','Ver atalhos do PC',catalogOpen&&catalogMode==='native'?'aria-pressed="true"':'aria-pressed="false"')+'</div>'+
   '<div class="deck-catalog-results" '+(catalogOpen?'':'hidden')+'><label class="deck-catalog-search">Pesquisar pelo app ou PC<input type="search" data-catalog-search placeholder="Ex.: Calculadora" maxlength="80" value="'+esc(catalogQuery)+'"></label><div data-catalog-results aria-live="polite">'+catalogContent()+'</div></div>';
 }
 function renderCatalog(){
  const el=root()?.querySelector('[data-native-catalog]');
  if(el){const focused=el.contains(document.activeElement)?document.activeElement.dataset.deck:'';el.innerHTML=catalogSection();if(focused)el.querySelector('[data-deck="'+focused+'"]')?.focus({preventScroll:true});}
 }
 function showCatalog(kind){
  if(catalogMode!==kind)catalogQuery='';
  catalogMode=kind;
  void refreshCatalog();
 }
 async function refreshCatalog(){
  catalogOpen=true;
  if(catalogLoading){renderCatalog();return;}
  catalogLoading=true;catalogError='';renderCatalog();
  try{const r=await companion('catalog');catalog=r.catalog||[];}
  catch(e){catalogError=e.message;}
  finally{
   catalogLoading=false;
   const section=root()?.querySelector('[data-catalog-results]');
   if(section)section.innerHTML=catalogContent();
   const form=root()?.querySelector('#deckKeyForm');
   if(form&&boundKind(form.elements.kind.value))populateTargets(form);
  }
 }
 let pcs=[], activePc='', pairing='', pairingUntil=0, pairTimer=null, pcError='', pcPending=false, pcStamp=0, pcWork=false, dispatchBusy=false;
 try{activePc=sessionStorage.getItem('nolvya-deck-selected-pc')||'';}catch{}
 function selectPC(value){
  activePc=value;
  try{sessionStorage.setItem('nolvya-deck-selected-pc',value);}catch{}
 }
 async function companion(op,rest={}){
  const r=await fetch('/api/deck-companion.php',{method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(6000),
   headers:{'Content-Type':'application/json','X-CSRF-Token':window.__PULSE__?.csrf||''},body:JSON.stringify({op,...rest})});
  const out=await r.json().catch(()=>({}));if(!r.ok)throw new Error(out.message||'Servidor do Companion indisponível.');return out;
 }
 function pcSection(){
  const options=pcs.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===activePc?'selected':'')+'>'+esc(p.name)+(p.online?' · online':' · offline')+'</option>').join('');
  return '<h3>Conexão com o PC</h3><p>Escaneie o QR exibido pelo Companion no Windows ou gere um código para colar no PC. O vínculo fica salvo.</p>'+
   (qrRequest?'<div class="deck-pair-code"><strong>Vincular '+esc(qrRequest.name)+'?</strong><p>Confira no próprio PC se a referência é <code>'+esc(qrRequest.fingerprint.slice(0,8).toUpperCase())+'</code>. Não aprove um QR recebido por mensagem.</p>'+act('pc-approve','Confirmar vínculo',pcWork?'disabled':'')+act('pc-cancel','Cancelar')+'</div>':'')+
   (pcs.length?'<label class="deck-pc-choice">Computador<select data-deck="pc-select"><option value="">Selecione um PC</option>'+options+'</select></label>':'')+
   '<div class="deck-form-actions">'+act('pc-pair','Gerar código',pcWork?'disabled':'')+
    (activePc&&pcs.some(p=>p.id===activePc)?act('pc-revoke','Desvincular PC',pcWork?'disabled':''):'')+'</div>'+
   (pairing&&Date.now()<pairingUntil?'<div class="deck-pair-code"><strong><code>'+esc(pairing)+'</code></strong><p>Válido por 5 minutos, para um único PC. Não compartilhe.</p></div>':'')+
   '<p role="status" class="deck-pc-message">'+esc(pcError||(!pcs.length?'Nenhum PC vinculado nesta conta.':''))+'</p>';
 }
 function renderPC(){
  const el=root()?.querySelector('[data-companion]');
  if(el){const focus=el.contains(document.activeElement)?document.activeElement.dataset.deck:'';el.innerHTML=pcSection();if(focus)el.querySelector('[data-deck="'+focus+'"]')?.focus({preventScroll:true});}
 }
 async function refreshPCs(force=false){
  if(pcPending||(!force&&Date.now()-pcStamp<5000))return;
  pcPending=true;
  try{
   const r=await companion('devices');
   const next=r.devices||[];
   if(pairing&&next.some(n=>!pcs.some(p=>p.id===n.id))){pairing='';clearTimeout(pairTimer);}
   if(!activePc&&next.length===1)selectPC(next[0].id);
   const changed=JSON.stringify(next)!==JSON.stringify(pcs)||!!pcError;
   pcs=next;pcError='';if(changed)renderPC();
  }catch(e){if(!pcError){pcError=e.message;renderPC();}}
  finally{pcPending=false;pcStamp=Date.now();}
 }
 async function pcControl(op){
  if(pcWork)return;
  if(op==='cancel'){qrRequest=null;renderPC();return;}
  const device=activePc;
  if(op==='revoke'&&(!device||!confirm('Desvincular este PC? Para conectar de novo, será preciso parear.')))return;
  pcWork=true;renderPC();
  try{
   if(op==='approve'){
    if(!qrRequest)return;
    const r=await companion(op,qrRequest);selectPC(r.id);qrRequest=null;
   }else if(op==='code'){
    const r=await companion(op);pairing=r.code;pairingUntil=Date.now()+300000;
    clearTimeout(pairTimer);pairTimer=setTimeout(()=>{pairing='';renderPC();},300000);
   }else{
    await companion(op,{device});selectPC('');pcs=pcs.filter(p=>p.id!==device);
   }
   pcError='';
  }catch(e){pcError=e.message;}
  finally{pcWork=false;renderPC();void refreshPCs(true);}
 }
 async function sendToPC(k){
  if(dispatchBusy)return status('Aguarde a confirmação do botão anterior.');
  const device=boundKind(k.kind)&&boundId.test(k.target)?k.target.split(':')[0]:activePc;
  if(!device)return status('Vincule e selecione um PC em Conexão com o PC. Nenhum comando foi enviado.');
  dispatchBusy=true;status('Enviando ao PC…');
  try{
   const r=await companion('run',{device,kind:k.kind,target:k.target});
   const deadline=Date.now()+15500;
   while(Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,850));
    const {status:result}=await companion('result',{id:r.id,device});
    if(result==='queued'||result==='claimed')continue;
    return status({done:'Windows aceitou a ação: '+k.label+'.',declined:'A ação não está habilitada neste PC.',failed:'O Windows não conseguiu executar a ação.',unknown:'Sem confirmação do PC. Confira antes de tocar de novo.'}[result]||'Resultado não confirmado.');
   }
   status('Sem confirmação do PC. Confira antes de tocar de novo.');
  }catch(e){status(e.message||'Não foi possível confirmar a ação.');}
  finally{dispatchBusy=false;void refreshPCs(true);}
 }
 setInterval(()=>{if(root()&&ready&&!document.hidden)void refreshPCs();},6000);

 async function request(body) {
  const r=await fetch('/api/pulse-deck.php',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json','X-CSRF-Token':window.__PULSE__?.csrf||''}:{},body:body?JSON.stringify(body):undefined});
  const out=await r.json();if(!r.ok)throw Object.assign(new Error(out.message||'Falha no servidor.'),{status:r.status});return out;
 }
 async function load(){
  if(ready||loading)return;loading=true;error='';
  try{const r=await request();revision=r.revision;data=r.layout||initial();ready=true;}
  catch(e){error=e.message||'Não foi possível carregar o Deck.';}
  finally{loading=false;mark();if(root()&&ready)void refreshPCs();window.dispatchEvent(new Event('nolvya-deck-pin')); }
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
  return '<form class="deck-form" id="deckKeyForm"><h3>'+(k.id?'Editar botão':'Novo botão')+'</h3><div class="deck-preview"></div><label>Nome<input name="label" required maxlength="40" value="'+esc(k.label)+'"></label><label>Ação<select name="kind">'+options(labels,k.kind)+'</select></label><label>Cor<select name="color">'+options(colors,k.color)+'</select></label><fieldset class="deck-icon-settings"><legend>Ícone do botão</legend><p class="deck-icon-help">Use o endereço direto de uma imagem pública. A prévia fica acima.</p><label>Endereço da imagem (HTTPS)<input type="url" name="icon" maxlength="500" placeholder="https://exemplo.com/icone.png" value="'+esc(k.icon||'')+'"></label><button type="button" class="deck-btn" data-deck="icon-reset">Restaurar ícone padrão</button><small data-deck-icon-status role="status"></small></fieldset><label data-deck-target="text">Destino / atalho<input name="target" maxlength="500" value="'+esc(k.kind==='web'?k.target:'')+'"></label><label data-deck-target="fixed">Ação disponível<select name="fixed"></select></label><label data-deck-target="search" hidden>Pesquisar app instalado<input type="search" name="appSearch" placeholder="Nome do app ou PC" maxlength="80"></label><label data-deck-target="page">Página de destino<select name="route"><option value="">Selecione</option>'+options(pages,k.target)+'</select></label><div class="deck-form-actions"><button class="deck-btn deck-primary" type="submit">Salvar botão</button>'+act('cancel-key','Cancelar')+(k.id?act('remove-key','Excluir botão'):'')+'</div></form>';
 }
 function explainIcon(f,text){const el=f.querySelector('[data-deck-icon-status]');if(el)el.textContent=text;}
 function preview(f){
  const pad=f.querySelector('.deck-preview'),icon=f.elements.icon.value.trim(),kind=f.elements.kind.value;
  pad.className='deck-preview deck-key deck-color-'+f.elements.color.value;
  const old=pad.querySelector('[data-preview-icon]');
  if(!old||old.dataset.previewIcon!==icon||old.dataset.previewKind!==kind){
   pad.innerHTML='<span data-preview-icon="'+esc(icon)+'" data-preview-kind="'+esc(kind)+'">'+keyIcon({kind,icon})+'</span><strong></strong><small></small>';
   explainIcon(f,!icon?'Usando o ícone padrão.':!iconURL(icon)?'Link inválido. Use HTTPS e sem dados de login.':'Carregando prévia…');
  }
  pad.querySelector('strong').textContent=f.elements.label.value||'Novo botão';
  pad.querySelector('small').textContent=labels[kind]||'';
 }
 document.addEventListener('load',e=>{if(e.target?.matches?.('.deck-preview img.deck-link-icon'))explainIcon(e.target.closest('form'),'Imagem carregada.');},true);
 document.addEventListener('error',e=>{if(e.target?.matches?.('.deck-preview img.deck-link-icon'))explainIcon(e.target.closest('form'),'Não foi possível abrir a imagem; usando o ícone padrão.');},true);
 document.addEventListener('input',e=>{
  if(e.target.matches('[data-catalog-search]')){
   catalogQuery=e.target.value;
   const target=root()?.querySelector('[data-catalog-results]');
   if(target)target.innerHTML=catalogContent();
   return;
  }
  const f=e.target.form;if(f?.id!=='deckKeyForm')return;
  if(e.target.name==='appSearch'){populateTargets(f);return;}
  preview(f);
 });
 function populateTargets(f){
  const k=f.elements.kind.value,select=f.elements.fixed;
  const old=select.dataset.kind===k?(select.value||select.dataset.saved||''):(draftKey?.kind===k?draftKey.target:'');
  select.dataset.kind=k;select.dataset.saved=old;
  const entries=boundKind(k)?catalogEntries(k):[];
  const match=k==='winapp'?filterCatalog(k,f.elements.appSearch.value):entries;
  const shown=match.slice(0,200);
  if(old&&!shown.some(e=>e.ref===old)){const selected=entries.find(e=>e.ref===old);if(selected)shown.unshift(selected);}
  const set=k==='app'?appTargets:boundKind(k)?Object.fromEntries(shown.map(x=>[x.ref,x.name+' · '+x.pc])):keyTargets;
  const prompt=k==='winapp'&&match.length>200?'Refine a busca para ver outros apps':'Selecione';
  select.innerHTML='<option value="">'+prompt+'</option>'+Object.entries(set).map(([value,label])=>'<option value="'+esc(value)+'" '+(value===old?'selected':'')+'>'+esc(label)+'</option>').join('')+(old&&!Object.hasOwn(set,old)?'<option value="'+esc(old)+'" selected>Destino salvo neste botão</option>':'');
 }
 function formKind(){
  const f=document.getElementById('deckKeyForm');if(!f)return;
  preview(f);
  const k=f.elements.kind.value,isPage=k==='page',fixed=k==='app'||k==='key'||boundKind(k),select=f.elements.fixed;
  f.querySelector('[data-deck-target=page]').hidden=!isPage;f.elements.route.required=isPage;
  populateTargets(f);
  f.querySelector('[data-deck-target=fixed]').hidden=!fixed;select.required=fixed;
  f.querySelector('[data-deck-target=search]').hidden=k!=='winapp';
  f.querySelector('[data-deck-target=text]').hidden=isPage||fixed;f.elements.target.required=!isPage&&!fixed;
  f.elements.target.placeholder='https://exemplo.com';
 }
 const stripIcons={
  previous:'<path d="m14 5-7 7 7 7"/>',
  next:'<path d="m10 5 7 7-7 7"/>',
  edit:'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  wide:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>'
 };
 function touchStrip(p,g){
  const index=p.pages.indexOf(g);
  const shortcut=(action,label,attrs='')=>`<button type="button" data-deck="${action}" aria-label="${label}" title="${label}" ${attrs}><svg viewBox="0 0 24 24" aria-hidden="true">${stripIcons[action]}</svg></button>`;
  return `<div class="deck-strip" role="group" aria-label="Barra touch" ${data.touchBar?'':'hidden'}>
   ${shortcut('previous','Página anterior',index===0?'disabled':'')}
   ${shortcut('edit',editing?'Concluir edição do painel':'Ativar editor do painel','aria-pressed="'+editing+'"')}
   ${shortcut('wide',wide?'Restaurar tamanho do painel':'Expandir painel','aria-pressed="'+wide+'"')}
   ${shortcut('next','Próxima página',index===p.pages.length-1?'disabled':'')}</div>`;
 }
 const landscape=matchMedia('(orientation: landscape) and (pointer: coarse)');
 let dismissed=false, nativeActive=false, requesting=false;
 function nativeScreen(){
  if(requesting||document.fullscreenElement||!document.fullscreenEnabled)return;
  requesting=true;
  document.documentElement.requestFullscreen({navigationUI:'hide'}).then(()=>{
   nativeActive=true;
   if(!wide)leaveNative();
  }).catch(()=>{}).finally(()=>{requesting=false;});
 }
 function leaveNative(){
  void keepAwake();
  if(nativeActive&&document.fullscreenElement){nativeActive=false;document.exitFullscreen().catch(()=>{});}
 }
 let wakeLock=null, wakePending=false;
 async function keepAwake(){
  if(!wide||!root()||document.hidden){if(wakeLock){const lock=wakeLock;wakeLock=null;await lock.release().catch(()=>{});}return;}
  if(wakeLock||wakePending)return;
  if(!navigator.wakeLock){status('Este navegador não oferece bloqueio de suspensão da tela.');return;}
  wakePending=true;
  try{
   const lock=await navigator.wakeLock.request('screen');
   wakeLock=lock;
   lock.addEventListener('release',()=>{if(wakeLock===lock)wakeLock=null;});
   if(!wide||!root()||document.hidden){wakeLock=null;await lock.release();}
  }catch{status('O dispositivo não permitiu manter a tela acesa.');}
  finally{wakePending=false;}
 }
 document.addEventListener('visibilitychange',()=>void keepAwake());
 const controls={light:100,icons:35,gap:8};
 function carbonControls(){
  return '<div class="deck-sliders">'+[['light','Luz das teclas',30,100],['icons','Ícones',24,48],['gap','Espaçamento',4,20]].map(([key,label,min,max])=>'<label>'+label+'<input type="range" data-carbon="'+key+'" min="'+min+'" max="'+max+'" value="'+controls[key]+'"></label>').join('')+'</div>';
 }
 function applyControls(){const el=root();if(!el)return;el.style.setProperty('--deck-light',controls.light/100);el.style.setProperty('--deck-icon',controls.icons+'px');el.style.setProperty('--deck-gap',controls.gap+'px');}
 document.addEventListener('input',e=>{const key=e.target.dataset.carbon;if(Object.hasOwn(controls,key)){controls[key]=Number(e.target.value);applyControls();}});
 function present(el){
  void keepAwake();applyControls();
  const dialog=el.querySelector('.deck-stage'), surface=el.querySelector('.deck-surface');
  if(!dialog||!surface)return;
  if(wide){
   dialog.append(surface);
   if(!dialog.open)dialog.showModal();
   const first=surface.querySelector('.deck-key');
   first?.focus({preventScroll:true});
  }else if(dialog.open){
   dialog.before(surface);dialog.close();
  }
  el.classList.toggle('deck-wide',wide);
  const key=surface.querySelector('[data-deck=wide]');
  if(key){const label=wide?'Restaurar tamanho do painel':'Expandir painel';key.title=label;key.setAttribute('aria-label',label);key.setAttribute('aria-pressed',String(wide));}
 }
 function setWide(on){
  wide=on;dismissed=!on&&landscape.matches;
  if(!on)leaveNative();
  if(root())present(root());
  if(on)nativeScreen();
 }
 landscape.addEventListener('change',()=>{dismissed=false;if(root()&&ready)setWide(landscape.matches);});
 document.addEventListener('fullscreenchange',()=>{
  if(nativeActive&&!document.fullscreenElement){nativeActive=false;setWide(false);}
 });
 document.addEventListener('cancel',e=>{if(e.target.matches('.deck-stage')){e.preventDefault();setWide(false);}},true);
 function mount(el){
  el.classList.toggle('deck-wide',wide);
  if(!ready){el.innerHTML='<section class="deck-wait"><h2>Stream Deck</h2><p>'+esc(error||'Carregando o painel da sua conta…')+'</p>'+(error?act('retry','Tentar novamente'):'')+'</section>';return;}
  if(landscape.matches&&!dismissed&&!wide){wide=true;nativeScreen();}
  const p=profile(), g=page();
  el.dataset.theme=data.theme||'graphite';
  el.classList.toggle('deck-editing',editing);
  const manager='<form class="deck-create" id="deckAdd"><label>Nome<input name="name" required maxlength="40"></label><div class="deck-form-actions"><button class="deck-btn" name="create" value="profile">Novo perfil</button><button class="deck-btn" name="create" value="page">Nova página</button><button class="deck-btn" name="create" value="rename-profile">Renomear perfil</button><button class="deck-btn" name="create" value="rename-page">Renomear página</button></div><div class="deck-form-actions">'+(data.profiles.length>1?act('remove-profile','Excluir perfil'):'')+(p.pages.length>1?act('remove-page','Excluir página'):'')+'</div></form>';
  const themeOptions=Object.entries(themes).map(([key,name])=>
   act('theme',name,'data-theme="'+key+'" aria-pressed="'+(el.dataset.theme===key)+'"')).join('');
  const tiles=g.keys.map((k,i)=>{
   const move=(step,name,disabled)=>act('move',step<0?'←':'→','data-step="'+step+'" data-id="'+esc(k.id)+'" aria-label="Mover '+esc(k.label)+' para '+name+'" '+(disabled?'disabled':''));
   return `<div class="deck-cell"><button type="button" class="deck-key deck-color-${k.color}" data-deck="${editing?'edit-key':'run'}" data-id="${esc(k.id)}" ${editing?'aria-pressed="'+(draftKey?.id===k.id)+'"':''}>
    <span class="deck-key-top">${keyIcon(k)}<b aria-hidden="true">${String(i+1).padStart(2,'0')}</b></span>
    <strong>${esc(k.label)}</strong><small>${esc(labels[k.kind])}</small></button>
    ${editing?'<div class="deck-reorder">'+move(-1,'trás',i===0)+move(1,'frente',i===g.keys.length-1)+'</div>':''}</div>`;
  }).join('');
  el.innerHTML=`<header class="deck-hero"><div><span class="deck-eyebrow">Ferramentas / Nolvya One</span><h1>Stream Deck</h1></div>
   <div class="deck-controls">${act('wide',wide?'Sair da tela cheia':'Tela cheia')}${act('edit',editing?'Concluir edição':'Editar painel','aria-pressed="'+editing+'"')}</div></header>
   <div class="deck-layout"><section class="deck-console">
    <div class="deck-toolbar"><div><span class="deck-eyebrow">${editing?'Modo editor':'Painel de controle'}</span><h2>${esc(g.name)}</h2></div>
    <label><span class="deck-sr">Perfil</span><select data-deck="profile">${data.profiles.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')}</select></label></div>
    <div class="deck-pages" aria-label="Páginas do painel">${p.pages.map(x=>act('page',x.name,'data-id="'+esc(x.id)+'" aria-pressed="'+(x.id===g.id)+'"')).join('')}</div>
    <dialog class="deck-stage" aria-label="Stream Deck em tela cheia"></dialog><div class="deck-surface"><div class="deck-keys" aria-label="Botões de ${esc(g.name)}">${tiles}${editing&&g.keys.length<24?act('new-key','+ Novo botão'):''}</div>
    ${!g.keys.length&&!editing?'<p class="deck-empty">Esta página está vazia. Use Editar painel para adicionar botões.</p>':''}${touchStrip(p,g)}${carbonControls()}${!data.touchBar?act('wide','Sair da tela cheia','data-stage-exit'):''}<output class="deck-stage-notice"></output></div>
    <div class="deck-result"><span class="deck-sync" role="status"></span>${act('retry','Tentar salvar de novo','hidden')}<p class="deck-notice" role="status">${esc(notice)}</p></div></section>
    <aside class="deck-info">${editing&&draftKey?editForm():''}
    <section><h3>Aparência</h3><div class="deck-themes" role="group" aria-label="Tema do painel">${themeOptions}</div><label class="deck-strip-setting"><input type="checkbox" data-deck="touch-bar" ${data.touchBar?'checked':''} ${conflict?'disabled':''}> Mostrar barra touch</label></section>
    ${editing?'<details class="deck-manager"><summary>Perfis e páginas</summary>'+manager+'</details>':''}
    <section data-native-catalog>${catalogSection()}</section>
    <section data-companion>${pcSection()}</section><section data-windows-download>${windowsDownload()}</section><section>${installRow()}</section></aside></div>`;
  formKind();updateStatus();present(el);void loadWindowsDownload();
 }
 function rerender(focus){mark();if(focus)root()?.querySelector(focus)?.focus({preventScroll:true});}
 function isWeb(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port;}catch{return false;}}
 document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-deck]');if(!b)return;let a=b.dataset.deck;
  if(wide&&b.closest('.deck-stage')){
   if(a==='edit-key')a='run';
   if(a!=='wide'&&a!=='edit')nativeScreen();
  }
  if(a==='retry'){if(!ready)load();else{error='';flush();}return;}
  if(!ready)return;
  if(a==='pc-catalog'||a==='pc-apps'){showCatalog(a==='pc-apps'?'winapp':'native');return;}
  if(a==='icon-reset'){const f=root()?.querySelector('#deckKeyForm');if(f){f.elements.icon.value='';preview(f);f.elements.icon.focus();}return;}
  if(a==='pc-insert'){
   const kind=b.dataset.kind;
   if(!boundKind(kind))return;
   const entry=catalogEntries(kind).find(x=>x.ref===b.dataset.ref);
   if(!entry||conflict)return;
   if(page().keys.length>=24)return status('Limite de 24 botões por página.');
   editing=true;draftKey={label:entry.name.slice(0,40),kind,target:entry.ref,icon:entry.icon||'',color:'lime'};
   mark();root()?.querySelector('#deckKeyForm input[name=label]')?.focus();return;
  }
  if(['pc-pair','pc-revoke','pc-approve','pc-cancel'].includes(a)){void pcControl({'pc-pair':'code','pc-revoke':'revoke','pc-approve':'approve','pc-cancel':'cancel'}[a]);return;}
  if(a==='trial-claim'){void claimTrial();return;}
  const g=page(), k=g.keys.find(x=>x.id===b.dataset.id);
  if(a==='theme'){
   if(conflict||!Object.hasOwn(themes,b.dataset.theme))return;
   data.theme=b.dataset.theme;root().dataset.theme=data.theme;
   root().querySelectorAll('[data-deck=theme]').forEach(button=>button.setAttribute('aria-pressed',String(button===b)));
   save();return;
  }
  if(a==='wide'){setWide(!wide);return;}
  if(a==='previous'||a==='next'){
   const pages=profile().pages, next=pages[pages.indexOf(g)+(a==='next'?1:-1)];
   if(next){pageId=next.id;draftKey=null;notice='';rerender('[data-deck=page][aria-pressed=true]');}
   return;
  }
  if(a==='page'){pageId=b.dataset.id;draftKey=null;notice='';rerender('[data-deck=page][aria-pressed=true]');return;}
  if(a==='run'&&k){if(k.kind==='page'&&profile().pages.some(p=>p.id===k.target)){pageId=k.target;notice='Página aberta.';rerender('[data-deck=page][aria-pressed=true]');}else if(k.kind!=='page')void sendToPC(k);return;}
  if(conflict&&['edit-key','new-key','remove-key','move','remove-profile','remove-page'].includes(a)){status('O painel foi alterado em outra sessão. Copie as alterações desta aba antes de recarregar.');return;}
  if(a==='remove-profile'&&data.profiles.length>1&&confirm('Excluir este perfil e todos os seus botões?')){data.profiles=data.profiles.filter(x=>x.id!==profile().id);profileId=data.profiles[0].id;pageId=data.profiles[0].pages[0].id;draftKey=null;save();rerender('[data-deck=edit]');return;}
  if(a==='remove-page'&&profile().pages.length>1&&confirm('Excluir esta página e os atalhos que levam a ela?')){const p=profile();p.pages=p.pages.filter(x=>x.id!==g.id);for(const x of p.pages)x.keys=x.keys.filter(k=>k.kind!=='page'||k.target!==g.id);pageId=p.pages[0].id;draftKey=null;save();rerender('[data-deck=edit]');return;}
  if(a==='edit'){if(wide)setWide(false);editing=!editing;draftKey=null;rerender('[data-deck=edit]');return;}
  if(a==='edit-key'&&k||a==='new-key'){draftKey=k?{...k}:{label:'',kind:'web',target:'',color:'lime'};mark();document.querySelector('#deckKeyForm input')?.focus();return;}
  if(a==='cancel-key'){draftKey=null;rerender('[data-deck=edit]');return;}
  if(a==='remove-key'&&draftKey?.id){g.keys=g.keys.filter(x=>x.id!==draftKey.id);draftKey=null;save();rerender('[data-deck=edit]');return;}
  if(a==='move'&&k){const i=g.keys.indexOf(k), j=i+Number(b.dataset.step);if(j>=0&&j<g.keys.length){[g.keys[i],g.keys[j]]=[g.keys[j],g.keys[i]];save();rerender('[data-deck=edit-key][data-id="'+k.id+'"]');}}
 });
 document.addEventListener('change',e=>{
  const t=e.target;
  if(t.matches('[data-deck=pc-select]')){selectPC(t.value);renderPC();return;}
  if(t.matches('[data-deck=touch-bar]')){
   if(conflict){t.checked=!!data.touchBar;return;}
   data.touchBar=t.checked;root().querySelector('.deck-strip').hidden=!data.touchBar;save();
  }
  if(t.matches('[data-deck=pin]')&&ready&&!conflict){data.pinned=t.checked;save();window.dispatchEvent(new Event('nolvya-deck-pin'));document.querySelector('[data-deck=pin]')?.focus({preventScroll:true});}
  if(t.matches('[data-deck=profile]')){profileId=t.value;pageId=profile().pages[0].id;draftKey=null;rerender('[data-deck=profile]');}
  if(t.matches('#deckKeyForm [name=kind]')){formKind();if(boundKind(t.value)&&!catalogOpen){catalogMode=t.value;void refreshCatalog();}}
 });
 document.addEventListener('submit',e=>{
  const f=e.target;if(!['deckAdd','deckKeyForm'].includes(f.id)||!ready||!editing)return;e.preventDefault();
  if(conflict){status('Conflito de versões. Copie os dados que precisa antes de recarregar.');return;}
  const fields=new FormData(f);
  if(f.id==='deckAdd'){const name=String(fields.get('name')).trim();if(!name)return;const next={id:id(),name,keys:[]};const op=e.submitter?.value;if(op==='rename-profile')profile().name=name;else if(op==='rename-page')page().name=name;else if(op==='profile'){if(data.profiles.length>=10)return status('Limite de 10 perfis.');const first={id:id(),name:'Principal',keys:[]};data.profiles.push({id:next.id,name,pages:[first]});profileId=next.id;pageId=first.id;}else{if(profile().pages.length>=12)return status('Limite de 12 páginas por perfil.');profile().pages.push(next);pageId=next.id;}draftKey=null;}
  else{
   const g=page(),kind=String(fields.get('kind')),label=String(fields.get('label')).trim(),icon=String(fields.get('icon')||'').trim();
   const target=String(fields.get(kind==='page'?'route':kind==='app'||kind==='key'||boundKind(kind)?'fixed':'target')).trim();
   if(!label||!target||!Object.hasOwn(labels,kind)||(kind==='web'&&!isWeb(target))||(kind==='app'&&!Object.hasOwn(appTargets,target))||(kind==='key'&&!Object.hasOwn(keyTargets,target))||(boundKind(kind)&&!boundId.test(target)))return status('Revise a ação e escolha um destino disponível.');
   if(!iconURL(icon))return status('Use um link de imagem HTTPS público para o ícone.');
   const current=g.keys.find(x=>x.id===draftKey?.id);
   if(!current&&g.keys.length>=24)return status('Limite de 24 botões por página.');
   const next={id:current?.id||id(),label,kind,target,icon,color:fields.get('color')};
   if(current)Object.assign(current,next);else g.keys.push(next);
   draftKey=null;
  }
  notice='';save();rerender('[data-deck=edit]');
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&wide&&root()){setWide(false);}});
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 window.addEventListener('nolvya-install-change',()=>{const line=root()?.querySelector('.deck-info-line');if(line)line.outerHTML=installRow();});
 window.NolvyaDeck={load,card,hasPairingRequest:()=>!!qrRequest,pinned:()=>data.pinned,view:()=>'<div id="nolvyaDeck"></div>',afterRender(){if(root()){mount(root());if(ready)void refreshPCs();}else{wide=false;dismissed=false;leaveNative();}if(document.getElementById('deckToolCard'))syncCard();if(root()||document.getElementById('deckToolCard'))load();}};
})();
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const {chromium}=require('playwright');
const boot={name:'Conta de teste',csrf:'synthetic',registry:{active:'personal',spaces:[{id:'personal',type:'personal',access:'owner',revision:1,members:[],data:{version:2,tasks:[],projects:[],notes:[],goals:[],habits:[],transactions:[],accounts:[],budgets:[],reminders:[],occurrences:[],focus:[],files:[],trash:[],activity:[],favorites:[]}}]}};
const shell=fs.readFileSync('resources/pulse-shell.html','utf8').replace('<!--PULSE_BOOT-->','<script>window.__PULSE__='+JSON.stringify(boot)+'</script>');
let layout=null, revision=0, reject=false, writes=0, submitted=false;
const companionDevice='a'.repeat(32), companionCommand='b'.repeat(32), localShortcut='c'.repeat(32),winappId='d'.repeat(32);
const companionRequests=[];
let companionDevices=[], companionResult='done';
const server=http.createServer(async (req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(shell);}
 if(path==='/downloads/nolvya-deck/releases.json'){
  res.setHeader('Content-Type','application/json');
  return res.end(JSON.stringify({x64:'/downloads/nolvya-deck/Nolvya-Deck-Companion-0.4.0-x64.exe',arm64:'https://example.org/untrusted.exe'}));
 }
 if(path==='/api/pulse-deck.php'){
  res.setHeader('Content-Type','application/json');
  if(req.method==='POST'){
   let raw='';for await(const x of req)raw+=x;
   const b=JSON.parse(raw);submitted=req.headers['x-csrf-token']==='synthetic';
   if(reject||b.revision!==revision){res.statusCode=409;return res.end(JSON.stringify({message:'O painel foi alterado em outra sessão.'}));}
   layout=b.layout;revision++;writes++;
  }
  return res.end(JSON.stringify({revision,layout}));
 }
 if(path==='/api/deck-companion.php'){
  res.setHeader('Content-Type','application/json');
  let raw='';for await(const x of req)raw+=x;
  const b=JSON.parse(raw);companionRequests.push([req.headers['x-csrf-token'],b]);
  const ops={devices:()=>({devices:companionDevices}),code:()=>({code:'ABC123-DEF456-012345-6789AB'}),
   approve:()=>{companionDevices=[{id:companionDevice,name:b.name,online:true}];return {id:companionDevice};},
   run:()=>({id:companionCommand}),result:()=>({status:companionResult}),
   catalog:()=>({catalog:companionDevices.map(d=>({...d,entries:[{id:localShortcut,name:'OBS do PC',kind:'program',icon:'https://example.org/obs.png'}],apps:[{id:winappId,name:'Calculadora do Windows',kind:'program'},{id:'e'.repeat(32),name:'Bloco de Notas do Windows',kind:'program'}]}))}),
   revoke:()=>{companionDevices=[];return {ok:true};}};
  return res.end(JSON.stringify(ops[b.op]()));
 }
 if(path==='/api/pulse.php'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(boot.registry));}
 if(/^\/(assets\/[a-z\d.-]+|manifest\.webmanifest|service-worker\.js)$/i.test(path)&&fs.existsSync('public'+path)){
  res.setHeader('Content-Type',path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':path.endsWith('.svg')?'image/svg+xml':path.endsWith('.png')?'image/png':'application/manifest+json');
  return fs.createReadStream('public'+path).pipe(res);
 }
 res.statusCode=404;res.end();
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
 const context=await browser.newContext();
 // Exercise the CSS-only fallback independently from the native mobile flow below.
 await context.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
 const p=await context.newPage();
 p.setDefaultTimeout(7000);const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
 const base='http://127.0.0.1:'+server.address().port;
 const tools=()=>p.locator('#sidebar [data-value=tools]');
 const pin=()=>p.getByLabel('Fixar na barra lateral');
 const shortcut=()=>p.locator('#sidebar [data-value=deck]');
 await p.setViewportSize({width:1440,height:900});
 await p.goto(base);await tools().click();await pin().waitFor();
 assert.equal(await shortcut().count(),0);
 await pin().check();await shortcut().waitFor();await p.waitForFunction(()=>document.querySelector('.deck-card-status').textContent==='');
 await p.reload();await shortcut().waitFor();
 await tools().click();assert.equal(await pin().isChecked(),true);
 await p.getByRole('button',{name:'Abrir Stream Deck'}).click();
 await p.getByRole('button',{name:'Abrir foco'}).click();
 await p.getByRole('button',{name:'Voltar ao início'}).click();
 await p.getByRole('button',{name:'Gerar código'}).click();
 await p.getByText('ABC123-DEF456-012345-6789AB',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Pesquisar'}).click();
 assert.match(await p.locator('.deck-notice').textContent(),/Nenhum comando foi enviado/);
 const pairPage=await context.newPage();
 pairPage.setDefaultTimeout(7000);
 await pairPage.goto(base+'/#deckCompanion='+('f'.repeat(64))+'&pc=Meu-PC&expires='+Math.floor(Date.now()/1000+300));
 await pairPage.getByText('Vincular Meu-PC?',{exact:true}).waitFor();
 assert.equal(await pairPage.evaluate(()=>location.hash),'');
 await pairPage.getByRole('button',{name:'Confirmar vínculo'}).click();
 await pairPage.getByText('Meu-PC · online',{exact:true}).waitFor({state:'attached'});
 await pairPage.getByRole('button',{name:'Abrir editor'}).click();
 await pairPage.getByText('Windows aceitou a ação: Abrir editor.',{exact:true}).waitFor();
 assert.ok(companionRequests.some(([csrf,b])=>csrf==='synthetic'&&b.op==='run'&&b.device===companionDevice&&b.target==='editor'));
 companionResult='declined';
 await pairPage.getByRole('button',{name:/^Copiar/}).click();
 await pairPage.getByText('A ação não está habilitada neste PC.',{exact:true}).waitFor();
 companionResult='done';
 const oldLayout=layout, oldRevision=revision, oldWrites=writes;
 await pairPage.getByRole('button',{name:'Ver atalhos do PC'}).click();
 try { await pairPage.getByText('OBS do PC',{exact:true}).waitFor(); }
 catch (error) {
  console.error('Estado do catálogo', await pairPage.evaluate(() => {
   const item=[...document.querySelectorAll('strong')].find(n=>n.textContent==='OBS do PC');
   const chain=[];for(let n=item;n&&chain.length<12;n=n.parentElement)chain.push({tag:n.tagName,cls:n.className,hidden:n.hidden,display:getComputedStyle(n).display});
   return {chain,catalog:document.querySelector('[data-native-catalog]')?.innerText.slice(0,1200),active:document.activeElement?.outerHTML.slice(0,250)};
  }));
  throw error;
 }
 await pairPage.getByRole('button',{name:'Adicionar OBS do PC ao Deck'}).click();
 assert.equal(await pairPage.locator('#deckKeyForm [name=icon]').inputValue(),'https://example.org/obs.png');
 await pairPage.getByRole('button',{name:'Salvar botão'}).click();
 await pairPage.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 const native=layout.profiles[0].pages[0].keys.find(k=>k.kind==='native');
 assert.equal(native.target,companionDevice+':'+localShortcut);
 assert.equal(native.icon,'https://example.org/obs.png');
 await pairPage.getByRole('button',{name:'Concluir edição',exact:true}).click();
 await pairPage.getByRole('button',{name:/^OBS do PC/}).click();
 await pairPage.getByText('Windows aceitou a ação: OBS do PC.',{exact:true}).waitFor();
 assert.ok(companionRequests.some(([csrf,b])=>csrf==='synthetic'&&b.op==='run'&&b.device===companionDevice&&b.target===native.target));
 // Inventory is a separate searchable list and does not require a manually saved local shortcut.
 await pairPage.getByRole('button',{name:'Ver aplicativos instalados'}).click();
 const search=pairPage.getByRole('searchbox',{name:'Pesquisar pelo app ou PC'});
 await search.fill('calculadora');
 await pairPage.getByText('Calculadora do Windows',{exact:true}).waitFor();
 assert.equal(await pairPage.getByText('Bloco de Notas do Windows',{exact:true}).count(),0);
 await pairPage.getByRole('button',{name:'Adicionar Calculadora do Windows ao Deck'}).click();
 const editor=pairPage.locator('#deckKeyForm');
 assert.equal(await editor.locator('[name=kind]').inputValue(),'winapp');
 assert.equal(await editor.locator('[name=fixed]').inputValue(),companionDevice+':'+winappId);
 const image='https://example.org/calculadora.png';
 await pairPage.route(image,route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="green"/></svg>'}));
 await editor.getByLabel('Endereço da imagem (HTTPS)').fill(image);
 await editor.getByText('Imagem carregada.',{exact:true}).waitFor();
 await editor.getByRole('button',{name:'Restaurar ícone padrão'}).click();
 assert.equal(await editor.locator('.deck-preview img').count(),0);
 await editor.getByLabel('Endereço da imagem (HTTPS)').fill(image);
 await editor.getByRole('button',{name:'Salvar botão'}).click();
 await pairPage.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 const win=layout.profiles[0].pages[0].keys.find(k=>k.kind==='winapp');
 assert.equal(win.target,companionDevice+':'+winappId);
 assert.equal(win.icon,image);
 await pairPage.getByRole('button',{name:'Concluir edição',exact:true}).click();
 await pairPage.getByRole('button',{name:/^Calculadora do Windows/}).click();
 await pairPage.getByText('Windows aceitou a ação: Calculadora do Windows.',{exact:true}).waitFor();
 assert.ok(companionRequests.some(([csrf,b])=>csrf==='synthetic'&&b.op==='run'&&b.kind==='winapp'&&b.device===companionDevice&&b.target===win.target));
 const download=pairPage.getByRole('link',{name:'Baixar para Windows x64'});
 await download.waitFor();
 assert.equal(await download.getAttribute('href'),'/downloads/nolvya-deck/Nolvya-Deck-Companion-0.4.0-x64.exe');
 assert.equal(await pairPage.getByRole('link',{name:'Baixar para Windows ARM64'}).count(),0);
 layout=oldLayout;revision=oldRevision;writes=oldWrites;
 pairPage.once('dialog',d=>d.accept());
 await pairPage.getByRole('button',{name:'Desvincular PC'}).click();
 await pairPage.getByText('Nenhum PC vinculado nesta conta.',{exact:true}).waitFor();
 await pairPage.close();
 await p.getByRole('button',{name:'Editar painel'}).click();
 await p.getByRole('button',{name:'Novo botão'}).click();
 await p.locator('#deckKeyForm input[name=label]').fill('Meu site');
 await p.locator('#deckKeyForm input[name=target]').fill('https://example.org');
 assert.equal(await p.locator('.deck-preview strong').textContent(),'Meu site');
 await p.getByRole('button',{name:'Oceano',exact:true}).click();
 assert.equal(await p.locator('#deckKeyForm input[name=label]').inputValue(),'Meu site');
 await p.getByRole('button',{name:'Salvar botão'}).click();
 await p.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 assert.ok(submitted);assert.ok(writes>=2);assert.equal(layout.theme,'ocean');
 await p.getByRole('button',{name:'Mover Meu site para trás'}).click();await p.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 assert.equal(layout.profiles[0].pages[0].keys[3].label,'Meu site');
 for(const [width,height] of [[360,800],[390,844],[844,390],[768,1024],[1440,900],[1920,1080]]){
  await p.setViewportSize({width,height});await p.getByRole('button',{name:'Tela cheia',exact:true}).click();
  assert.equal(await p.evaluate(()=>{const el=document.querySelector('#nolvyaDeck');return el.scrollWidth<=el.clientWidth&&document.documentElement.scrollWidth<=innerWidth;}),true,'overflow em '+width);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('.deck-stage[open]'));
 }
 await p.setViewportSize({width:390,height:844});
 await p.getByRole('button',{name:'Mais opções'}).click();await shortcut().click();
 await p.getByRole('heading',{name:'Stream Deck',exact:true}).waitFor();
 assert.equal(await p.locator('#sidebar').evaluate(el=>el.classList.contains('open')),false);
 await p.setViewportSize({width:1440,height:900});
 await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.__calledInstall=true};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e);});
 await p.getByRole('button',{name:'Instalar app',exact:true}).click();assert.equal(await p.evaluate(()=>window.__calledInstall),true);
 reject=true;
 await p.getByRole('button',{name:'Novo botão'}).click();await p.locator('#deckKeyForm input[name=label]').fill('Rascunho');await p.locator('#deckKeyForm input[name=target]').fill('https://example.org');
 await p.getByRole('button',{name:'Salvar botão'}).click();await p.getByText('O painel foi alterado em outra sessão.').waitFor();await p.getByRole('button',{name:'Rascunho Abrir site no PC',exact:true}).waitFor();
 reject=false;await p.reload();await tools().click();await pin().uncheck();await p.waitForFunction(()=>document.querySelector('.deck-card-status').textContent==='');assert.equal(await shortcut().count(),0);
 await p.getByRole('button',{name:'Abrir Stream Deck'}).click();
 assert.equal(await p.getByRole('button',{name:'Oceano',exact:true}).getAttribute('aria-pressed'),'true');
 await p.getByRole('button',{name:'Estúdio',exact:true}).click();
 const toggle=p.getByLabel('Mostrar barra touch');
 const strip=p.getByRole('group',{name:'Barra touch',exact:true});
 await toggle.check();
 assert.ok(await strip.getByRole('button',{name:'Página anterior'}).isDisabled());
 await strip.getByRole('button',{name:'Próxima página'}).click();
 await p.getByRole('heading',{name:'Foco',exact:true}).waitFor();
 await strip.getByRole('button',{name:'Página anterior'}).click();
 await strip.getByRole('button',{name:'Ativar editor do painel'}).click();
 await p.getByRole('button',{name:'Novo botão',exact:false}).waitFor();
 await strip.getByRole('button',{name:'Expandir painel'}).click();
 await p.locator('#nolvyaDeck.deck-wide').waitFor();
 await strip.getByRole('button',{name:'Restaurar tamanho do painel'}).click();
 await p.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 assert.equal(layout.touchBar,true);assert.equal(layout.theme,'studio');
 await p.reload();await tools().click();await p.getByRole('button',{name:'Abrir Stream Deck'}).click();
 await strip.waitFor();assert.ok(await toggle.isChecked());
 await p.setViewportSize({width:390,height:844});
 assert.ok(await strip.evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
 await toggle.uncheck();await strip.waitFor({state:'hidden'});
 await p.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 assert.equal(layout.touchBar,false);
 const mobile=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
 const phone=await mobile.newPage();
 await phone.goto(base);
 await phone.getByRole('button',{name:'Mais opções'}).click();
 await phone.locator('#sidebar [data-value=tools]').click();
 await phone.getByRole('button',{name:'Abrir Stream Deck'}).click();
 await phone.getByLabel('Mostrar barra touch').check();
 await phone.waitForFunction(()=>document.querySelector('.deck-sync').textContent==='Salvo na conta');
 // Rotation alone may lack transient activation on a real phone.
 await phone.evaluate(()=>{const real=document.documentElement.requestFullscreen.bind(document.documentElement);
  document.documentElement.requestFullscreen=(options)=>window.allowDeckFullscreen?real(options):Promise.reject(new Error('Gesture required'));});
 await phone.setViewportSize({width:844,height:390});
 const stage=phone.getByRole('dialog',{name:'Stream Deck em tela cheia'});
 await stage.waitFor();
 assert.equal(await stage.getByRole('group',{name:'Barra touch'}).isVisible(),true);
 assert.equal(await phone.evaluate(()=>document.elementFromPoint(1,1)?.closest('.deck-stage')!==null),true);
 await phone.evaluate(()=>window.allowDeckFullscreen=true);
 await stage.getByRole('button',{name:'Abrir foco'}).tap();
 await phone.waitForFunction(()=>!!document.fullscreenElement);
 await stage.getByRole('button',{name:'Voltar ao início'}).waitFor();
 await stage.getByRole('button',{name:'Restaurar tamanho do painel'}).tap();
 await phone.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('.deck-stage[open]'));
 await mobile.close();
 assert.deepEqual(errors,[]);
 console.log('Deck: integração Pulse, fixar/desafixar, persistência simulada, conflito, instalação simulada e seis dimensões OK.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

const fs=require('fs'),http=require('http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=require('path').resolve(__dirname,'..');
const membership={level:3,name:'Membro One Premium',score:6,nextAt:null,milestones:['Projeto','Tarefas','Conclusões','Meta','Conexões','Constelação'].map(label=>({label,done:true})),features:{reports:true,export:true,encryptedBackup:true}};
const boot={user:{publicId:'test',name:'Teste',email:'test@example.invalid'},workspace:{publicId:'w',name:'Teste',role:'owner'},workspaceState:null,workspaceVersion:0,features:{spreadsheets:false},membership,onboarding:{complete:true},tutorialProgress:{home:{dismissed:true},core:{dismissed:true}},csrf:'test',endpoints:{save:'/api/save.php',onboarding:'/api/onboarding.php',tutorial:'/api/tutorial.php'}};
const server=http.createServer((req,res)=>{
 if(req.url === '/service-worker.js'){res.setHeader('Content-Type','application/javascript');return res.end(fs.readFileSync(root+'/public/service-worker.js'));}
 if(req.url === '/manifest.webmanifest'){res.setHeader('Content-Type','application/manifest+json');return res.end(fs.readFileSync(root+'/public/manifest.webmanifest'));}
 if(req.url.startsWith('/assets/')){const file=root+'/public'+req.url.split('?')[0];res.setHeader('Content-Type',file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':file.endsWith('.svg')?'image/svg+xml':'application/javascript');return res.end(fs.readFileSync(file));}
 if(req.url.startsWith('/api/one-studio.php')){
  const action=new URL(req.url,'http://localhost').searchParams.get('action');
  const responses={
    overview:{overview:{projects:1,tasks:3,done:1,completion:33,goals:1,goalProgress:50,relationships:2,constellations:1,documents:1,flows:1,statuses:{Backlog:0,Planned:1,'In Progress':0,Blocked:1,Done:1},projectSummary:[{name:'Projeto <teste>',total:3,done:1,blocked:1,percentage:33}]}},
    quests:{quests:{earned:4,total:11,orbitProgress:3,orbitUnlocked:true,milestones:[{title:'Concluir tarefas',done:true},{title:'Criar projeto',done:false}]}},
    templates:{templates:[{id:'project',name:'Projeto',description:'Modelo CSV'}]},
    flows:{flowPreview:{configuredFlows:1,mode:'dry-run',executed:false,suggestions:[{trigger:'task_blocked',action:'pulse',matches:1,description:'Rever bloqueios'}]}},
    guide:{guidance:{summary:'1 projeto ativo.',tips:['Reveja tarefas bloqueadas.'],mode:'rules',externalAI:false}},
    analytics:{insights:{completionRate:33,unfinishedTasks:2,blockedTasks:1,projectsAtRisk:[],recommendation:'Priorize o bloqueio.'},overview:{projects:1}}
  };
  res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,...(responses[action]||{})}));
 }
 if(req.url.startsWith('/api/')){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,membership,report:{tasks:5,done:3,blocked:2,projects:[{name:'Projeto <teste>',tasks:5,done:3,blocked:2,progress:60}]}}));}
 let html=fs.readFileSync(root+'/resources/NolvyaOne.server.html','utf8');html=html.replace('</head>',`<script>window.__NOLVYA_BOOTSTRAP__=${JSON.stringify(boot)};</script><link rel="stylesheet" href="/assets/mobile-layout.css"><link rel="stylesheet" href="/assets/one-universe.css"><script defer src="/assets/one-crypto.js"></script><script defer src="/assets/one-universe.js"></script><script defer src="/assets/one-universe-v2.js"></script><link rel="stylesheet" href="/assets/one-studio.css"><script defer src="/assets/one-studio.js"></script><link rel="stylesheet" href="/assets/automations.css"><script defer src="/assets/automations.js"></script><link rel="stylesheet" href="/assets/galaxias-vivas.css"><script defer src="/assets/galaxias-vivas.js"></script></head>`);res.setHeader('Content-Type','text/html');res.end(html);
});
(async()=>{await new Promise(r=>server.listen(8765,'127.0.0.1',r));const browser=await chromium.launch({headless:true});try{
 for(const width of [1440,390]){const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('BROWSER ERROR',e.message);});page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR',m.text());});await page.goto('http://127.0.0.1:8765/#/core');await page.waitForSelector(width<768?'.one-mobile-entry':'.one-nav');await page.screenshot({path:'/tmp/galaxy-'+width+'.png'});await page.waitForSelector('.one-cosmos');
 await page.waitForSelector('.one-orbit-toolbar');
 await page.waitForSelector('#coreGraph .one-galaxy-live');
 if(!await page.locator('#coreGraph canvas').evaluate(el=>el.width>0&&el.height>0))throw Error('Galaxy canvas not initialized in Core');
 await page.locator('.one-orbit-toolbar [data-one-expand]').click();
 if(!await page.locator('#coreGraph').evaluate(el=>el.classList.contains('one-immersive')))throw Error('Immersive mode failed');
 await page.locator('.one-orbit-toolbar [data-one-expand]').click();
 await page.locator('#coreGraph').press('0');
 await page.screenshot({path:'/tmp/galaxy-'+width+'.png'});
 await page.locator(width<768?'.one-mobile-entry':'.one-nav').click();await page.waitForSelector('dialog[open]');await page.locator('#one-report').click();await page.locator('.one-dialog').getByText('Projeto <teste>',{exact:true}).waitFor();
 const overflow=await page.locator('dialog').evaluate(el=>el.scrollWidth>el.clientWidth+2);if(overflow)throw Error('Dialog overflows '+width);
 await page.screenshot({path:'/tmp/membership-'+width+'.png'});
 await page.locator('#one-theme').selectOption('violet');await page.locator('#one-motion').uncheck();await page.locator('#one-focus').click();await page.waitForSelector('.one-focus-exit');await page.locator('.one-focus-exit').click();
 await page.evaluate(()=>location.hash='#/projects');await page.waitForTimeout(150);if(await page.locator('.one-cosmos').count())throw Error('Detached galaxy was retained');await page.evaluate(()=>location.hash='#/core');await page.waitForTimeout(300);const canvases=await page.locator('.one-cosmos').count();if(canvases!==1)throw Error('canvas lifecycle '+canvases);
 await page.locator(width<768?'.studio-mobile':'.studio-nav').click();
 await page.waitForSelector('.studio-dialog[open]');
 await page.waitForSelector('.studio-widget[data-widget="summary"]');
 await page.locator('.studio-widget-chooser [data-widget-toggle="goals"]').uncheck();
 if(await page.locator('.studio-widget[data-widget="goals"]').count())throw Error('Hide dashboard widget failed');
 await page.locator('[data-layout-move="summary:1"]').click();
 const firstWidget=await page.locator('.studio-widget').first().getAttribute('data-widget');
 if(firstWidget!=='statuses')throw Error('Dashboard reordering failed: '+firstWidget);
 await page.locator('#studio-reset-layout').click();
 if(await page.locator('.studio-widget').count()!==6)throw Error('Restoring dashboard widgets failed');
 await page.locator('.studio-dialog').getByText('Projeto <teste>',{exact:true}).waitFor();
 const studioOverflow=await page.locator('.studio-dialog').evaluate(el=>el.scrollWidth>el.clientWidth+2);
 if(studioOverflow)throw Error('Studio overflow '+width);
 await page.locator('.studio-tabs [data-tab="quests"]').click();
 await page.locator('.studio-quests article').filter({hasText:'Concluir tarefas'}).first().waitFor();
 await page.locator('.studio-tabs [data-tab="templates"]').click();
 await page.getByText('Modelo CSV',{exact:true}).waitFor();
 await page.locator('.studio-tabs [data-tab="guide"]').click();
 await page.getByText('Reveja tarefas bloqueadas.',{exact:true}).waitFor();
 await page.locator('.studio-tabs [data-tab="flows"]').click();
 await page.getByText('Rever bloqueios',{exact:true}).waitFor();
 await page.locator('.studio-tabs [data-tab="analytics"]').click();
 await page.getByText('Priorize o bloqueio.',{exact:true}).waitFor();
 await page.locator('.studio-close').click();
 await page.evaluate(()=>location.hash='#/galaxies');
 await page.waitForSelector('.one-galaxy-stage .one-galaxy-live');
 if(!await page.locator('.one-galaxy-stage canvas').evaluate(el=>el.width>0&&el.height>0))throw Error('Galaxy gallery canvas not initialized');
 if(await page.locator('.one-galaxy-stage-tools [data-galaxy-action="fullscreen"]').count()!==1)throw Error('Missing fullscreen button');
 await page.evaluate(()=>location.hash='#/settings');
 await page.waitForSelector('.one-galaxy-settings [data-galaxy-setting="theme"]');
 await page.locator('[data-galaxy-setting="theme"]').selectOption('blue');
 await page.locator('[data-galaxy-setting="quality"]').selectOption('economy');
 await page.locator('[data-galaxy-setting="motion"]').check();
 await page.locator('[data-galaxy-setting="interaction"]').uncheck();
 const savedGalaxy=await page.evaluate(()=>({
    theme:localStorage.getItem('nolvya:galaxy'),
    quality:localStorage.getItem('nolvya:galaxy-quality'),
    motion:localStorage.getItem('nolvya:motion'),
    interaction:localStorage.getItem('nolvya:galaxy-interaction')
 }));
 if(savedGalaxy.theme!=='blue'||savedGalaxy.quality!=='economy'||savedGalaxy.motion!=='on'||savedGalaxy.interaction!=='off')
   throw Error('Galaxy preferences not persisted: '+JSON.stringify(savedGalaxy));
 await page.evaluate(()=>location.hash='#/home');
 await page.waitForTimeout(350);
 console.log('GALAXY HOME DEBUG',JSON.stringify(await page.evaluate(()=>({
   hash:location.hash,
   mainStart:document.querySelector('#main')?.innerHTML.slice(0,500),
   graphCount:document.querySelectorAll('.graph-shell').length,
   worldGraph:!!document.getElementById('worldGraph'),
   liveCount:document.querySelectorAll('.one-galaxy-live').length,
   galaxyModule:!!window.NolvyaGalaxies
 }))));
 await page.waitForSelector('#worldGraph .one-galaxy-live');
 if(await page.locator('.one-cosmos').count()!==1)throw Error('More than one galaxy backdrop mounted in Home');
 const autoRequests=[];
 page.on('request',req=>{ if(req.url().includes('/api/automations.php'))autoRequests.push(req.url()); });
 await page.evaluate(()=>{location.hash='#/automations';});
 await page.waitForSelector('.auto-app #auto-editor-form');
 await page.waitForSelector('.auto-hero .one-galaxy-live');
 if(!await page.locator('.auto-hero canvas').evaluate(el=>el.width>0&&el.height>0))throw Error('Galaxy absent in Automations Beta');
 const storeUrl=await page.locator('.auto-store-link').getAttribute('href');
 if(storeUrl!=='https://chromewebstore.google.com/detail/pacific-automate/gmmfnnoghpfjnligdlfepkoaiplomhbo?authuser=2&hl=pt-BR')throw Error('Chrome Web Store URL mismatch');
 if(await page.locator('.auto-search, .auto-grid, [data-auto-action="submit"], [data-auto-action="review"]').count())throw Error('Old catalog UI remains');
 await page.locator('.auto-app [name="title"]').fill('Teste de geração');
 await page.locator('.auto-app [name="match"]').fill('https://example.com/*');
 const [scriptDownload]=await Promise.all([
   page.waitForEvent('download'),page.locator('.auto-app button[type="submit"]').click()
 ]);
 if(scriptDownload.suggestedFilename()!=='teste-de-geracao.user.js')throw Error('Script filename mismatch');
 if(autoRequests.length)throw Error('Generator called legacy automations API');
 const autoOverflow=await page.locator('.auto-app').evaluate(el=>el.scrollWidth>el.clientWidth+2);
 if(autoOverflow)throw Error('Automation editor overflow '+width);
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS UI '+width+'px, report escaping, focus, theme, route lifecycle');await page.close();}
 }finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

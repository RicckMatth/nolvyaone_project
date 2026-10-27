const fs=require('fs'),http=require('http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=require('path').resolve(__dirname,'..');
const membership={level:3,name:'Membro One Premium',score:6,nextAt:null,milestones:['Projeto','Tarefas','Conclusões','Meta','Conexões','Constelação'].map(label=>({label,done:true})),features:{reports:true,export:true,encryptedBackup:true}};
const boot={user:{publicId:'test',name:'Teste',email:'test@example.invalid'},workspace:{publicId:'w',name:'Teste',role:'owner'},workspaceState:null,workspaceVersion:0,features:{spreadsheets:false},membership,onboarding:{complete:true},tutorialProgress:{home:{dismissed:true},core:{dismissed:true}},csrf:'test',endpoints:{save:'/api/save.php',onboarding:'/api/onboarding.php',tutorial:'/api/tutorial.php'}};
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/assets/')){const file=root+'/public'+req.url.split('?')[0];res.setHeader('Content-Type',file.endsWith('.css')?'text/css':'application/javascript');return res.end(fs.readFileSync(file));}
 if(req.url.startsWith('/api/')){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,membership,report:{tasks:5,done:3,blocked:2,projects:[{name:'Projeto <teste>',tasks:5,done:3,blocked:2,progress:60}]}}));}
 let html=fs.readFileSync(root+'/resources/NolvyaOne.server.html','utf8');html=html.replace('</head>',`<script>window.__NOLVYA_BOOTSTRAP__=${JSON.stringify(boot)};</script><link rel="stylesheet" href="/assets/mobile-layout.css"><link rel="stylesheet" href="/assets/one-universe.css"><script defer src="/assets/one-crypto.js"></script><script defer src="/assets/one-universe.js"></script></head>`);res.setHeader('Content-Type','text/html');res.end(html);
});
(async()=>{await new Promise(r=>server.listen(8765,'127.0.0.1',r));const browser=await chromium.launch({headless:true});try{
 for(const width of [1440,390]){const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('BROWSER ERROR',e.message);});page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE ERROR',m.text());});await page.goto('http://127.0.0.1:8765/#/core');await page.waitForSelector(width<768?'.one-mobile-entry':'.one-nav');await page.screenshot({path:'/tmp/galaxy-'+width+'.png'});await page.waitForSelector('.one-cosmos');
 await page.screenshot({path:'/tmp/galaxy-'+width+'.png'});
 await page.locator(width<768?'.one-mobile-entry':'.one-nav').click();await page.waitForSelector('dialog[open]');await page.locator('#one-report').click();await page.getByText('Projeto <teste>',{exact:true}).waitFor();
 const overflow=await page.locator('dialog').evaluate(el=>el.scrollWidth>el.clientWidth+2);if(overflow)throw Error('Dialog overflows '+width);
 await page.screenshot({path:'/tmp/membership-'+width+'.png'});
 await page.locator('#one-theme').selectOption('violet');await page.locator('#one-motion').uncheck();await page.locator('#one-focus').click();await page.waitForSelector('.one-focus-exit');await page.locator('.one-focus-exit').click();
 await page.evaluate(()=>location.hash='#/projects');await page.waitForTimeout(150);if(await page.locator('.one-cosmos').count())throw Error('Detached galaxy was retained');await page.evaluate(()=>location.hash='#/core');await page.waitForTimeout(300);const canvases=await page.locator('.one-cosmos').count();if(canvases!==1)throw Error('canvas lifecycle '+canvases);
 if(errors.length)throw Error(errors.join('\n'));console.log('PASS UI '+width+'px, report escaping, focus, theme, route lifecycle');await page.close();}
 }finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

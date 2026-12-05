'use strict';
// Browser integration with a deterministic API stub; no production credentials.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const state = () => ({schema:1,workspaces:[{id:'workspace-test',name:'Teste',type:'personal'}],activeWorkspaceId:'workspace-test',projects:[],pages:[],recents:[],lastPageId:null,personal:{tasks:[],projects:[],notes:[{id:'note-test',title:'Original',content:'Conteúdo',createdAt:1700000000000,updatedAt:1700000000000,pinned:false}],goals:[],transactions:[],reminders:[]}});
let boot, posts, status, saved;
const server = http.createServer((req,res)=>{
 if(req.url==='/api/state.php'){
  let body='';req.on('data',v=>body+=v);req.on('end',()=>{posts.push(JSON.parse(body));res.setHeader('Content-Type','application/json');res.statusCode=status;if(status===200){saved=posts.at(-1).state;res.end(JSON.stringify({ok:true,version:posts.at(-1).version+1,shareVersions:{}}));}else res.end(JSON.stringify({error:'TEST_ERROR'}));});return;
 }
 if(req.url==='/'){
  const shell=fs.readFileSync(path.join(root,'resources/app-shell.html'),'utf8').replace('</head>',`<script>window.__NEXT_BOOTSTRAP__=${JSON.stringify(boot)}</script></head>`);
  res.setHeader('Content-Type','text/html');res.end(shell);return;
 }
 const file=path.resolve(root,'public','.'+req.url.split('?')[0]);
 if(!file.startsWith(path.join(root,'public')+path.sep)||!fs.existsSync(file)){res.statusCode=404;res.end();return;}
 const ext=path.extname(file);res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'})[ext]||'application/octet-stream');res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=`http://127.0.0.1:${server.address().port}`;
 const reset=async(s=state())=>{boot={state:s,version:1,csrf:'test-only',name:'Teste',shareVersions:{}};posts=[];status=200;await page.goto(url);};
 try{
  for(const bad of [null,{}, {...state(),workspaces:[]}, {...state(),activeWorkspaceId:'missing'}]){
   await reset(bad);await page.waitForTimeout(600);assert.match(await page.locator('#app').innerText(),/salvamento foram bloqueados/);assert.equal(posts.length,0);assert.equal(await page.evaluate(()=>!!window.NolvyaBridge),false);
  }
  console.log('PASS invalid bootstrap blocks editing and POST');
  await reset();
  await page.locator('.side-nav [data-view="notes"]').click();
  await page.locator('[data-life-edit="note"]').click();
  await page.locator('[data-life-form] input[name="title"]').fill('Editada');
  await page.locator('[data-life-form]').evaluate(f=>f.requestSubmit());
  await page.waitForFunction(()=>document.querySelector('#saveText').textContent==='Sincronizado com a nuvem');
  assert.equal(saved.personal.notes[0].createdAt,1700000000000);assert.ok(saved.personal.notes[0].updatedAt>1700000000000);
  boot.state=saved;boot.version=2;await page.reload();assert.equal(await page.evaluate(()=>NolvyaBridge.state().personal.notes[0].title),'Editada');
  console.log('PASS editing preserves createdAt, server acknowledgement and reload');
  for(const code of [401,403,409,413,422]){
   await reset();status=code;
   await page.evaluate(()=>{NolvyaBridge.state().personal.notes[0].content='Rascunho';NolvyaBridge.saveNow();});
   await page.waitForTimeout(2100);assert.equal(posts.length,1);assert.equal(await page.evaluate(()=>NolvyaBridge.state().personal.notes[0].content),'Rascunho');assert.ok(await page.locator('#savePill.error').count());
  }
  console.log('PASS rejected saves preserve draft and stop automatic retry');
  await reset();await page.route('**/api/state.php',r=>r.abort());
  await page.evaluate(()=>{NolvyaBridge.state().personal.notes[0].content='Sem rede';NolvyaBridge.saveNow();});
  await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>NolvyaBridge.state().personal.notes[0].content),'Sem rede');assert.ok(await page.locator('#savePill.error').count());await page.unroute('**/api/state.php');
  console.log('PASS connection failure preserves in-memory draft');
  await reset();
  const overflows=[];
  for(const width of [360,390,768,1024,1366,1920,2560]){
   await page.setViewportSize({width,height:900});
   for(const view of ['home','routine','projects','notes','goals','finance','reminders','tools']){
    await page.evaluate(v=>document.querySelector('.side-nav [data-view="'+v+'"]').click(),view);
    await page.waitForTimeout(50);
    const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));if(size.scroll>size.width+1)overflows.push({width,view,...size});
   }
  }
  console.log('LAYOUT',JSON.stringify({checks:56,overflows}));
  assert.deepEqual(errors,[]);console.log('PASS no uncaught browser errors');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

// Browser integration with a deterministic HTTP stub. Real PHP/MySQL is tested separately.
const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});const page=await browser.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser error:',e.message)});
 const books=new Map();let counter=0,conflict=false;
 const boot={user:{publicId:'u1',name:'Teste',email:'test@example.test'},workspace:{publicId:'w1',name:'Test',role:'owner'},workspaceState:null,workspaceVersion:0,onboarding:{complete:true},tutorialProgress:{},csrf:'test',endpoints:{save:'/api/save.php',tutorial:'/api/tutorial.php',onboarding:'/api/onboarding.php'}};
 await page.route('http://localhost:18088/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/api/spreadsheets.php'){
   if(route.request().method()==='POST'){const input=route.request().postDataJSON();if(conflict&&input.action==='save')return route.fulfill({status:409,json:{error:'CONFLICT'}});
    if(input.action==='create'){const id=(++counter).toString(16).padStart(32,'0'),doc={id,version:1,deleted:false,book:input.book};books.set(id,doc);return route.fulfill({status:201,json:doc})}
    const doc=books.get(input.id);if(!doc)return route.fulfill({status:404,json:{error:'NOT_FOUND'}});if(input.version!==doc.version)return route.fulfill({status:409,json:{error:'CONFLICT'}});doc.version++;doc.book=input.book||doc.book;doc.deleted=input.action==='delete';return route.fulfill({json:doc});
   }
   const id=url.searchParams.get('id');if(id)return route.fulfill({json:books.get(id)});
   return route.fulfill({json:{items:[...books.values()].filter(d=>d.deleted===(url.searchParams.get('deleted')==='1')).map(d=>({id:d.id,name:d.book.name,projects:d.book.projects,favorite:d.book.favorite,version:d.version,updated_at:'2026-10-22 00:00:00'}))}});
  }
  if(url.pathname.startsWith('/api/'))return route.fulfill({json:{ok:true,version:1}});
  if(url.pathname==='/'){
   let html=fs.readFileSync('resources/NolvyaOne.server.html','utf8');html=html.replace('</head>',`<script>window.__NOLVYA_BOOTSTRAP__=${JSON.stringify(boot)}</script></head>`);return route.fulfill({contentType:'text/html',body:html});
  }
  const file=path.join('public',url.pathname);if(fs.existsSync(file))return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});return route.fulfill({status:404,body:'Not found'});
 });
 await page.goto('http://localhost:18088/#/spreadsheets');await page.locator('[data-sheet-action="create"]').waitFor();
 await page.evaluate(()=>{AppState.projects.push({id:'project_ci',type:'project',name:'Projeto CI',description:'',status:'Active',tags:[],createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});HistoryService.record('project_created');SchemaService.validate(AppState)});
 boot.workspaceState=await page.evaluate(()=>JSON.parse(JSON.stringify(AppState)));
 await page.locator('[data-sheet-action="create"]').click();
 await page.locator('[data-sheet-project="project_ci"]').check();
 await page.locator('[data-cell="A1"]').fill('12');await page.locator('[data-cell="A2"]').fill('8');await page.locator('[data-cell="B1"]').fill('=SUM(A1:A2)');await page.locator('#sheetName').click();
 await page.waitForFunction(()=>document.getElementById('sheetStatus')?.textContent==='Salvo no servidor');assert.equal(await page.locator('[data-cell="B1"]').inputValue(),'20');
await page.reload();await page.locator('[data-cell="B1"]').waitFor();assert.equal(await page.locator('[data-cell="B1"]').inputValue(),'20');assert.equal(await page.locator('[data-sheet-project="project_ci"]').isChecked(),true);
 await page.locator('[data-sheet-action="new-sheet"]').click();await page.locator('[data-cell="A1"]').fill("='Folha 1'!B1*2");await page.locator('#sheetName').click();await page.waitForFunction(()=>document.getElementById('sheetStatus')?.textContent==='Salvo no servidor');assert.equal(await page.locator('[data-cell="A1"]').inputValue(),'40');
 await page.locator('[data-cell="A2"]').fill('<img src=x onerror=alert(1)>');await page.locator('#sheetName').click();assert.equal(await page.locator('.sheet-grid img').count(),0);
 await page.locator('[data-sheet-action="undo"]').click();assert.equal(await page.locator('[data-cell="A2"]').inputValue(),'');await page.locator('[data-sheet-action="redo"]').click();assert.match(await page.locator('[data-cell="A2"]').inputValue(),/^<img/);
 await page.waitForFunction(()=>document.getElementById('sheetStatus')?.textContent==='Salvo no servidor');conflict=true;await page.locator('[data-cell="A3"]').fill('local conflict');await page.locator('#sheetName').click();await page.waitForFunction(()=>document.getElementById('sheetStatus')?.textContent.startsWith('Conflito'));assert.ok(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('nolvya:sheets:'))));
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:path.join(process.env.RUNNER_TEMP||'/tmp','nolvya-sheets-mobile.png'),fullPage:true});
 assert.deepEqual(errors,[]);console.log('Browser: create, edit, formulas, reload, sheets, XSS, undo/redo, conflict backup, mobile: PASS');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

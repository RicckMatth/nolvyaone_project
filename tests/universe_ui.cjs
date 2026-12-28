const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({...(process.env.NOLVYA_CHROMIUM_PATH?{executablePath:process.env.NOLVYA_CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});let failures=0;
for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});page.setDefaultTimeout(6000);let errors=[],writes=[];page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/'))writes.push(r.postData()||'')});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 for(const route of ['/','/legacy','/pulse','/app-preview.html','/login.php','/register.php']){
  try{
   errors=[];writes=[];await page.goto('http://127.0.0.1:'+(process.env.NOLVYA_TEST_PORT||8765)+route);await page.waitForTimeout(400);
   if(route==='/'){
    await page.locator('[data-suggestion]').first().click();await page.locator('#f button').click();await page.waitForTimeout(150);
    assert.equal(await page.locator('#planet-list button').count(),1);await page.locator('#planet-list button').first().click();
    await page.locator('#mi').fill('Primeira etapa');await page.locator('#mf button').click();
    await page.locator('#moons input').check();if(await page.locator('#close').isVisible())await page.locator('#close').click();
    await page.locator('#focus-start').click();await page.locator('#focus-run').click();await page.locator('#focus-stop').click();
    await page.reload();assert.equal(await page.locator('#planet-list button').count(),1);
    await page.locator('#i').fill('Segundo nó');await page.locator('#f button').click();await page.waitForTimeout(150);
    await page.locator('#planet-list button').first().click();await page.locator('#link-to').selectOption('1');await page.locator('#link-form button').click();
    assert.match(await page.locator('#st').innerText(),/planeta/);await page.locator('#close').click();
   }else if(route==='/app-preview.html'){
    await page.locator('#preview-view input').last().check();await page.getByRole('button',{name:'Linha do tempo'}).click();assert.match(await page.locator('#preview-view').innerText(),/Concluída/);
   }else if(route==='/legacy'||route==='/pulse'){
    await page.locator('.nv-dashboard').waitFor();await page.locator('.nv-dashboard [data-nv-action="appearance"]').click();
    await page.locator('[data-nv-theme-choice="oceano"]').click();assert.equal(await page.locator('html').getAttribute('data-nv-theme'),'oceano');
    await page.locator('[data-nv-pref="scene"]').selectOption('mundo');await page.locator('[data-nv-close]').click();
    assert.equal(await page.locator('.nv-globe #nv-earth').count(),1);
    await page.locator('.nv-dashboard [data-nv-action="quick-tools"]').click();
    await page.locator('#nv-amount').fill('200');await page.locator('#nv-percent').fill('10');assert.equal(await page.locator('#nv-result').innerText(),'20');
    await page.locator('#nv-words').fill('Olá mundo');assert.match(await page.locator('#nv-word-count').innerText(),/2 palavras/);
    await page.locator('#nv-clock-toggle').click();await page.locator('[data-nv-clock="reset"]').click();await page.locator('[data-nv-close]').click();await page.locator('.nv-dashboard [data-nv-action="personal"]').click();assert.match(await page.locator('#nv-dialog').innerText(),/Revisar projeto/);
    await page.locator('[data-nv-action="personal-add"]').click();
    if(route==='/legacy')assert.equal(await page.locator('[data-life-form="task"] [name="category"]').inputValue(),'Gestão pessoal · Saúde');
    else assert.equal(await page.locator('[data-form="entity"] [name="category"]').inputValue(),'Gestão pessoal · Saúde');
    await page.locator(route==='/legacy'?'[data-life-form="task"] [name="title"]':'[data-form="entity"] [name="title"]').fill('Nova atividade');
    await page.locator(route==='/legacy'?'[data-life-form="task"] button[type="submit"]':'[data-form="entity"] button[type="submit"]').click();
    await page.waitForTimeout(800);assert.ok(writes.some(body=>body.includes('Nova atividade')),'Tarefa não enviada à API simulada');
    await page.locator('.nv-dashboard [data-nv-go="routine"]').first().click();
    
   }else assert.ok(await page.locator('form.auth-form').count());
   await page.waitForTimeout(350);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false,'horizontal overflow');
   console.log(width,route,'OK',errors.length?'ERRORS '+errors.join(' | '):'no console errors');if(errors.length)failures++;
  }catch(e){console.log(width,route,'FAIL',e.message,'ERRORS',errors);failures++}
 }
 await page.close();
}
await browser.close();process.exitCode=failures?1:0})()

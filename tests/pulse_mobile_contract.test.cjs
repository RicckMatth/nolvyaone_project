'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('public/assets/pulse.css','utf8'),js=fs.readFileSync('public/assets/pulse.js','utf8'),shell=fs.readFileSync('resources/pulse-shell.html','utf8');
test('mobile stylesheet loaded after desktop, with viewport safe areas',()=>{
 assert.match(shell,/viewport-fit=cover/);
 assert.match(shell,/assets\/pulse\.css\?v=20261209-routine-redesign/); assert.doesNotMatch(shell,/pulse-mobile\.css/);
 assert.match(css,/@media\(max-width:820px\)/);
 assert.match(css,/env\(safe-area-inset-bottom/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test('mobile menu, workspace selector and sheets preserve existing actions',()=>{
 assert.match(js,/data-act="workspaces" aria-haspopup="dialog" aria-label="Trocar espaço de trabalho"/);
 assert.match(js,/data-act="menu" aria-label="Mais opções"/);
 assert.match(js,/function mobileDrawer\(open\)/);
 assert.match(js,/mobileDrawer\(false\)/);
 assert.match(css,/\.overlay\{align-items:flex-end/);
 assert.match(css,/\.modal-foot,\.filter-form \.modal-foot\{position:sticky/);
});
test('all table rows retain labels, cells and existing actions',()=>{
 assert.match(js,/mobileTables\(root\)/);
 assert.match(js,/r\.cells\.length!==headers\.length/);
 assert.match(js,/cell\.dataset\.mobileLabel=headers\[i\]/);
 assert.match(css,/content:attr\(data-mobile-label\)/);
 for(const slug of ['wordcraft','gridcraft','deckcraft','pdfcraft','figcraft','vectorcraft','lightcraft','designcraft','materialcraft','grapesjs','scan'])assert.ok(js.includes(slug),slug);
});

test('single mobile menu, installation and unified brand',()=>{
 assert.equal((js.match(/data-act="menu" aria-label=/g)||[]).length,1);
 assert.doesNotMatch(js,/<button class="icon-btn mobile-menu"/);
 assert.match(js,/data-act="menu" aria-label="Mais opções"/);
 const installer=fs.readFileSync('public/assets/pwa-install.js','utf8');assert.match(installer,/beforeinstallprompt/);assert.match(installer,/navigator\.serviceWorker\.register/);assert.ok(shell.indexOf('/assets/pwa-install.js')<shell.indexOf('/assets/pulse.js'));
 assert.match(js,/installApp\(\)/);assert.match(shell,/rel="manifest"/);
 assert.match(shell,/rel="apple-touch-icon"/);assert.match(shell,/pulse-icon\.svg/);
 const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
 assert.equal(manifest.display,'standalone');
 for(const size of [192,512]){const png=fs.readFileSync('public/assets/pulse-icon-'+size+'.png');assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.ok(manifest.icons.some(i=>i.sizes===size+'x'+size&&i.purpose.includes('maskable')))}
});

test('native install flow captures early, calls prompt directly, consumes once and does not fake success',async()=>{
 const vm=require('node:vm');const listeners={};const events=[];const window={isSecureContext:true,matchMedia:()=>({matches:false}),addEventListener:(name,fn)=>{listeners[name]=fn},dispatchEvent:e=>events.push(e.type)};
 const navigator={serviceWorker:{register:async()=>({})}};
 vm.runInNewContext(fs.readFileSync('public/assets/pwa-install.js','utf8'),{window,navigator,Event:class{constructor(type){this.type=type}}});
 const api=window.NolvyaInstall;assert.equal(api.state().available,false);assert.equal(await api.install(),'unavailable');
 let called=0,prevented=0;listeners.beforeinstallprompt({preventDefault(){prevented++},prompt(){called++;return Promise.resolve()},userChoice:Promise.resolve({outcome:'accepted'})});
 assert.equal(prevented,1);assert.equal(api.state().available,true);const action=api.install();assert.equal(called,1);assert.equal(await action,'accepted');assert.equal(api.state().available,false);assert.equal(api.state().installed,false);
 listeners.appinstalled();assert.equal(api.state().installed,true);assert.equal(await api.install(),'installed');
});
test('modern Web Install API is invoked directly when provided',async()=>{
 const vm=require('node:vm');let called=0;const window={isSecureContext:true,matchMedia:()=>({matches:false}),addEventListener(){},dispatchEvent(){}};
 const navigator={install(){called++;return Promise.resolve({})}};
 vm.runInNewContext(fs.readFileSync('public/assets/pwa-install.js','utf8'),{window,navigator,Event:class{}});
 const p=window.NolvyaInstall.install();assert.equal(called,1);assert.equal(await p,'accepted');
});
test('manifest and raster icons meet install metadata and actual PNG decode checks',()=>{
 const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8')),zlib=require('node:zlib');
 assert.equal(manifest.id,'/');assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/?source=pwa');
 assert.match(fs.readFileSync('public/.htaccess','utf8'),/AddType application\/manifest\+json \.webmanifest/);
 for(const size of [192,512]){
  assert.ok(manifest.icons.some(i=>i.sizes===size+'x'+size&&i.purpose==='any'));
  const b=fs.readFileSync('public/assets/pulse-icon-'+size+'.png');assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const chunks=[];for(let pos=8;pos<b.length;){const n=b.readUInt32BE(pos),t=b.toString('ascii',pos+4,pos+8);if(t==='IDAT')chunks.push(b.subarray(pos+8,pos+8+n));pos+=12+n}
  assert.equal(zlib.inflateSync(Buffer.concat(chunks)).length,size*(1+Math.ceil(size/2)));
 }
});

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('public/assets/pulse.css','utf8'),js=fs.readFileSync('public/assets/pulse.js','utf8'),shell=fs.readFileSync('resources/pulse-shell.html','utf8');
test('mobile stylesheet loaded after desktop, with viewport safe areas',()=>{
 assert.match(shell,/viewport-fit=cover/);
 assert.match(shell,/assets\/pulse\.css\?v=20261205-3/); assert.doesNotMatch(shell,/pulse-mobile\.css/);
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
 assert.match(js,/beforeinstallprompt/);assert.match(js,/navigator\.serviceWorker\.register/);
 assert.match(js,/installApp\(\)/);assert.match(shell,/rel="manifest"/);
 assert.match(shell,/rel="apple-touch-icon"/);assert.match(shell,/pulse-icon\.svg/);
 const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
 assert.equal(manifest.display,'standalone');
 for(const size of [192,512]){const png=fs.readFileSync('public/assets/pulse-icon-'+size+'.png');assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.ok(manifest.icons.some(i=>i.sizes===size+'x'+size&&i.purpose.includes('maskable')))}
});

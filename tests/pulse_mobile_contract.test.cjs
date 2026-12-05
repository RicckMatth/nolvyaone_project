'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('public/assets/pulse-mobile.css','utf8'),js=fs.readFileSync('public/assets/pulse.js','utf8'),shell=fs.readFileSync('resources/pulse-shell.html','utf8');
test('mobile stylesheet loaded after desktop, with viewport safe areas',()=>{
 assert.match(shell,/viewport-fit=cover/);
 assert.ok(shell.indexOf('/assets/pulse.css?')<shell.indexOf('/assets/pulse-mobile.css?'));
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
 assert.match(js,/row\.cells\.length!==headers\.length/);
 assert.match(js,/cell\.dataset\.mobileLabel=headers\[i\]/);
 assert.match(css,/content:attr\(data-mobile-label\)/);
 for(const slug of ['wordcraft','gridcraft','deckcraft','pdfcraft','figcraft','vectorcraft','lightcraft','designcraft','materialcraft','grapesjs','scan'])assert.ok(js.includes(slug),slug);
});

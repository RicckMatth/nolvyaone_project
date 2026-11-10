'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const app=read('public/assets/app.js'),css=read('public/assets/app.css'),shell=read('resources/app-shell.html'),bootstrap=read('app/Bootstrap.php');
test('cover button remains discoverable and editable via delegated action',()=>{
 assert.match(app,/data-action="coverPicker"/);
 assert.match(app,/aria-label="Alterar capa do documento"/);
 assert.match(css,/\.doc-cover-control\{opacity:1!important/);
 assert.match(app,/case 'coverPicker':showCoverPicker\(\)/);
 assert.match(app,/case 'chooseCoverTheme'/);
 assert.match(app,/case 'saveCover'/);
});
test('all six themes render on document cover, not only preview swatches',()=>{
 for(let i=0;i<6;i++){assert.ok(css.includes('.doc-cover.theme-'+i),'theme '+i);assert.ok(app.includes('theme-'+i)||app.includes("theme-'+i"),'theme picker '+i);}
 assert.match(app,/pg\.coverImage='';savePage\(pg\)/);
 assert.match(app,/cover-modal-preview/);
});
test('custom image accepts HTTPS and CSP permits external image resources',()=>{
 assert.match(app,/parsed\.protocol!=='https:'/);
 assert.match(bootstrap,/img-src 'self' data: https:/);
 assert.match(shell,/app\.css\?v=coverfix-20261110/);
 assert.match(shell,/app\.js\?v=coverfix-20261110/);
});
test('rendered theme class includes zero and safely defaults legacy values',()=>{
 const expression=app.match(/class="doc-cover \$\{([^}]+)\}/)[1];
 for(const value of [0,1,2,3,4,5,'0','2',undefined,null,-1,6,'bad']){
  const expected=Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<=5?Number(value):0;
  assert.equal(vm.runInNewContext(expression,{pg:{coverTheme:value}}),'theme-'+expected);
 }
});
test('cover framing survives legacy background shorthands',()=>{
 const rules=[...css.matchAll(/\.doc-cover\{([^}]+)\}/g)].map(m=>m[1]);
 const final=rules.at(-1);
 assert.match(final,/background-size:cover/);
 assert.match(final,/background-position:center/);
 assert.match(final,/background-repeat:no-repeat/);
});

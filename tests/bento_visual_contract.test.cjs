'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const js=fs.readFileSync('public/assets/workspace-content.js','utf8');
const css=fs.readFileSync('public/assets/workspace-content.css','utf8');
const shell=fs.readFileSync('resources/app-shell.html','utf8');

function mount(blocks){
 const listeners={};
 let html='';
 const document={
  addEventListener(type,handler){(listeners[type]??=[]).push(handler)},
  querySelector(){return null},
  activeElement:null
 };
 const context={window:{},document,structuredClone:value=>JSON.parse(JSON.stringify(value))};
 vm.runInNewContext(js,context);
 const module={id:'custom-demo',name:'Aba customizada',description:'Teste visual',template:'custom',status:'published',layout:'bento',blocks};
 const state={version:1,modules:[module],actor:{email:'tester@example.test'},chatMessages:[],notifications:[]};
 const api={
  can:()=>true,context:()=>({workspace:{name:'Workspace de teste'}}),
  data:()=>state,dirty(){},layout(_title,_description,content){html=content},mutate:async()=>true
 };
 context.window.NolvyaWorkspaceContent.render(module,api);
 return {
  html:()=>html,
  edit(){
   const button={dataset:{workspace:'edit',index:'0'}};
   const target={closest:selector=>selector==='[data-workspace]'?button:null};
   return Promise.all((listeners.click||[]).map(handler=>handler({target})));
  }
 };
}

test('inputs in Bento cards match their CSS styling container',async()=>{
 const app=mount([{type:'table',text:'',url:'',title:'Tabela',columns:['Item','Status'],rows:[['Código','Ativo']],colSpan:6,tone:'indigo'}]);
 await app.edit();
 assert.ok(app.html().includes('class="nb-card-body"'),'inputs must be inside styled .nb-card-body');
 assert.ok(app.html().includes('data-bento-col="0"'),'table column edit controls must render');
 assert.ok(app.html().includes('data-bento-cell="0:0"'),'table cell edit controls must render');
 assert.ok(app.html().includes('class="nb-card-heading"'),'table title should have its own full-width row');
 assert.ok(css.includes('.nv-bento .nb-card-body :is(input:not([type=checkbox]),textarea,select)'),'fields must have dedicated Bento styling');
 assert.ok(css.includes('.nv-bento .nb-table :is(th,td)>input'),'table inputs must fill their cells');
});

test('Bento toolbar groups actions, widths and color choices',async()=>{
 const app=mount([{type:'callout',text:'Aviso de teste',url:'',colSpan:12,tone:'amber'}]);
 await app.edit();
 assert.ok(app.html().includes('class="nb-tools-head"'));
 assert.ok(app.html().includes('class="nb-tools-settings"'));
 assert.ok(app.html().includes('class="nb-width-options"'));
 assert.ok(app.html().includes('class="nb-color-options"'));
 assert.ok(app.html().includes('data-bento="width"'));
 assert.ok(app.html().includes('data-bento="color"'));
 assert.ok(css.includes('@media(max-width:720px)'), 'mobile layout must remain present');
});

test('existing text and data remain escaped and visible',()=>{
 const app=mount([{type:'text',text:'Relato <b>não confiável</b>',url:'',colSpan:6,tone:'purple'}]);
 assert.ok(app.html().includes('&lt;b&gt;não confiável&lt;/b&gt;'));
 assert.ok(!app.html().includes('<b>não confiável</b>'));
 assert.ok(js.includes("action:'saveBlocks'"));
 assert.ok(js.includes("action:'sendChatMessage'"),'chat integration must be preserved');
 assert.ok(shell.includes('/assets/workspace-content.css?v=bento-ui-fix-20261111'));
 assert.ok(shell.includes('/assets/workspace-content.js?v=bento-ui-fix-20261111'));
});

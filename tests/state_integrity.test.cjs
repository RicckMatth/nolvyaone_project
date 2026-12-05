'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('public/assets/app.js','utf8');
const state=()=>({schema:1,workspaces:[{id:'test-workspace',type:'personal'}],activeWorkspaceId:'test-workspace',projects:[],pages:[],recents:[],personal:{tasks:[],projects:[],notes:[],goals:[],transactions:[],reminders:[]}});
function harness(bootstrap,response={status:200,ok:true,json:async()=>({ok:true,version:2})}){
 const elements=new Map(),calls=[],timers=[];
 const element=()=>({className:'',textContent:'',innerHTML:'',remove(){}});
 const document={querySelector(s){if(s==='#toast')return null;if(!elements.has(s))elements.set(s,element());return elements.get(s)},createElement:element,body:{append(){}}};
 const window={__NEXT_BOOTSTRAP__:bootstrap};
 const context={window,document,crypto:require('node:crypto').webcrypto,structuredClone,console,fetch:async(...args)=>{calls.push(args);return response},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout(){}};
 vm.runInNewContext(source.replace(" bind();render();if(isServer)setStatus('','Sincronizado com a nuvem');else saveNow();",''),context);
 return {window,elements,calls,timers};
}
test('invalid bootstrap never exposes mutation bridge',()=>{
 for(const raw of [null,{}, {state:state(),version:0}, {state:{...state(),workspaces:[]},version:1}, {state:{...state(),personal:'broken'},version:1}, {state:{...state(),personal:{notes:[null]}},version:1}]){
  const h=harness(raw);assert.equal(h.window.NolvyaBridge,undefined);assert.match(h.elements.get('#app').innerHTML,/bloqueados/);assert.equal(h.calls.length,0);
 }
});
test('only a confirmed next version reports synchronization',async()=>{
 const h=harness({state:state(),version:1});await h.window.NolvyaBridge.saveNow();assert.equal(h.calls.length,1);assert.equal(h.elements.get('#saveText').textContent,'Sincronizado com a nuvem');
 for(const version of [1,3,'2',null]){
  const h=harness({state:state(),version:1},{status:200,ok:true,json:async()=>({ok:true,version})});await h.window.NolvyaBridge.saveNow();assert.match(h.elements.get('#saveText').textContent,/Não sincronizado/);
 }
});
test('permanent errors retain draft without a GET or retry loop',async()=>{
 for(const status of [401,403,409,413,422]){
  const raw=state(),h=harness({state:raw,version:1},{status,ok:false,json:async()=>({})});
  h.window.NolvyaBridge.state().personal.notes.push({id:'draft-note',content:'unsaved'});
  await h.window.NolvyaBridge.saveNow();await h.window.NolvyaBridge.saveNow();
  h.window.NolvyaBridge.save();assert.equal(h.calls.length,1);assert.equal(h.window.NolvyaBridge.state().personal.notes[0].content,'unsaved');assert.equal(h.elements.get('#savePill').className,'save-pill error');
 }
});
test('a newer edit made during POST stays pending until its acknowledgement',async()=>{
 let resolve;const pending=new Promise(r=>resolve=r);
 const h=harness({state:state(),version:1},{status:200,ok:true,json:()=>pending});
 const save=h.window.NolvyaBridge.saveNow();h.window.NolvyaBridge.state().personal.notes.push({id:'later-note'});resolve({ok:true,version:2});await save;
 assert.equal(h.elements.get('#saveText').textContent,'Novas alterações pendentes...');
});

'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const code=readFileSync('public/assets/deck-pair.js','utf8');
const fingerprint='f'.repeat(64);
const expiry=Math.floor(Date.now()/1000)+200;
const pending={fingerprint,name:'Meu-PC',expiry};
async function load({logged=true,hash='',request=null,result=200}={}){
 const nodes=new Map(), calls=[], routes=[];
 const document={querySelector(id){if(!nodes.has(id))nodes.set(id,{hidden:true,disabled:false,addEventListener(_type,fn){this.click=fn;}});return nodes.get(id);}};
 await vm.runInNewContext(code,{
  window:{NolvyaPair:{csrf:'fixture',authenticated:logged,pending:request}},document,
  location:{pathname:'/deck-pair.php',hash,assign:x=>routes.push(x)},
  history:{replaceState(_state,_name,path){routes.push(path);}},
  URLSearchParams,AbortSignal,FormData,Date,Number,JSON,
  fetch:async(path,options)=>{calls.push({path,options});return new Response(JSON.stringify(result===200?{id:'linked'}:{message:'Servidor indisponível.'}),{status:result,headers:{'Content-Type':'application/json'}});},
 });
 return {nodes,calls,routes,btn:nodes.get('#pair-confirm'),status:nodes.get('#pair-status')};
}
test('QR abre confirmação em vez do painel e não vaza fingerprint na URL', async()=>{
 const x=await load({hash:'#'+new URLSearchParams({deckCompanion:fingerprint,pc:'Meu-PC',expires:expiry})});
 assert.equal(x.nodes.get('#pair-reference').textContent,'FFFFFFFF');
 assert.deepEqual(x.routes,['/deck-pair.php']);
 assert.equal(x.calls.length,0);
 await x.btn.click();
 assert.equal(x.calls[0].path,'/api/deck-companion.php');
 assert.equal(JSON.parse(x.calls[0].options.body).fingerprint,fingerprint);
 assert.match(x.status.textContent,/Vínculo confirmado/);
});
test('login carrega a intenção de volta, com confirmação explícita',async()=>{
 const hash='#'+new URLSearchParams({deckCompanion:fingerprint,pc:'Meu-PC',expires:expiry});
 const first=await load({logged:false,hash});
 assert.equal(first.btn.textContent,'Entrar para continuar');
 await first.btn.click();
 assert.equal(first.calls[0].path,'/deck-pair.php');
 assert.equal(first.calls[0].options.body.get('csrf'),'fixture');
 assert.equal(first.routes.at(-1),'/login.php');
 const after=await load({request:pending});
 assert.equal(after.btn.textContent,'Vincular meu PC');
 assert.equal(after.calls.length,0);
});
test('sem API ou QR vencido, mostra instrução e não confirma o vínculo',async()=>{
 const expired=await load({request:{...pending,expiry:0}});
 assert.equal(expired.btn.hidden,true);
 assert.match(expired.status.textContent,/vencido/);
 const down=await load({request:pending,result:503});
 await down.btn.click();
 assert.equal(down.status.textContent,'Servidor indisponível.');
 assert.equal(down.btn.disabled,false);
});

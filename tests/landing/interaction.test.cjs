'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function renderTemplate(){
  return read('resources/welcome.php')
    .replace(/^<\?php[\s\S]*?\?>/,'')
    .replaceAll('<?php if ($allowRegistration): ?>','').replaceAll('<?php endif; ?>','')
    .replace(/<\?= htmlspecialchars\(\$entryUrl,[\s\S]*?\?>/g,'/register.php')
    .replace(/<\?= htmlspecialchars\(\$entryLabel,[\s\S]*?\?>/g,'Começar gratuitamente')
    .replace(/<\?= \$allowRegistration \? 'Criar minha conta' : 'Entrar no meu universo' \?>/g,'Criar minha conta')
    .replace(/<\?= date\('Y'\) \?>/g,'2026');
}
function setup(saved){
  const dom=new JSDOM(renderTemplate(),{url:'https://nolvya.example/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,d=w.document,errors=[];
  w.addEventListener('error',e=>errors.push(e.message));
  w.matchMedia=q=>({matches:q.includes('pointer: fine'),media:q,addEventListener(){},removeEventListener(){}});
  w.ResizeObserver=class{observe(){} disconnect(){}};
  w.IntersectionObserver=class{observe(){} disconnect(){}};
  w.HTMLElement.prototype.getBoundingClientRect=()=>({left:0,top:0,right:500,bottom:250,width:500,height:250});
  w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{
    get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)
  });
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.confirm=()=>true;
  w.fetch=()=>{throw Error('A demonstração não deve enviar dados.');};
  if(saved)w.localStorage.setItem('nolvya.landing.universe.v1',saved);
  w.eval(read('public/assets/universe-map.js'));
  w.eval(read('public/assets/universe-landing.js'));
  return {dom,w,d,errors,$:id=>d.getElementById(id)};
}
test('rotas e âncoras permanecem disponíveis',()=>{
  const {dom,d}=setup();
  for(const href of ['/login.php','/register.php','/app-preview.html'])assert.ok(d.querySelector('a[href="'+href+'"]'));
  for(const id of ['recursos','experiencia','sobre','planos'])assert.ok(d.getElementById(id));
  dom.window.close();
});
test('criação, conexão, persistência e texto seguro',()=>{
  const {dom,w,d,$,errors}=setup();
  const submit=text=>{$('idea-input').value=text;$('idea-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));};
  submit('<img src=x onerror=alert(1)>');submit('Revisar proposta');submit('Concluir projeto');
  assert.equal(w.NolvyaUniverse.get().nodes.length,3);
  assert.equal(d.querySelectorAll('.map-node img').length,0);
  assert.match(d.querySelector('.map-node').textContent,/<img/);
  assert.equal($('save-universe').hidden,false);
  $('connect-mode').click();
  let nodes=d.querySelectorAll('.map-node');nodes[0].click();
  nodes=d.querySelectorAll('.map-node');nodes[1].click();
  assert.equal(w.NolvyaUniverse.get().edges.length,1);
  const saved=w.localStorage.getItem('nolvya.landing.universe.v1');
  assert.deepEqual(errors,[]);
  dom.window.close();
  const next=setup(saved);
  assert.equal(next.w.NolvyaUniverse.get().nodes.length,3);
  assert.equal(next.w.NolvyaUniverse.get().edges.length,1);
  next.$('clear-map').click();
  assert.equal(next.w.NolvyaUniverse.get().nodes.length,0);
  next.dom.window.close();
});
test('prévia, órbitas, tempo, lente e foco respondem',()=>{
  const {dom,d,$,errors}=setup();
  d.querySelector('[data-suggestion]').click();
  assert.match($('demo-nodes').textContent,/Planejar uma viagem/);
  d.querySelector('[data-demo-tab="projects"]').click();
  assert.equal($('demo-title').textContent,'Projetos');
  d.querySelectorAll('[data-task]').forEach(n=>n.click());
  assert.equal($('goal-percent').textContent,'100%');
  assert.match($('orbit-status').textContent,/Orbit alcançado/);
  d.querySelector('[data-time="2"]').click();
  assert.equal($('time-range').value,'2');
  assert.equal($('time-map').querySelectorAll('circle').length,10);
  const card=d.querySelector('[data-pillar="1"]');card.click();
  assert.equal(card.getAttribute('aria-pressed'),'true');
  $('focus-open').click();assert.equal($('focus-dialog').open,true);
  $('focus-start').click();assert.equal($('focus-start').disabled,true);
  $('focus-close').click();assert.equal($('focus-dialog').open,false);
  assert.deepEqual(errors,[]);dom.window.close();
});

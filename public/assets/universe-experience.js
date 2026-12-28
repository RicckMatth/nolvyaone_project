
const $=id=>document.getElementById(id),cv=$('c'),x=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const COL=['#5b2bff','#00b7a8','#ff2e7e','#ff9d00'],SKY=[[7,10,11],[18,12,24],[9,19,24],[17,12,30],[13,23,15],[9,15,20]],sky=[7,10,11],
DOT=COL.map(c=>{const o=document.createElement('canvas');o.width=o.height=32;const g=o.getContext('2d');g.fillStyle=c;g.beginPath();g.arc(16,16,15,0,7);g.fill();return o}),TAU=Math.PI*2,R=Math.random;
let W,H,S,N,P=[],scene=0,word=null,wordEnd=0,hold=false,mx=0,my=0,ang=0,growth=20;
let ideas=[],hits=[],cur=0,tab=0,selectedKind='Ideia',raf=0;
try{const raw=JSON.parse(localStorage.getItem('nv_planets')||'[]');if(Array.isArray(raw))ideas=raw.slice(-6).map(o=>typeof o==='string'?{n:o,m:[]}:o).filter(o=>o&&typeof o.n==='string').map(o=>({n:o.n.slice(0,28),k:['Projeto','Tarefa','Ideia','Meta'].includes(o.k)?o.k:'Ideia',m:Array.isArray(o.m)?o.m.filter(m=>m&&typeof m.t==='string').slice(0,8).map(m=>({t:m.t.slice(0,40),d:!!m.d})):[],links:Array.isArray(o.links)?o.links.filter(n=>typeof n==='string'):[],pos:o.pos&&Number.isFinite(o.pos.x)&&Number.isFinite(o.pos.y)?{x:Math.max(-.5,Math.min(.5,o.pos.x)),y:Math.max(-.5,Math.min(.5,o.pos.y))}:null}));}catch(e){}
function schedule(){if(!document.hidden&&!raf)raf=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else schedule()});

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const done=o=>o.m.length?o.m.filter(m=>m.d).length/o.m.length:0;
const demo={n:'Exemplo: novo portfólio',m:[{t:'Reunir referências',d:1},{t:'Desenhar a capa',d:0}]};
function ws(){
 const v=$('view'),list=ideas.length?ideas:[demo];v.replaceChildren();
 const row=(a,b,i)=>{const r=el('button','','item');r.append(el('span',a),b);r.onclick=()=>ideas.length?openPlanet(i):$('i').focus();v.append(r)};
 if(tab===0){const all=list.flatMap(o=>o.m);v.append(el('h3',`${list.length} planeta(s), ${all.filter(m=>m.d).length} de ${all.length} tarefas concluídas`))}
 if(tab<2)list.forEach((o,i)=>{const g=el('progress');g.max=1;g.value=done(o);row(o.n,g,i)});
 if(tab===2)list.forEach((o,i)=>row(o.n,el('small',o.m.map(m=>m.t).join(', ')||'Sem conexões ainda'),i));
 if(tab===0){const o=ideas[0]||demo;const box=el('div','','demo-task-list');box.append(el('small',ideas.length?'Tarefas do primeiro nó':'Tarefas de exemplo'));o.m.forEach(m=>{const l=el('label','','plan-step'),c=el('input');c.type='checkbox';c.checked=!!m.d;c.onchange=()=>{m.d=c.checked?1:0;if(ideas.length)save();ws();burst(.6)};l.append(c,el('span',m.t));box.append(l)});v.append(box)}
 if(tab===3)list.forEach((o,i)=>row(`${i+1}. ${o.n}`,el('small',done(o)===1?'Concluído':'Em órbita'),i));
}
function openPlanet(i){
 cur=i;const o=ideas[i];if(!o)return;$('dn').textContent=o.n;$('dp').textContent=o.m.length?`${Math.round(done(o)*100)}% do anel completo`:'Adicione a primeira tarefa.';
 $('moons').replaceChildren(...o.m.map(m=>{const l=el('label','','item'),c=el('input');c.type='checkbox';c.checked=!!m.d;c.style.flex='none';l.append(el('span',m.t),c);c.onchange=()=>{m.d=c.checked?1:0;save();ws();openPlanet(cur);if(done(o)===1){$('d').close();burst(1.2)}};return l}));
 const dest=$('link-to');dest.replaceChildren();ideas.forEach((n,j)=>{if(j!==i&&!o.links?.includes(n.n)){const opt=el('option',n.n);opt.value=String(j);dest.append(opt)}});$('link-form').hidden=!dest.options.length;
 if(!$('d').open)$('d').showModal();
}
$('mf').onsubmit=e=>{e.preventDefault();const t=$('mi').value.trim();if(!t||!ideas[cur]||ideas[cur].m.length>7){$('st').textContent='Cada nó aceita até 8 tarefas.';return};ideas[cur].m.push({t,d:0});$('mi').value='';save();ws();openPlanet(cur)};
$('link-form').onsubmit=e=>{e.preventDefault();const j=Number($('link-to').value);if(!ideas[cur]||!ideas[j]||j===cur)return;ideas[cur].links=[...new Set([...(ideas[cur].links||[]),ideas[j].n])];save();ws();openPlanet(cur)};
$('close').onclick=()=>$('d').close();
$('del').onclick=()=>{const removed=ideas[cur]?.n;ideas.splice(cur,1);ideas.forEach(o=>o.links=(o.links||[]).filter(n=>n!==removed));save();count();$('d').close()};
[...$('tabs').children].forEach((b,i,a)=>b.onclick=()=>{tab=i;a.forEach(q=>q.setAttribute('aria-pressed',q===b));ws()});
const near=e=>e.target.closest('a,button,input,label,form,dialog,details,.panel,header,footer')?null:hits.find(h=>Math.hypot(h.x-e.clientX,h.y-e.clientY)<30);
let drag=null,skipClick=false;
addEventListener('pointerdown',e=>{const h=near(e);if(h&&e.button===0&&e.pointerType==='mouse'){drag={i:h.i,x:e.clientX,y:e.clientY,px:h.x,py:h.y,base:ideas[h.i].pos||{x:0,y:0},moved:false}}});
addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){ideas[drag.i].pos={x:Math.max(-.5,Math.min(.5,drag.base.x+dx/W)),y:Math.max(-.5,Math.min(.5,drag.base.y+dy/H))};schedule()}});
function endDrag(){if(!drag)return;if(drag.moved){save();skipClick=true;setTimeout(()=>skipClick=false,100)}drag=null}
addEventListener('pointerup',endDrag);addEventListener('pointercancel',endDrag);addEventListener('blur',endDrag);
addEventListener('click',e=>{if(skipClick)return;const h=near(e);if(h)openPlanet(h.i)});
document.querySelectorAll('[data-suggestion]').forEach(b=>b.onclick=()=>{$('i').value=b.dataset.suggestion;$('i').focus()});
$('shot').onclick=()=>{const a=el('a');a.download='meu-universo-nolvya.png';a.href=cv.toDataURL('image/png');a.click()};
const chapterNames={inicio:'Início',mente:'Do caos à clareza',workspace:'Workspace',recursos:'Recursos',experiencia:'Como funciona',tempo:'Futuro',planos:'Planos',sobre:'Sobre',portal:'Portal'};
const chapters=[...document.querySelectorAll('section')].map(s=>{const a=el('a');a.href='#'+s.id;a.append(el('span',chapterNames[s.id]||s.id));$('rail').append(a);return[s,a]});
function resize(){
 const d=1;W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);S=Math.min(W,H)*.42;
 const n=W<700?700:1400;if(n!==N){N=n;P=Array.from({length:N},(_,i)=>({x:(R()-.5)*W,y:(R()-.5)*H,z:(R()-.5)*500,vx:0,vy:0,vz:0,a:R(),b:R(),c:R(),k:i%4}))}
}
function target(p,i,t){
 const u=i/N;
 if(scene===0){const y=1-2*u,r=Math.sqrt(1-y*y),q=i*2.39996,w=1+.06*Math.sin(t*2+y*9);return[Math.cos(q)*r*S*w,y*S*w,Math.sin(q)*r*S*w]}
 if(scene===1)return[(p.a-.5)*W*1.3+Math.sin(t+p.c*9)*40,(p.b-.5)*H*1.3+Math.cos(t*1.3+p.a*9)*40,(p.c-.5)*700];
 if(scene===2){const k=p.k,q=p.a*TAU+t*(k%2?.5:-.5),r=S*.3*Math.sqrt(p.b);return[(k-1.5)*Math.min(W*.23,S)+Math.cos(q)*r,Math.sin(q)*r+(k%2?1:-1)*S*.25,(p.c-.5)*90]}
 if(scene===3){const s=.3+growth/100,r=Math.pow(p.a,.7)*S*1.4*s,q=(i%3)*TAU/3+r/S*3.5+p.b*.7+t*.15;return[Math.cos(q)*r,(p.c-.5)*S*.12+Math.sin(q)*r*.42,Math.sin(q)*r]}
 if(scene===4){const k=i%3,r=S*(.45+k*.4),q=p.a*TAU+t*(.5-k*.13);return[Math.cos(q)*r,Math.sin(q)*r*.35+(p.b-.5)*9,Math.sin(q)*r*.7]}
 const z=((p.a+t*.12)%1),q=p.b*TAU+z*3,r=S*(.8+p.c*.25);return[Math.cos(q)*r,Math.sin(q)*r,600-z*1000];
}
function textPoints(s){
 const o=document.createElement('canvas'),g=o.getContext('2d',{willReadFrequently:true});o.width=900;o.height=200;
 g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
 let f=130;do{g.font=`800 ${f}px sans-serif`;f-=4}while(g.measureText(s).width>860&&f>30);
 g.fillText(s,450,100);const d=g.getImageData(0,0,900,200).data,pts=[],k=Math.min(W*.94,980)/900;
 for(let y=0;y<200;y+=3)for(let a=0;a<900;a+=3)if(d[(y*900+a)*4+3]>128)pts.push([(a-450)*k,(y-100)*k]);
 return pts.sort(()=>R()-.5);
}
function burst(f){P.forEach(p=>{const d=Math.hypot(p.x,p.y,p.z)||1,v=(8+R()*22)*f;p.vx+=p.x/d*v;p.vy+=p.y/d*v;p.vz+=p.z/d*v})}
function save(){try{localStorage.setItem('nv_planets',JSON.stringify(ideas))}catch(e){$('st').textContent='Não foi possível salvar neste navegador.'}}
function count(){$('save-universe').hidden=ideas.length<3;ws();const list=$('planet-list');list.replaceChildren(...ideas.map((o,i)=>{const b=el('button',(o.k||'Ideia')+' · '+o.n);b.type='button';b.onclick=()=>openPlanet(i);return b}));schedule();$('st').textContent=ideas.length?`${ideas.length} planeta(s) no seu universo, salvos só neste navegador.`:'Suas ideias ficam só neste navegador.'}
$('f').onsubmit=e=>{
 e.preventDefault();const s=$('i').value.trim();if(!s)return $('i').focus();
 if(ideas.some(o=>o.n===s)){$('st').textContent='Já existe um nó com esse nome.';return}
 const k=$('kind').value;$('i').value='';$('i').blur();word=calm?null:textPoints(s);wordEnd=performance.now()+3200;schedule();
 setTimeout(()=>{word=null;burst(1);ideas.push({n:s,k,m:[],links:[]});ideas=ideas.slice(-6);const names=new Set(ideas.map(o=>o.n));ideas.forEach(o=>o.links=(o.links||[]).filter(n=>names.has(n)));save();count()},calm?0:3200);
};
$('clear').onclick=()=>{if(ideas.length&&!confirm('Limpar os nós deste navegador?'))return;ideas=[];save();count();burst(.5)};
const press=()=>{hold=true;schedule()},release=()=>{if(hold){hold=false;burst(1.4);schedule()}};
const h=$('hold');h.onpointerdown=press;h.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();press()}};h.onkeyup=release;h.onblur=release;
addEventListener('pointerup',release);addEventListener('pointercancel',release);h.oncontextmenu=e=>e.preventDefault();h.style.touchAction='none';
addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!near(e)&&!e.target.closest('a,button,input,label,form,.card,dialog,details,.panel,header,footer'))press()});
addEventListener('pointermove',e=>{mx=e.clientX-W/2;my=e.clientY-H/2});
$('t').oninput=e=>{growth=+e.target.value;$('tl').textContent=growth<35?'Hoje · simulação':growth<70?'1 mês · simulação':'1 ano · simulação';schedule()};
function onScroll(){
 document.body.classList.toggle('compact-header',scrollY>60);
 const chaos=$('mente'),r0=chaos.getBoundingClientRect();
 chaos.style.setProperty('--order',String(Math.max(0,Math.min(1,(H-r0.top)/(H+r0.height*.4)))));
 chapters.forEach(([s,a])=>{const r=s.getBoundingClientRect();a.classList.toggle('on',r.top<H/2&&r.bottom>H/2)});document.querySelectorAll('section').forEach(s=>{const r=s.getBoundingClientRect();if(r.top<H/2&&r.bottom>H/2)scene=Math.max(0,Math.min(5,Number(s.dataset.s)||0))})}
addEventListener('scroll',()=>{onScroll();schedule()},{passive:true});addEventListener('resize',()=>{resize();schedule()});
let shown=-1,last=0,slow=0;
const BLOB=COL.map(c=>{const o=document.createElement('canvas');o.width=o.height=128;const g=o.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,c+'38');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,128,128);return o});
function frame(ms){
 raf=0;if(!calm)schedule();const dt=ms-last;if(dt<13&&!calm)return;last=ms;
 slow=dt>28?slow+1:Math.max(0,slow-1);if(slow>40&&N>400){N=N*.7|0;P.length=N;slow=0}
 const t=calm?0:ms/1000,wide=W>900;
 const ox=W/2+(word?0:scene===0&&wide?W*.22:scene===1&&wide?-W*.1:0);
 const oy=word||wide?H/2:H*.36;
 x.globalCompositeOperation='source-over';x.globalAlpha=1;
 sky.forEach((v,i)=>sky[i]=v+(SKY[scene][i]-v)*(calm?1:.07));
 if(shown!==scene){shown=scene;document.documentElement.style.setProperty('--bg',`rgb(${SKY[scene]})`)}
 x.fillStyle=`rgb(${sky.map(Math.round)})`;x.fillRect(0,0,W,H);
 BLOB.forEach((b,i)=>{const r=Math.max(W,H)*.38;x.drawImage(b,W*(.5+.48*Math.sin(t*.13+i*1.7+scene))-r,H*(.5+.46*Math.cos(t*.11+i*2.3+scene))-r,r*2,r*2)});
 ang+=((word||scene===1||scene===2?0:scene===5?0:mx/W*.9+Math.sin(t*.2)*.35)-ang)*.05;
 const co=Math.cos(ang),si=Math.sin(ang);
 P.forEach((p,i)=>{
  let g;
  if(hold){const q=p.a*TAU+t*6,r=18+p.b*70;g=[mx+W/2-ox+Math.cos(q)*r,my+H/2-oy+Math.sin(q)*r*.4,0]}
  else if(word){const w=word[i];g=w?[w[0],w[1],0]:[(p.a-.5)*W*1.4,(p.b-.5)*H*1.4,300]}
  else g=target(p,i,t);
  if(calm){p.x=g[0];p.y=g[1];p.z=g[2]}else{
   p.vx=(p.vx+(g[0]-p.x)*.012)*.86;p.vy=(p.vy+(g[1]-p.y)*.012)*.86;p.vz=(p.vz+(g[2]-p.z)*.012)*.86;
   p.x+=p.vx;p.y+=p.vy;p.z+=p.vz}
  const X=p.x*co-p.z*si,Z=p.x*si+p.z*co,f=700/Math.max(120,700+Z),sz=(word?5:3+p.c*p.c*(i%23?5:22))*f;
  x.globalAlpha=Math.min(1,f*(word&&!word[i]?.2:.75));x.drawImage(DOT[p.k],ox+X*f-sz/2,oy+p.y*f-sz/2,sz,sz);
 });
 x.globalCompositeOperation='source-over';x.globalAlpha=1;hits=[];
 if(!word&&scene===0){
  const pts=ideas.map((s,i)=>{const q=t*.25+i*TAU/ideas.length,z=Math.sin(q);return{s,i,z,x:Math.max(40,Math.min(W-40,ox+Math.cos(q)*S*1.25+(s.pos?.x||0)*W)),y:Math.max(70,Math.min(H-40,oy+z*S*.45+Math.cos(q)*S*.3+(s.pos?.y||0)*H))}});
  x.strokeStyle='#c084fc90';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));if(pts.length>2)x.closePath();x.stroke();
  pts.forEach(p=>(p.s.links||[]).forEach(n=>{const q=pts.find(z=>z.s.n===n);if(q){x.beginPath();x.moveTo(p.x,p.y);x.lineTo(q.x,q.y);x.stroke()}}));
  x.font='600 13px sans-serif';x.textAlign='center';
  hits=pts;pts.forEach(p=>{const o=p.s,c=COL[(['Projeto','Tarefa','Ideia','Meta'].indexOf(o.k)+4)%4];x.strokeStyle=c;x.lineWidth=3;x.beginPath();x.arc(p.x,p.y,19,-TAU/4,-TAU/4+TAU*done(o));x.stroke();x.lineWidth=1;o.m.forEach((m,j)=>{const q=t*1.2+j*TAU/o.m.length;x.fillStyle=m.d?c:'#9aa6ad';x.beginPath();x.arc(p.x+Math.cos(q)*27,p.y+Math.sin(q)*14,3,0,TAU);x.fill()});x.fillStyle=c;x.beginPath();x.arc(p.x,p.y,10+p.z*3,0,TAU);x.fill();x.shadowBlur=0;x.fillStyle='#fff';x.beginPath();x.arc(p.x-4,p.y-4,3,0,TAU);x.fill();x.fillStyle='#f4f7f5';x.fillText(o.n,p.x,p.y+40)});
 }
}
let moved=0;const heads=document.querySelectorAll('h1,h2');
if(!calm)addEventListener('pointermove',e=>{if(e.timeStamp-moved<80)return;moved=e.timeStamp;heads.forEach(n=>{const r=n.getBoundingClientRect();if(r.bottom>0&&r.top<H){n.style.setProperty('--dx',(e.clientX/W-.5)*16);n.style.setProperty('--dy',(e.clientY/H-.5)*12)}})});
resize();onScroll();count();schedule();


// Focus and plan demonstrations stay in this browser and never change an account.
const focusDialog=$('focus-dialog');let focusTimer=null,focusEnd=0;
function stopFocus(){clearInterval(focusTimer);focusTimer=null;document.body.classList.remove('focus-active');if(focusDialog.open)focusDialog.close();$('focus-run').disabled=false;$('focus-ring').textContent='60 s';$('focus-ring').style.setProperty('--focus-pct','0%')}
$('focus-start').onclick=()=>{const n=$('focus-node');n.replaceChildren();(ideas.length?ideas.map(o=>o.n):['Exemplo: organizar a semana']).forEach(v=>{const opt=el('option',v);opt.value=v;n.append(opt)});focusDialog.showModal()};
$('focus-run').onclick=()=>{if(focusTimer)return;focusEnd=Date.now()+60000;document.body.classList.add('focus-active');$('focus-run').disabled=true;
 const tick=()=>{const left=Math.max(0,Math.ceil((focusEnd-Date.now())/1000));$('focus-ring').textContent=left?$('focus-node').value+' · '+left+' s':'Minuto concluído';$('focus-ring').style.setProperty('--focus-pct',((60-left)/60*100)+'%');if(!left){clearInterval(focusTimer);focusTimer=null;$('focus-run').disabled=false}};tick();focusTimer=setInterval(tick,250)};
$('focus-stop').onclick=stopFocus;focusDialog.addEventListener('cancel',e=>{e.preventDefault();stopFocus()});
const planSteps=['Criar uma ideia','Adicionar uma tarefa','Concluir a tarefa'];
planSteps.forEach((label,i)=>{const wrap=el('label','','plan-step'),check=el('input');check.type='checkbox';check.onchange=()=>{const n=[...$('plan-steps').querySelectorAll('input')].filter(x=>x.checked).length;$('probe').textContent=n===3?'Orbit · demonstração concluída':'Explorer · '+n+' de 3 etapas';$('probe').style.setProperty('--probe',n/3*100+'%')};wrap.append(check,el('span',label));$('plan-steps').append(wrap)});
document.querySelectorAll('.pillar-grid .card').forEach((card,i)=>{card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-pressed','false');const activate=()=>{const on=card.getAttribute('aria-pressed')!=='true';document.querySelectorAll('.pillar-grid .card').forEach(c=>c.setAttribute('aria-pressed','false'));card.setAttribute('aria-pressed',String(on));document.querySelector('.pillar-grid').dataset.selected=on?String(i):''};card.onclick=activate;card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}}});

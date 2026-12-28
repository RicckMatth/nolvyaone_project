(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const all=s=>Array.from(document.querySelectorAll(s));
  const svgNS='http://www.w3.org/2000/svg';
  const svgEl=(tag,attrs={})=>{
    const el=document.createElementNS(svgNS,tag);
    Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));
    return el;
  };
  const textEl=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const api=window.NolvyaUniverse;
  const header=$('site-header'), menu=document.querySelector('.mobile-menu');
  menu?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.open=false;}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.open){menu.open=false;menu.querySelector('summary').focus();}});

  const install=$('install-app'),pwa=window.NolvyaInstall;
  function updateInstall(){install.hidden=!pwa?.state().available;}
  if(pwa){
    addEventListener('nolvya-install-change',updateInstall);updateInstall();
    install.addEventListener('click',()=>pwa.install().then(updateInstall));
  }
  if(!reduced.matches&&matchMedia('(pointer: fine)').matches){
    all('.hero-actions .button-primary,.header-register').forEach(b=>{
      b.addEventListener('pointermove',e=>{
        const r=b.getBoundingClientRect();
        b.style.setProperty('--mx',((e.clientX-r.left-r.width/2)*.045)+'px');
        b.style.setProperty('--my',((e.clientY-r.top-r.height/2)*.09)+'px');
      });
      b.addEventListener('pointerleave',()=>{b.style.removeProperty('--mx');b.style.removeProperty('--my');});
    });
  }
  const details={
    overview:['Visão geral','Uma visão conjunta das prioridades, dos projetos e da meta do exemplo.'],
    projects:['Projetos','Lançamento do portfólio · organizar entregas, tarefas e prazos.'],
    knowledge:['Conhecimento','Ideias e referências conectadas ao projeto do exemplo.'],
    timeline:['Linha do tempo','Hoje · definir o objetivo. Próximo passo · revisar o projeto.']
  };
  let tab='overview';
  const tabs=all('[data-demo-tab]'),tasks=all('[data-task]');
  function renderDemo(){
    const [title,description]=details[tab];
    $('demo-title').textContent=title;
    $('demo-detail').replaceChildren(textEl('p',description));
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.demoTab===tab)));
    const nodes=api?.get().nodes||[],list=$('demo-nodes');
    list.replaceChildren();
    if(!nodes.length)list.append(textEl('li','Crie um nó no mapa acima para vê-lo aqui.'));
    nodes.forEach(n=>list.append(textEl('li',(api.kinds[n.kind]||'Nó')+' · '+n.text)));
  }
  tabs.forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.demoTab;renderDemo();}));
  function updateTasks(pulse=false){
    const count=tasks.filter(t=>t.checked).length,percent=Math.round(count/tasks.length*100);
    $('goal-ring').style.strokeDashoffset=String(100-percent);
    $('goal-percent').textContent=percent+'%';
    const probe=$('orbit-probe');
    probe.style.top=(32-count*4.8)+'%';
    probe.classList.toggle('orbit-unlocked',count===tasks.length);
    $('orbit-status').textContent=count===tasks.length
      ?'Orbit alcançado na simulação. Nenhum benefício real foi concedido.'
      :count+' de '+tasks.length+' tarefas concluídas no exemplo.';
    if(pulse&&!reduced.matches){
      const goal=document.querySelector('.demo-goal');
      goal.classList.remove('goal-pulse');void goal.offsetWidth;goal.classList.add('goal-pulse');
      setTimeout(()=>goal.classList.remove('goal-pulse'),850);
    }
  }
  tasks.forEach(t=>t.addEventListener('change',()=>updateTasks(true)));
  api?.subscribe(renderDemo);renderDemo();updateTasks();

  const field=$('pillar-field'),cards=all('[data-pillar]'),lens=field.querySelector('.lens-lines');
  let pinned=-1;
  function lensGeometry(){
    const r=field.getBoundingClientRect();
    if(!r.width||!r.height)return;
    lens.setAttribute('viewBox','0 0 '+r.width+' '+r.height);
    const points=cards.map(c=>{const b=c.getBoundingClientRect();return [b.left-r.left+b.width/2,b.top-r.top+b.height/2];});
    lens.replaceChildren();
    [[0,1],[1,2],[2,3],[0,3]].forEach(([a,b])=>{
      const p=points[a],q=points[b];lens.append(svgEl('path',{d:'M'+p.join(' ')+' L'+q.join(' ')}));
    });
  }
  function reveal(x,y,on=true){
    field.style.setProperty('--lens-x',x+'px');field.style.setProperty('--lens-y',y+'px');
    field.classList.toggle('lens-on',on);
  }
  function revealCard(i){
    const r=field.getBoundingClientRect(),b=cards[i].getBoundingClientRect();
    reveal(b.left-r.left+b.width/2,b.top-r.top+b.height/2);
  }
  field.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const r=field.getBoundingClientRect();reveal(e.clientX-r.left,e.clientY-r.top);
  });
  field.addEventListener('pointerleave',()=>{if(pinned>=0)revealCard(pinned);else field.classList.remove('lens-on');});
  cards.forEach((c,i)=>{
    c.addEventListener('focus',()=>revealCard(i));
    c.addEventListener('blur',()=>{if(pinned>=0)revealCard(pinned);else field.classList.remove('lens-on');});
    c.addEventListener('click',()=>{
      pinned=pinned===i?-1:i;
      cards.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===pinned)));
      if(pinned>=0)revealCard(pinned);else field.classList.remove('lens-on');
    });
  });
  if('ResizeObserver' in window)new ResizeObserver(lensGeometry).observe(field);
  else addEventListener('resize',lensGeometry);
  lensGeometry();

  const timeMap=$('time-map'),range=$('time-range'),ticks=all('[data-time]');
  const positions=[[180,100],[90,62],[264,57],[105,145],[250,150],[42,104],[310,103],[181,32],[179,172]];
  const links=[[0,1],[0,2],[0,3],[0,4],[1,5],[2,6],[1,7],[3,8],[4,8],[2,7],[5,3]];
  const labels=['Hoje · ponto de partida','1 mês · novas relações no exemplo','1 ano · constelação ampliada e metas concluídas no exemplo'];
  function renderTime(){
    const period=Number(range.value),count=[3,6,9][period];
    timeMap.replaceChildren();
    links.filter(([a,b])=>a<count&&b<count).forEach(([a,b])=>{
      const [x1,y1]=positions[a],[x2,y2]=positions[b];
      timeMap.append(svgEl('line',{x1,y1,x2,y2,stroke:'#70dfa1','stroke-opacity':'.55','stroke-width':1.3}));
    });
    positions.slice(0,count).forEach(([cx,cy],i)=>{
      timeMap.append(svgEl('circle',{cx,cy,r:i===0?13:8,fill:'#173c26',stroke:i%3===1?'#79baff':i%3===2?'#f0c66e':'#a0f8c9','stroke-width':2}));
      if(i===0)timeMap.append(svgEl('circle',{cx,cy,r:22,fill:'none',stroke:'#00ef88','stroke-opacity':'.35'}));
      if(period===2&&[3,8].includes(i)){
        timeMap.append(svgEl('path',{d:'M'+(cx-4)+' '+cy+' l3 3 6 -7',fill:'none',stroke:'#d7ffe5','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'}));
      }
    });
    ticks.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.time)===period)));
    $('time-status').textContent=labels[period];range.setAttribute('aria-valuetext',['Hoje','1 mês','1 ano'][period]);
  }
  range.addEventListener('input',renderTime);
  ticks.forEach(b=>b.addEventListener('click',()=>{range.value=b.dataset.time;renderTime();}));
  renderTime();

  const portal=$('portal-map'),art=$('portal-art');
  const samples=[[36,62],[78,28],[100,110],[226,31],[284,75],[220,124]];
  function renderPortal(){
    const data=api?.get()||{nodes:[],edges:[]};
    const points=data.nodes.length?data.nodes.map(n=>({id:n.id,x:16+n.x*2.88,y:8+n.y*1.34,color:api.colors[n.kind]}))
      :samples.map(([x,y],i)=>({id:String(i),x,y,color:['#65e6ad','#79baff','#c5a0ff','#f0c66e'][i%4]}));
    const links=data.nodes.length?data.edges:points.slice(1).map(p=>[points[0].id,p.id]);
    portal.replaceChildren();
    links.forEach(([a,b])=>{
      const p=points.find(n=>n.id===a),q=points.find(n=>n.id===b);if(!p||!q)return;
      portal.append(svgEl('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:'#79eaaa','stroke-opacity':'.35','stroke-width':1}));
    });
    points.forEach(p=>{
      const g=svgEl('g',{class:'portal-point'});
      g.style.setProperty('--dx',(160-p.x)+'px');g.style.setProperty('--dy',(75-p.y)+'px');
      g.append(svgEl('circle',{cx:p.x,cy:p.y,r:4,fill:p.color}));portal.append(g);
    });
  }
  api?.subscribe(renderPortal);renderPortal();
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    art.classList.toggle('converge',entries[0].isIntersecting&&!reduced.matches);
  },{threshold:.55}).observe(art);

  const dialog=$('focus-dialog'),select=$('focus-node'),start=$('focus-start');
  let timer=0,deadline=0,opener=null;
  function resetFocus(){
    clearInterval(timer);timer=0;deadline=0;
    $('focus-seconds').textContent='60';$('focus-progress').style.strokeDashoffset='0';
    start.disabled=false;start.textContent='Iniciar 60 segundos';select.disabled=false;
    $('focus-status').textContent='Pressione Esc para sair.';
  }
  function openFocus(e){
    opener=e.currentTarget;resetFocus();select.replaceChildren();
    const nodes=api?.get().nodes||[];
    (nodes.length?nodes:[{text:'Organizar a próxima ideia'}]).forEach(n=>{
      const option=textEl('option',n.text);select.append(option);
    });
    $('focus-name').textContent=select.value;
    dialog.showModal();document.body.classList.add('focus-active');
  }
  [$('focus-open'),$('focus-shortcut')].forEach(b=>b.addEventListener('click',openFocus));
  $('focus-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    resetFocus();document.body.classList.remove('focus-active');opener?.focus();
  });
  select.addEventListener('change',()=>{$('focus-name').textContent=select.value;});
  start.addEventListener('click',()=>{
    if(timer)return;
    deadline=Date.now()+60000;select.disabled=true;start.disabled=true;start.textContent='Foco em andamento';
    $('focus-status').textContent='Foco iniciado. Você pode sair a qualquer momento.';
    const tick=()=>{
      const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      $('focus-seconds').textContent=String(left);
      $('focus-progress').style.strokeDashoffset=String(100-left/60*100);
      if(!left){
        clearInterval(timer);timer=0;select.disabled=false;start.disabled=false;start.textContent='Iniciar novamente';
        $('focus-status').textContent='Minuto concluído.';
      }
    };
    timer=setInterval(tick,250);tick();
  });

  const track=$('chaos-track'),scene=$('chaos-scene'),notes=all('.chaos-note'),board=scene.querySelector('.chaos-board');
  const starts=[[15,20,-8],[76,20,7],[23,78,5],[79,78,-5]],ends=[[39,36,0],[61,48,0],[39,62,0],[61,75,0]];
  let trackVisible=true,scheduled=false;
  function chaos(){
    if(reduced.matches){
      notes.forEach((n,i)=>{n.style.left=ends[i][0]+'%';n.style.top=ends[i][1]+'%';n.style.transform='translate(-50%,-50%)';});
      board.style.opacity='1';return;
    }
    const rect=track.getBoundingClientRect(),height=scene.offsetHeight;
    const t=Math.max(0,Math.min(1,(85-rect.top)/Math.max(1,rect.height-height)));
    const p=t*t*(3-2*t);
    notes.forEach((n,i)=>{
      const a=starts[i],b=ends[i];
      n.style.left=(a[0]+(b[0]-a[0])*p)+'%';n.style.top=(a[1]+(b[1]-a[1])*p)+'%';
      n.style.transform='translate(-50%,-50%) rotate('+(a[2]*(1-p))+'deg)';
    });
    board.style.opacity=String(.3+.7*p);
  }
  function updateScroll(){
    scheduled=false;
    header.classList.toggle('compact',scrollY>35);
    $('focus-shortcut').classList.toggle('show',scrollY>500);
    if(trackVisible&&!document.hidden)chaos();
  }
  function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(updateScroll);}}
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    trackVisible=entries[0].isIntersecting;if(trackVisible)queue();
  }).observe(track);
  document.documentElement.classList.add('landing-ready');
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
  reduced.addEventListener?.('change',queue);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue();});
  queue();
})();

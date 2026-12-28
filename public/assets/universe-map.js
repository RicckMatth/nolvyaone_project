(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('map-stage'), canvas = $('map-canvas'), layer = $('map-nodes');
  if (!stage || !canvas || !layer) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const key = 'nolvya.landing.universe.v1';
  const kinds = {project:'Projeto',task:'Tarefa',idea:'Ideia',goal:'Meta'};
  const colors = {project:'#65e6ad',task:'#79baff',idea:'#c5a0ff',goal:'#f0c66e'};
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const empty = () => ({nodes:[], edges:[]});
  const listeners = new Set();
  let state = empty(), connecting = false, first = null, drag = null, connectDrag = null, suppressClick = false;
  let width = 0, height = 0, animation = null, frame = 0, visible = true;
  let storageAvailable = true;
  const status = text => { $('lab-status').textContent = text; };
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || 'null');
      if (!raw || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) return;
      const ids = new Set();
      const nodes = raw.nodes.slice(0,12).filter(n => {
        if (!n || typeof n.id !== 'string' || !/^[a-z0-9-]{1,50}$/.test(n.id) ||
            ids.has(n.id) || typeof n.text !== 'string' || !n.text.trim() ||
            !Object.hasOwn(kinds,n.kind) || !Number.isFinite(n.x) || !Number.isFinite(n.y)) return false;
        ids.add(n.id); return true;
      }).map(n => ({id:n.id,text:n.text.trim().slice(0,80),kind:n.kind,x:clamp(n.x,12,88),y:clamp(n.y,15,83)}));
      const seen = new Set();
      const edges = raw.edges.slice(0,66).filter(e => {
        if (!Array.isArray(e) || e.length !== 2 || !ids.has(e[0]) || !ids.has(e[1]) || e[0] === e[1]) return false;
        const id = [...e].sort().join(':'); if (seen.has(id)) return false; seen.add(id); return true;
      });
      state = {nodes,edges};
    } catch { storageAvailable = false; }
  }
  function persist() {
    try { localStorage.setItem(key,JSON.stringify(state)); storageAvailable = true; }
    catch { storageAvailable = false; status('O navegador não permitiu salvar este mapa. Ele ficará apenas nesta visita.'); }
  }
  const point = n => ({x:n.x * width / 100, y:n.y * height / 100});
  function draw(now = performance.now()) {
    if (!ctx || !width || !height) return;
    ctx.clearRect(0,0,width,height);
    for (const [a,b] of state.edges) {
      const na = state.nodes.find(n => n.id === a), nb = state.nodes.find(n => n.id === b);
      if (!na || !nb) continue;
      const p=point(na), q=point(nb);
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
      ctx.strokeStyle='rgba(135,239,174,.55)';ctx.lineWidth=1.25;ctx.stroke();
    }
    if (connectDrag) {
      const n=state.nodes.find(item=>item.id===connectDrag.id);
      if(n){const p=point(n);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(connectDrag.x,connectDrag.y);
        ctx.strokeStyle='#a0f8c9';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);}
    }
    if (animation && visible && !document.hidden && !reduced.matches) {
      const t = clamp((now-animation.start)/720,0,1), eased=1-Math.pow(1-t,3);
      const p = point(animation.node);
      ctx.font='12px ui-monospace, monospace';ctx.textAlign='center';
      const chars = Array.from(animation.text).slice(0,60);
      chars.forEach((c,i) => {
        const startX=width/2+(i-(chars.length-1)/2)*6;
        const x=startX+(p.x-startX)*eased;
        const y=height-12+(p.y-height+12)*eased-Math.sin(t*Math.PI)*(12+(i%5)*5);
        ctx.globalAlpha=1-t*.85;ctx.fillStyle=colors[animation.node.kind];ctx.fillText(c,x,y);
      });
      ctx.globalAlpha=1;
      if (t < 1) { frame=requestAnimationFrame(draw); return; }
    }
    animation=null;frame=0;
  }
  function resize() {
    const rect=stage.getBoundingClientRect(), dpr=Math.min(devicePixelRatio || 1,2);
    width=rect.width;height=rect.height;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    if (ctx) ctx.setTransform(dpr,0,0,dpr,0,0);
    draw();
  }
  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame=0;animation=null;draw();
  }
  function make(tag,text) {
    const e=document.createElement(tag); if (text !== undefined) e.textContent=text; return e;
  }
  function connect(id) {
    if (!connecting) return;
    if (!first) { first=id; status('Agora escolha o segundo nó.'); }
    else if (first === id) { first=null; status('Seleção cancelada. Escolha o primeiro nó.'); }
    else {
      const exists=state.edges.some(e => e.includes(first) && e.includes(id));
      if (!exists) { state.edges.push([first,id]); persist(); }
      first=null;connecting=false;
      status(exists?'Esses nós já estão conectados.':'Conexão criada.');
    }
    render(); focusNode(id);
  }
  function focusNode(id) { layer.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true}); }
  function remove(id) {
    state.nodes=state.nodes.filter(n=>n.id!==id);
    state.edges=state.edges.filter(e=>!e.includes(id));
    if (first===id) first=null;
    persist();render();status('Nó removido.');
  }
  function moveElement(el,n) { el.style.left=n.x+'%';el.style.top=n.y+'%'; }
  function bindNode(el,n) {
    el.addEventListener('click',() => {
      if (suppressClick) { suppressClick=false;return; }
      if (connecting) connect(n.id);
      else status(kinds[n.kind]+': '+n.text+'. Use Conectar nós para criar uma ligação.');
    });
    el.addEventListener('keydown',e => {
      const delta={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];
      if (!delta || connecting) return;
      e.preventDefault();n.x=clamp(n.x+delta[0],12,88);n.y=clamp(n.y+delta[1],15,83);
      moveElement(el,n);draw();persist();status('Posição atualizada.');
    });
    el.addEventListener('pointerdown',e => {
      if (!fine.matches || e.pointerType === 'touch' || e.button!==0) return;
      if(connecting){
        connectDrag={id:n.id,x:0,y:0,startX:e.clientX,startY:e.clientY,moved:false};
        el.setPointerCapture(e.pointerId);return;
      }
      drag={id:n.id, startX:e.clientX,startY:e.clientY,x:n.x,y:n.y,moved:false};
      suppressClick=false;el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e => {
      if(connectDrag&&connectDrag.id===n.id){
        const r=stage.getBoundingClientRect();
        if(Math.hypot(e.clientX-connectDrag.startX,e.clientY-connectDrag.startY)>4)connectDrag.moved=true;
        if(connectDrag.moved){connectDrag.x=e.clientX-r.left;connectDrag.y=e.clientY-r.top;draw();}
        return;
      }
      if (!drag || drag.id!==n.id) return;
      const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
      if (Math.hypot(dx,dy)>4) drag.moved=true;
      if (!drag.moved) return;
      n.x=clamp(drag.x+dx/width*100,12,88);n.y=clamp(drag.y+dy/height*100,15,83);
      moveElement(el,n);draw();
    });
    const end=e => {
      if(connectDrag&&connectDrag.id===n.id){
        const moved=connectDrag.moved;connectDrag=null;draw();
        if(moved&&e.type==='pointerup'){
          const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.map-node')?.dataset.id;
          if(target&&target!==n.id){first=n.id;connect(target);}
          else status('Solte a linha sobre outro nó ou selecione dois nós.');
          suppressClick=true;setTimeout(()=>{suppressClick=false;},100);
        }
        return;
      }
      if (!drag || drag.id!==n.id) return;
      suppressClick=drag.moved; if (drag.moved) persist(); drag=null;
      setTimeout(()=>{suppressClick=false;},100);
    };
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  }
  function render() {
    layer.replaceChildren();
    $('map-empty').hidden=state.nodes.length>0;
    $('node-count').textContent=state.nodes.length+' '+(state.nodes.length===1?'nó':'nós');
    $('save-universe').hidden=state.nodes.length<3;
    $('connect-mode').setAttribute('aria-pressed',String(connecting));
    $('connect-mode').textContent=connecting?'Cancelar conexão':'Conectar nós';
    $('connect-mode').disabled=state.nodes.length<2 && !connecting;
    $('clear-map').disabled=state.nodes.length===0;
    const list=$('accessible-nodes');list.replaceChildren();
    for (const n of state.nodes) {
      const el=make('button');el.type='button';el.className='map-node'+(first===n.id?' selected':'');
      el.dataset.id=n.id;el.dataset.kind=n.kind;
      el.setAttribute('aria-label',kinds[n.kind]+': '+n.text+(first===n.id?', primeiro nó selecionado':''));
      const dot=make('span');dot.className='node-dot';dot.setAttribute('aria-hidden','true');
      const label=make('span',n.text);label.className='node-label';
      el.append(dot,label);moveElement(el,n);bindNode(el,n);layer.append(el);
      const li=make('li');li.append(make('span',kinds[n.kind]+': '+n.text+' '));
      const pick=make('button',connecting?'Selecionar':'Conectar');pick.type='button';pick.className='text-button';
      pick.onclick=()=>{if(!connecting){connecting=true;first=n.id;status('Agora escolha o segundo nó.');render();focusNode(n.id);}else connect(n.id);};
      const del=make('button','Remover');del.type='button';del.className='text-button';del.onclick=()=>remove(n.id);
      li.append(pick,del);list.append(li);
    }
    for (const [a,b] of state.edges) {
      const na=state.nodes.find(n=>n.id===a),nb=state.nodes.find(n=>n.id===b);
      if (!na||!nb) continue;
      const li=make('li',na.text+' ↔ '+nb.text+' ');
      const del=make('button','Desconectar');del.type='button';del.className='text-button';
      del.onclick=()=>{state.edges=state.edges.filter(e=>!(e.includes(a)&&e.includes(b)));persist();render();status('Conexão removida.');};
      li.append(del);list.append(li);
    }
    draw();listeners.forEach(fn=>fn(state));
  }
  function add(text,kind) {
    text=text.trim().slice(0,80);
    if (!text || !Object.hasOwn(kinds,kind)) return false;
    if (state.nodes.length>=12) { status('O mapa comporta até 12 nós. Remova um nó na lista ou limpe o mapa.');return false; }
    const positions=[[25,33],[72,35],[50,73],[23,70],[82,68],[48,22],[15,49],[62,52],[85,24],[38,47],[68,78],[35,78]];
    const [x,y]=positions[state.nodes.length];
    const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
    const n={id,text,kind,x,y};state.nodes.push(n);
    if (state.nodes.length===3) {
      // The first three nodes form a constellation without replacing existing links.
      [[25,33],[72,35],[50,73]].forEach(([px,py],i)=>{state.nodes[i].x=px;state.nodes[i].y=py;});
    }
    persist();render();
    stopAnimation();
    if (visible&&!document.hidden&&!reduced.matches) {
      animation={node:n,text,start:performance.now()};frame=requestAnimationFrame(draw);
    }
    status(state.nodes.length===3?'Constelação organizada. Conecte dois nós para relacioná-los.':'Nó adicionado ao mapa.');
    return true;
  }
  $('idea-form').addEventListener('submit',e=>{
    e.preventDefault();const input=$('idea-input'),kind=document.querySelector('input[name="node-type"]:checked')?.value;
    if (!input.value.trim()) {status('Digite uma ideia ou escolha uma sugestão.');input.focus();return;}
    if(add(input.value,kind)){input.value='';input.focus();}
  });
  document.querySelectorAll('[data-suggestion]').forEach(b=>b.addEventListener('click',()=>{
    const radio=document.querySelector('input[name="node-type"][value="'+b.dataset.type+'"]');
    if (radio) radio.checked=true;
    if(add(b.dataset.suggestion,b.dataset.type)) $('idea-input').focus();
  }));
  $('connect-mode').addEventListener('click',()=>{
    connecting=!connecting;first=null;render();
    status(connecting?'Escolha dois nós para conectá-los.':'Conexão cancelada.');
  });
  $('clear-map').addEventListener('click',()=>{
    if (!state.nodes.length) return;
    if (!confirm('Limpar todos os nós e conexões deste navegador?')) return;
    state=empty();connecting=false;first=null;stopAnimation();persist();render();status('Mapa limpo.');
  });
  load();render();resize();$('idea-form').removeAttribute('inert');
  if (!storageAvailable) status('O armazenamento local não está disponível. O mapa dura apenas nesta visita.');
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  else addEventListener('resize',resize);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;if(!visible)stopAnimation();
  }).observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAnimation();});
  reduced.addEventListener?.('change',()=>{if(reduced.matches)stopAnimation();});
  window.NolvyaUniverse={get:()=>({nodes:state.nodes.map(n=>({...n})),edges:state.edges.map(e=>[...e])}),
    subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},kinds,colors};
})();

/* Nolvya One — Galáxias Vivas.
 * Adaptado do HTML Galaxias_Vivas.html fornecido pelo usuário.
 * Canvas isolado por componente; nunca cobre o mapa de entidades ou consome cliques.
 */
(() => {
  'use strict';
  if (!window.__NOLVYA_BOOTSTRAP__) return;

  const TAU = Math.PI * 2;
  const KEY = {
    theme: 'nolvya:galaxy',
    motion: 'nolvya:motion',
    quality: 'nolvya:galaxy-quality',
    interaction: 'nolvya:galaxy-interaction',
    speed: 'nolvya:galaxy-speed',
    glow: 'nolvya:galaxy-glow'
  };
  const PALETTES = {
    violet: ['164,127,255', '102,162,255', '238,169,255', '225,221,255', '255,218,174'],
    blue: ['61,183,255', '88,238,231', '121,143,255', '213,246,255', '212,233,255'],
    gold: ['247,157,69', '255,200,119', '223,123,139', '255,239,199', '255,249,227'],
    aurora: ['89,212,179', '53,163,251', '136,143,255', '212,247,245', '245,236,218'],
    solar: ['247,157,69', '255,200,119', '223,123,139', '255,239,199', '255,249,227'],
    midnight: ['51,112,244', '92,164,241', '156,121,236', '206,222,255', '235,222,255'],
    emerald: ['60,227,169', '48,170,201', '112,247,196', '221,255,241', '255,235,196']
  };
  const PALETTE_LABELS = [
    ['violet', 'Nebulosa violeta'],
    ['blue', 'Aurora azul'],
    ['gold', 'Poeira dourada'],
    ['aurora', 'Verde aurora Nolvya'],
    ['midnight', 'Azul profundo'],
    ['emerald', 'Esmeralda estelar']
  ];
  const defaults = {theme: 'violet', motion: true, quality: 'auto', interaction: true, speed: 1, glow: 1};
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces = new Map();
  let prefs = {...defaults}, sprites = [], raf = 0, frameTime = 0, clock = 0, queued = false;

  const safelyRead = key => {try {return localStorage.getItem(key);} catch {return null;}};
  const safelyWrite = (key, value) => {try {localStorage.setItem(key, value);} catch {}};
  const bounded = (n, min, max) => Math.max(min, Math.min(max, n));
  const deviceLight = () => innerWidth < 650 || navigator.connection?.saveData ||
    (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  function loadPrefs() {
    const theme = safelyRead(KEY.theme);
    const quality = safelyRead(KEY.quality);
    const speed = Number(safelyRead(KEY.speed));
    const glow = Number(safelyRead(KEY.glow));
    prefs = {
      theme: Object.hasOwn(PALETTES, theme) ? theme : defaults.theme,
      motion: safelyRead(KEY.motion) !== 'off',
      quality: ['auto', 'economy', 'balanced', 'ultra'].includes(quality) ? quality : 'auto',
      interaction: safelyRead(KEY.interaction) !== 'off',
      speed: Number.isFinite(speed) && speed >= .2 && speed <= 2 ? speed : 1,
      glow: Number.isFinite(glow) && glow >= .4 && glow <= 1.6 ? glow : 1
    };
  }
  function reduced() {
    return media.matches || document.body.classList.contains('reduce-motion');
  }
  function moving() {return prefs.motion && !reduced() && !document.hidden;}
  function qFactor() {
    if (prefs.quality === 'economy') return .35;
    if (prefs.quality === 'balanced') return .7;
    if (prefs.quality === 'ultra') return deviceLight() ? .8 : 1.2;
    return deviceLight() ? .38 : .85;
  }
  function makeSprites() {
    sprites = PALETTES[prefs.theme].map(rgb => {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const g = c.getContext('2d');
      if (!g) return c;
      const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
      grad.addColorStop(0, 'rgba(' + rgb + ',1)');
      grad.addColorStop(.07, 'rgba(' + rgb + ',.95)');
      grad.addColorStop(.18, 'rgba(' + rgb + ',.4)');
      grad.addColorStop(.45, 'rgba(' + rgb + ',.09)');
      grad.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grad;g.fillRect(0, 0, 48, 48);
      return c;
    });
  }
  function galaxyLayout(mode) {
    if (mode === 'card') return [{x:.53,y:.52,s:.68,tilt:.60,angle:-.38,spin:1,arms:4,n:720}];
    if (mode === 'hero') return [
      {x:.78,y:.51,s:.68,tilt:.61,angle:-.38,spin:1,arms:4,n:3900},
      {x:.49,y:.17,s:.19,tilt:.53,angle:.55,spin:-.7,arms:3,n:500}
    ];
    if (mode === 'gallery') return [
      {x:.52,y:.53,s:.51,tilt:.61,angle:-.38,spin:1,arms:4,n:12000},
      {x:.14,y:.23,s:.13,tilt:.53,angle:.55,spin:-.7,arms:3,n:2300},
      {x:.88,y:.77,s:.10,tilt:.7,angle:-.7,spin:.9,arms:3,n:1700}
    ];
    return [
      {x:.52,y:.53,s:.49,tilt:.61,angle:-.38,spin:1,arms:4,n:9400},
      {x:.14,y:.23,s:.13,tilt:.53,angle:.55,spin:-.7,arms:3,n:1800},
      {x:.88,y:.77,s:.10,tilt:.7,angle:-.7,spin:.9,arms:3,n:1400}
    ];
  }
  function seeded(seed) {
    return () => {seed = (seed * 1664525 + 1013904223) >>> 0;return seed / 4294967296;};
  }
  function build(surface) {
    const rnd = seeded(78431);
    const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rnd(), 1e-8))) * Math.cos(TAU * rnd());
    surface.layout = galaxyLayout(surface.mode);
    const factor = qFactor();
    surface.particles = [];
    surface.stars = [];
    for (let gi = 0; gi < surface.layout.length; gi++) {
      const gal = surface.layout[gi];
      for (let i = 0, count = Math.round(gal.n * factor); i < count; i++) {
        const core = rnd() < .23;
        const r = core ? Math.pow(rnd(), 1.8) * .23 : Math.pow(rnd(), .68);
        const arm = Math.floor(rnd() * gal.arms);
        const angle = arm * TAU / gal.arms + r * 7.6 +
          gauss() * (core ? 2.8 : .14 + .19 * r);
        surface.particles.push({
          g:gi, r, a:angle, z:gauss() * (core ? .045 : .016) * (1 - r * .7),
          size:.55 + Math.pow(rnd(), 4) * 2.4,
          alpha:.28 + rnd() * .7, phase:rnd() * TAU,
          color:core ? (rnd() < .6 ? 4 : 3) : (rnd() < .15 ? 3 : Math.floor(rnd() * 3)),
          ox:0, oy:0, vx:0, vy:0
        });
      }
    }
    const starCount = surface.mode === 'card' ? 35 :
      surface.mode === 'hero' ? 170 : Math.round((deviceLight() ? 360 : 750) * factor);
    for (let i=0; i<starCount; i++)
      surface.stars.push({x:rnd(),y:rnd(),s:.3 + Math.pow(rnd(), 7) * 2.2,a:.1 + rnd() * .5,p:rnd() * TAU});
  }
  function fog(ctx,x,y,r,rgb,alpha,sy=1,angle=0) {
    if (r < 1) return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(1,sy);
    const grad=ctx.createRadialGradient(0,0,0,0,0,r);
    grad.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    grad.addColorStop(.35, 'rgba(' + rgb + ',' + alpha*.4 + ')');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle=grad;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
  }
  function draw(surface, dt) {
    const {ctx,w,h,mode,pointer} = surface;
    if (!ctx || w < 1 || h < 1) return;
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if (mode === 'gallery' || mode === 'hero') {
      ctx.fillStyle='#02030b';ctx.fillRect(0,0,w,h);
    } else ctx.clearRect(0,0,w,h);
    const scale = Math.min(w, h * (mode === 'hero' ? 2.1 : 1.5));
    const parX = pointer.active ? (pointer.x / w - .5) * 9 : 0;
    const parY = pointer.active ? (pointer.y / h - .5) * 6 : 0;
    const colors = PALETTES[prefs.theme];
    const coreX = mode === 'hero' ? .77 : .52;
    fog(ctx,w*coreX,h*.51,scale*.7,colors[0],.065*prefs.glow,.7,-.4);
    ctx.globalCompositeOperation='lighter';
    for (const s of surface.stars) {
      const alpha=s.a*(.8+.2*Math.sin(clock*.4+s.p));
      ctx.globalAlpha=alpha;
      const size=s.s*5;
      ctx.drawImage(sprites[3],s.x*w+parX*.2-size/2,s.y*h+parY*.2-size/2,size,size);
      if (s.s>2 && mode!=='card') {
        ctx.fillStyle='#dfe4ff';
        ctx.fillRect(s.x*w-4,s.y*h,8,.35);
        ctx.fillRect(s.x*w,s.y*h-4,.35,8);
      }
    }
    const transforms=surface.layout.map((gal,i)=>{
      const radius=scale*gal.s*(w<650&&i===0?1.22:1);
      const angle=gal.angle+Math.sin(clock*.035)*.025;
      return {x:gal.x*w+parX,y:gal.y*h+parY,radius,c:Math.cos(angle),s:Math.sin(angle),gal};
    });
    for (const t of transforms) {
      fog(ctx,t.x,t.y,t.radius*.5,colors[0],.10*prefs.glow,t.gal.tilt,t.gal.angle);
      fog(ctx,t.x,t.y,t.radius*.18,colors[4],.12*prefs.glow,t.gal.tilt,t.gal.angle);
    }
    const step=Math.min(dt*60,2),range=bounded(w*.12,65,150);
    for (const p of surface.particles) {
      const t=transforms[p.g];
      const a=p.a+clock*.022*t.gal.spin/(.65+p.r*.5);
      const xx=Math.cos(a)*p.r*t.radius;
      const yy=(Math.sin(a)*p.r*t.gal.tilt+p.z)*t.radius;
      const bx=t.x+xx*t.c-yy*t.s,by=t.y+xx*t.s+yy*t.c;
      if (step) {
        let fx=0,fy=0;
        if (prefs.interaction && pointer.active) {
          let dx=bx+p.ox-pointer.x,dy=by+p.oy-pointer.y;
          let distance=Math.hypot(dx,dy);
          if (distance < range) {
            if(distance<.1){dx=Math.cos(p.phase);dy=Math.sin(p.phase);distance=1;}
            const force=Math.pow(1-distance/range,2)*2.8;
            fx+=dx/distance*force;fy+=dy/distance*force;
          }
        }
        if(prefs.interaction) for(const b of surface.bursts) {
          const dx=bx+p.ox-b.x,dy=by+p.oy-b.y;
          const distance=Math.hypot(dx,dy)||1, ring=b.age*440;
          const force=Math.max(0,1-Math.abs(distance-ring)/65)*(1-b.age/1.5)*3;
          fx+=dx/distance*force;fy+=dy/distance*force;
        }
        p.vx=(p.vx+(fx-p.ox*.012)*step)*Math.pow(.88,step);
        p.vy=(p.vy+(fy-p.oy*.012)*step)*Math.pow(.88,step);
        p.ox+=p.vx*step;p.oy+=p.vy*step;
      }
      const size=p.size*(mode==='card'?2.9:mode==='hero'?3.7:p.g===0?4:3.3);
      ctx.globalAlpha=p.alpha*(.87+.13*Math.sin(clock*.75+p.phase))*prefs.glow;
      ctx.drawImage(sprites[p.color],bx+p.ox-size/2,by+p.oy-size/2,size,size);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(dt) surface.bursts=surface.bursts.filter(b=>(b.age+=dt)<1.5);
  }
  function resize(surface) {
    if (!surface.host.isConnected) return;
    const box=surface.host.getBoundingClientRect();
    const w=Math.round(box.width),h=Math.round(box.height);
    if (w<1 || h<1) return;
    if(w===surface.w && h===surface.h && surface.canvas.width>0) return;
    surface.w=w;surface.h=h;
    const dpr=Math.min(devicePixelRatio||1,deviceLight()?1.25:1.65);
    surface.canvas.width=Math.max(1,Math.round(w*dpr));
    surface.canvas.height=Math.max(1,Math.round(h*dpr));
    surface.ctx.setTransform(dpr,0,0,dpr,0,0);
    build(surface);draw(surface,0);wake();
  }
  function mount(host,mode) {
    if(surfaces.has(host))return;
    const canvas=document.createElement('canvas');
    canvas.className='one-cosmos one-galaxy-live';
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d',{alpha:mode!=='gallery'&&mode!=='hero'});
    if(!ctx)return;
    host.classList.add('one-galaxy-host');
    host.prepend(canvas);
    const surface={host,canvas,ctx,mode,w:0,h:0,visible:true,pointer:{x:-1e4,y:-1e4,active:false},bursts:[],particles:[],stars:[],layout:[]};
    const controller=new AbortController();
    const opts={signal:controller.signal,passive:true};
    host.addEventListener('pointermove',e=>{
      if(!prefs.interaction || !moving() || e.pointerType==='touch')return;
      const rect=host.getBoundingClientRect();
      surface.pointer.x=e.clientX-rect.left;
      surface.pointer.y=e.clientY-rect.top;
      surface.pointer.active=true;
    },opts);
    host.addEventListener('pointerleave',()=>surface.pointer.active=false,opts);
    host.addEventListener('pointercancel',()=>surface.pointer.active=false,opts);
    host.addEventListener('pointerdown',e=>{
      if(!prefs.interaction||!moving())return;
      const rect=host.getBoundingClientRect();
      const x=e.clientX-rect.left,y=e.clientY-rect.top;
      if(e.pointerType!=='touch'){surface.pointer.x=x;surface.pointer.y=y;surface.pointer.active=true;}
      surface.bursts.push({x,y,age:0});
      if(surface.bursts.length>5)surface.bursts.shift();
    },opts);
    host.addEventListener('pointerup',e=>{if(e.pointerType==='touch')surface.pointer.active=false;},opts);
    surface.abort=()=>controller.abort();
    surface.ro=new ResizeObserver(()=>resize(surface));surface.ro.observe(host);
    if('IntersectionObserver' in window) {
      surface.io=new IntersectionObserver(entries=>{surface.visible=entries[0]?.isIntersecting??true;wake();},{threshold:0});
      surface.io.observe(host);
    }
    surfaces.set(host,surface);
    resize(surface);
  }
  function unmount(surface){
    surface.ro.disconnect();surface.io?.disconnect();surface.abort();
    surface.canvas.remove();
    surfaces.delete(surface.host);
  }
  function fps(){return deviceLight()?24:30;}
  function tick(now) {
    raf=0;
    if(!moving())return;
    const elapsed=frameTime?now-frameTime:1000/fps();
    if(elapsed>=1000/fps()-.5) {
      const dt=bounded(elapsed/1000,0,.045);
      frameTime=now;clock+=dt*prefs.speed;
      for(const s of surfaces.values())if(s.visible)draw(s,dt);
    }
    if(surfaces.size)raf=requestAnimationFrame(tick);
  }
  function wake(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;frameTime=0;
    for(const s of surfaces.values())if(s.visible)draw(s,0);
    if(moving()&&surfaces.size)raf=requestAnimationFrame(tick);
  }
  function scan(){
    for(const s of surfaces.values())if(!s.host.isConnected)unmount(s);
    document.querySelectorAll('.graph-shell').forEach(el=>mount(el,'graph'));
    document.querySelectorAll('.one-galaxy-stage').forEach(el=>mount(el,'gallery'));
    document.querySelectorAll('.auto-hero').forEach(el=>mount(el,'hero'));
    document.querySelectorAll('.const-card .orbital').forEach(el=>mount(el,'card'));
  }
  function schedule(){
    if(queued)return;queued=true;
    queueMicrotask(()=>{queued=false;scan();});
  }
  function refresh(rebuild=false){
    const previous=prefs;
    loadPrefs();
    if(previous.theme!==prefs.theme)makeSprites();
    if(rebuild||previous.quality!==prefs.quality)
      for(const s of surfaces.values())build(s);
    if(!prefs.interaction)for(const s of surfaces.values())s.pointer.active=false;
    wake();
  }
  const option=(v,label,selected)=>'<option value="'+v+'"'+(v===selected?' selected':'')+'>'+label+'</option>';
  const checked=b=>b?' checked':'';
  function settingsMarkup(){
    const pt=document.documentElement.lang!=='en';
    return '<div class="one-galaxy-settings">' +
      '<div class="one-galaxy-settings-head"><div><span class="eyebrow">GALÁXIAS VIVAS</span>' +
      '<h3>'+(pt?'Universo de partículas':'Particle universe')+'</h3><p>'+
      (pt?'Personalize as galáxias na página inicial, em Galáxias, nas Constelações e em Automações Beta. As preferências ficam neste navegador.':
      'Customize the galaxy backgrounds across Home, Galaxies, Constellations and Automations Beta. Preferences remain in this browser.')+
      '</p></div><a href="#/galaxies">'+(pt?'Explorar galáxias':'Explore galaxies')+'</a></div>'+
      '<div class="one-galaxy-settings-grid">'+
      '<label>'+(pt?'Paleta de cores':'Color palette')+'<select data-galaxy-setting="theme">'+
      PALETTE_LABELS.map(([v,label])=>option(v,label,prefs.theme)).join('')+'</select></label>'+
      '<label>'+(pt?'Qualidade / desempenho':'Quality / performance')+'<select data-galaxy-setting="quality">'+
      [['auto',pt?'Automático (recomendado)':'Automatic (recommended)'],['economy',pt?'Econômico':'Economy'],['balanced',pt?'Equilibrado':'Balanced'],['ultra',pt?'Ultra detalhado':'Ultra detailed']]
      .map(([v,label])=>option(v,label,prefs.quality)).join('')+'</select></label>'+
      '<label>'+(pt?'Velocidade de rotação':'Rotation speed')+
      '<input type="range" min="0.2" max="2" step="0.1" value="'+prefs.speed+'" data-galaxy-setting="speed">'+
      '<small data-galaxy-value="speed">'+prefs.speed.toFixed(1)+'×</small></label>'+
      '<label>'+(pt?'Intensidade do brilho':'Glow intensity')+
      '<input type="range" min="0.4" max="1.6" step="0.1" value="'+prefs.glow+'" data-galaxy-setting="glow">'+
      '<small data-galaxy-value="glow">'+Math.round(prefs.glow*100)+'%</small></label></div>'+
      '<div class="one-galaxy-toggles"><label><input type="checkbox" data-galaxy-setting="motion"'+checked(prefs.motion)+
      '> '+(pt?'Animar galáxias':'Animate galaxies')+'</label>'+
      '<label><input type="checkbox" data-galaxy-setting="interaction"'+checked(prefs.interaction)+
      '> '+(pt?'Reagir ao mouse e toque':'React to mouse and touch')+'</label>'+
      '<button type="button" data-galaxy-action="reset">'+(pt?'Restaurar padrão':'Restore defaults')+'</button></div>'+
      '<p class="one-galaxy-note">'+(pt?
      'Respeita a opção de movimento reduzido do Nolvya e do dispositivo. No celular, a densidade e a taxa de quadros são ajustadas automaticamente.':
      'Respects Nolvya and system reduced-motion preferences. Particle density and frame rate adapt on mobile.')+'</p></div>';
  }
  function writeSetting(key,value) {
    if(!Object.hasOwn(KEY,key))return;
    if(key==='theme'&&!Object.hasOwn(PALETTES,value))return;
    if(key==='quality'&&!['auto','economy','balanced','ultra'].includes(value))return;
    if(key==='speed'||key==='glow') {
      const n=Number(value);
      if(!Number.isFinite(n))return;
      value=String(bounded(n,key==='speed'?.2:.4,key==='speed'?2:1.6));
    }
    safelyWrite(KEY[key],value);
    refresh(key==='quality');
    if(key==='theme'||key==='motion'){
      const el=document.querySelector(key==='theme'?'#one-theme':'#one-motion');
      if(el){if(key==='theme'){if([...el.options].some(o=>o.value===value))el.value=value;}else el.checked=value!=='off';}
    }
  }
  document.addEventListener('change',event=>{
    const el=event.target.closest?.('[data-galaxy-setting]');
    if(!el)return;
    const key=el.dataset.galaxySetting;
    const value=el.type==='checkbox'?(el.checked?'on':'off'):el.value;
    writeSetting(key,value);
    if(key==='speed'||key==='glow'){
      const out=document.querySelector('[data-galaxy-value="'+key+'"]');
      if(out)out.textContent=key==='speed'?prefs.speed.toFixed(1)+'×':Math.round(prefs.glow*100)+'%';
    }
  });
  document.addEventListener('input',event=>{
    const el=event.target.closest?.('[data-galaxy-setting="speed"],[data-galaxy-setting="glow"]');
    if(!el)return;
    const key=el.dataset.galaxySetting;
    const out=document.querySelector('[data-galaxy-value="'+key+'"]');
    if(out)out.textContent=key==='speed'?Number(el.value).toFixed(1)+'×':Math.round(Number(el.value)*100)+'%';
  });
  document.addEventListener('click',async event=>{
    const el=event.target.closest?.('[data-galaxy-action]');
    if(!el)return;
    event.preventDefault();
    const action=el.dataset.galaxyAction;
    if(action==='reset'){
      for(const [key,k] of Object.entries(KEY))safelyWrite(k,
        key==='motion'||key==='interaction'?'on':String(defaults[key]));
      refresh(true);
      const panel=el.closest('.one-galaxy-settings');
      if(panel)panel.outerHTML=settingsMarkup();
    } else if(action==='pause'){
      writeSetting('motion',prefs.motion?'off':'on');
      el.textContent=prefs.motion?'Pausar':'Retomar';
      el.setAttribute('aria-pressed',String(!prefs.motion));
    } else if(action==='fullscreen'){
      const stage=el.closest('.one-galaxy-stage');
      try {
        if(document.fullscreenElement)await document.exitFullscreen();
        else await stage?.requestFullscreen?.();
      }catch {
        el.title='Use a opção de tela cheia do navegador.';
      }
    }
  });
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('resize',()=>{for(const s of surfaces.values())resize(s);},{passive:true});
  window.addEventListener('blur',()=>{for(const s of surfaces.values())s.pointer.active=false;},{passive:true});
  media.addEventListener('change',wake);
  new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['class']});
  const main=document.getElementById('main');
  if(main)new MutationObserver(schedule).observe(main,{childList:true,subtree:true});
  window.addEventListener('storage',e=>{if(Object.values(KEY).includes(e.key))refresh(e.key===KEY.quality);});
  loadPrefs();makeSprites();scan();
  window.NolvyaGalaxies=Object.freeze({refresh,settingsMarkup,scan,readSettings:()=>({...prefs})});
})();

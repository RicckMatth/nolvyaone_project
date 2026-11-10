/* Nolvya · living cosmic background; only visual, never processes auth data. */
(() => {
  'use strict';
  const canvas=document.getElementById('cosmosCanvas');
  const toggle=document.querySelector('[data-password-toggle]');
  if(toggle)toggle.addEventListener('click',()=>{
    const field=document.getElementById('password');if(!field)return;
    const show=field.type==='password';field.type=show?'text':'password';
    toggle.setAttribute('aria-pressed',String(show));
    toggle.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');
    field.focus({preventScroll:true});
  });
  if(!canvas || !canvas.getContext)return;
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const TAU=Math.PI*2,colors=['184,106,255','72,190,255','255,227,255','255,132,224','106,100,255'];
  const starColors=['192,188,255','123,177,255','234,190,255','170,249,255'];
  const state={width:0,height:0,scale:1,stars:[],galaxy:[],sprites:[],visible:!document.hidden,frame:0,previous:0,clock:0,pointerX:0,pointerY:0};
  const limited=()=>innerWidth<750||!!navigator.connection?.saveData||(navigator.deviceMemory||8)<=3;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const rand=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function createSprites(){
    state.sprites=colors.map(color=>{
      const sprite=document.createElement('canvas');sprite.width=40;sprite.height=40;
      const brush=sprite.getContext('2d');if(!brush)return sprite;
      const glow=brush.createRadialGradient(20,20,0,20,20,20);
      glow.addColorStop(0,'rgba('+color+',1)');glow.addColorStop(.1,'rgba('+color+',.98)');
      glow.addColorStop(.27,'rgba('+color+',.48)');glow.addColorStop(.58,'rgba('+color+',.09)');
      glow.addColorStop(1,'rgba('+color+',0)');
      brush.fillStyle=glow;brush.fillRect(0,0,40,40);return sprite;
    });
  }
  function rebuild(){
    const random=rand(971008),w=state.width,h=state.height,quality=limited()?.52:1;
    state.stars=[];state.galaxy=[];
    for(let i=0,n=Math.round(w*h/2900*quality);i<n;i++)state.stars.push({x:random()*w,y:random()*h,r:.3+Math.pow(random(),4)*1.9,a:.18+random()*.69,t:random()*TAU,c:starColors[Math.floor(random()*4)]});
    for(let i=0,n=Math.round((limited()?1150:3000)*quality);i<n;i++){
      const core=random()<.19,r=core?Math.pow(random(),1.8)*.23:Math.pow(random(),.82),arm=Math.floor(random()*4);
      const noise=(random()+random()+random()-1.5)*(core?2:.23);
      state.galaxy.push({r,a:arm*TAU/4+r*8.2+noise,d:(random()-.5)*.105*(1-r),s:.45+Math.pow(random(),3)*2.6,alpha:.4+random()*.6,color:core?(random()<.55?2:3):Math.floor(random()*colors.length),t:random()*TAU});
    }
  }
  function halo(x,y,r,rgb,a){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(.15,'rgba('+rgb+','+(a*.65)+')');
    g.addColorStop(.45,'rgba('+rgb+','+(a*.12)+')');g.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function draw(){
    const w=state.width,h=state.height;if(!w||!h)return;
    ctx.clearRect(0,0,w,h);const t=state.clock,mobile=w<750;
    const cx=w*(mobile?.71:.51)+state.pointerX*4,cy=h*(mobile?.16:.125)+state.pointerY*3;
    const radius=Math.min(w*(mobile?.28:.18),mobile?140:340),tilt=.43,rot=-.36,cos=Math.cos(rot),sin=Math.sin(rot);
    ctx.globalCompositeOperation='screen';
    halo(cx,cy,radius*1.4,'108,32,222',mobile?.10:.19);
    halo(cx,cy,radius*.55,'167,88,255',mobile?.12:.3);
    halo(cx,cy,radius*.22,'255,169,231',mobile?.18:.52);
    ctx.globalCompositeOperation='lighter';
    for(const s of state.stars){
      const a=s.a*(.87+.13*Math.sin(t*.7+s.t));ctx.fillStyle='rgba('+s.c+','+a+')';
      ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill();
      if(s.r>1.52&&!mobile)halo(s.x,s.y,s.r*6,s.c,a*.08);
    }
    for(const p of state.galaxy){
      const angle=p.a+t*.035/(.4+p.r),x=Math.cos(angle)*p.r*radius,y=(Math.sin(angle)*p.r*tilt+p.d)*radius;
      const px=cx+x*cos-y*sin,py=cy+x*sin+y*cos,size=p.s*(mobile?3.2:4.7);
      ctx.globalAlpha=p.alpha*(.89+.11*Math.sin(t+p.t));
      ctx.drawImage(state.sprites[p.color],px-size/2,py-size/2,size,size);
    }
    ctx.globalAlpha=1;halo(cx,cy,radius*.18,'255,224,251',mobile?.22:.42);
    halo(cx,cy,radius*.065,'255,244,255',mobile?.37:.68);
    ctx.globalCompositeOperation='source-over';
  }
  function resize(){
    const w=Math.round(innerWidth),h=Math.round(innerHeight);if(w===state.width&&h===state.height)return;
    state.width=w;state.height=h;state.scale=Math.min(devicePixelRatio||1,limited()?1.25:1.65);
    canvas.width=Math.round(w*state.scale);canvas.height=Math.round(h*state.scale);
    ctx.setTransform(state.scale,0,0,state.scale,0,0);rebuild();draw();
  }
  const active=()=>state.visible&&!motion.matches;
  function tick(time){
    state.frame=0;if(!active())return;
    const delay=limited()?1000/20:1000/30;
    if(!state.previous||time-state.previous>=delay){
      const elapsed=state.previous?clamp((time-state.previous)/1000,0,.055):0;
      state.previous=time;state.clock+=elapsed;draw();
    }
    state.frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(state.frame)cancelAnimationFrame(state.frame);
    state.frame=0;state.previous=0;
    if(active())state.frame=requestAnimationFrame(tick);else draw();
  }
  createSprites();resize();wake();
  addEventListener('resize',()=>{resize();wake()},{passive:true});
  addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||motion.matches||limited())return;
    state.pointerX=clamp(e.clientX/Math.max(1,state.width)-.5,-.5,.5);
    state.pointerY=clamp(e.clientY/Math.max(1,state.height)-.5,-.5,.5);
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{state.visible=!document.hidden;wake()});
  if(motion.addEventListener)motion.addEventListener('change',wake);
})();

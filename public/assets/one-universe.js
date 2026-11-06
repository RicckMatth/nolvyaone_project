(() => {
  'use strict';
  const boot = window.__NOLVYA_BOOTSTRAP__;
  if (!boot) return;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let membership = boot.membership, theme = 'violet', motion = true;
  try { theme = localStorage.getItem('nolvya:galaxy') || theme; motion = localStorage.getItem('nolvya:motion') !== 'off'; } catch {}
  const palettes = {aurora:['#54e5bb','#669bff'], violet:['#c48cff','#6eaaff'], blue:['#3db7ff','#58eee7'], gold:['#f79d45','#ffc877'], solar:['#ffbd75','#f179b5'], midnight:['#4dd8ff','#7e80f0'], emerald:['#64ffd0','#40c2a4']};
  if (!palettes[theme]) theme = 'aurora';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const galaxies = new Map();
  let raf = 0, last = 0, clock = 0, dialog, focusEnd = 0, focusTimer;
  const api = async action => {
    const response = await fetch('/api/membership.php?action=' + action, {credentials:'same-origin', cache:'no-store'});
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Não foi possível carregar.');
    return data;
  };
  function download(content, name, type) {
    const url = URL.createObjectURL(new Blob([content], {type}));
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function addGalaxy(shell) {
    const canvas = document.createElement('canvas'); canvas.className = 'one-cosmos'; canvas.setAttribute('aria-hidden','true'); shell.prepend(canvas);
    const ctx = canvas.getContext('2d'); if (!ctx) {canvas.remove();return;}
    const texture = document.createElement('canvas'); texture.width = texture.height = 640;
    const g = texture.getContext('2d');
    let seed = 19027;
    const random = () => {seed = (1664525 * seed + 1013904223) >>> 0;return seed / 4294967296;};
    const stars = Array.from({length:innerWidth < 768 ? 65 : 130}, () => ({x:random(),y:random(),r:.35+random()*1.15,p:random()*6.28}));
    const instance = {canvas,ctx,texture,stars,w:1,h:1,visible:false,pointer:{x:0,y:0}};
    shell.addEventListener('pointermove', e => {if(!animated() || e.pointerType==='touch')return;const b=shell.getBoundingClientRect();instance.pointer.x=(e.clientX-b.left)/Math.max(1,b.width)-.5;instance.pointer.y=(e.clientY-b.top)/Math.max(1,b.height)-.5;},{passive:true});
    shell.addEventListener('pointerleave',()=>{instance.pointer.x=instance.pointer.y=0;},{passive:true});
    instance.build = () => {
      g.clearRect(0,0,640,640);
      const [a,b] = palettes[theme];
      const fog = g.createRadialGradient(320,320,4,320,320,310); fog.addColorStop(0,a+'55');fog.addColorStop(.28,b+'25');fog.addColorStop(1,b+'00');
      g.fillStyle=fog;g.fillRect(0,0,640,640);
      for(let i=0;i<750;i++){
        const radius=12+random()*280, angle=radius*.019+(i%3)*Math.PI*2/3+(random()-.5)*.65;
        g.globalAlpha=.08+random()*.38;g.fillStyle=i%3?a:b;g.beginPath();g.arc(320+Math.cos(angle)*radius,320+Math.sin(angle)*radius,.5+random()*1.8,0,Math.PI*2);g.fill();
      }
      g.globalAlpha=1;
    };
    instance.resize = () => {
      const box=shell.getBoundingClientRect();instance.w=box.width;instance.h=box.height;
      const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw(instance,clock);
    };
    instance.build();
    instance.ro = new ResizeObserver(instance.resize);instance.ro.observe(shell);
    instance.io = new IntersectionObserver(entries=>{instance.visible=entries[0].isIntersecting;wake();});instance.io.observe(shell);
    galaxies.set(shell,instance);
  }
  function draw(g,time){
    const {ctx,w,h}=g;ctx.clearRect(0,0,w,h);
    ctx.save();ctx.translate(w*.51+g.pointer.x*28,h*.48+g.pointer.y*18);ctx.scale(1,.6);ctx.rotate(time*.000018);const size=Math.max(w*.85,h*1.35);ctx.drawImage(g.texture,-size/2,-size/2,size,size);ctx.restore();
    for(const star of g.stars){ctx.globalAlpha=.25+.5*(.5+.5*Math.sin(time*.0007+star.p));ctx.fillStyle='#d8ebff';ctx.beginPath();ctx.arc(star.x*w,star.y*h,star.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
  }
  const animated=()=>motion&&!reduce.matches&&!document.body.classList.contains('reduce-motion')&&!document.hidden;
  // Cap animations to 30 FPS on phones, data-saver or modest CPUs; allow 60 FPS on desktops.
  const frameMs = (innerWidth < 768 || navigator.connection?.saveData || (navigator.hardwareConcurrency || 8) <= 4) ? 33 : 16;
  function tick(now){raf=0;const elapsed=last?now-last:frameMs;if(elapsed>=frameMs){clock+=Math.min(elapsed,60);last=now;for(const g of galaxies.values())if(g.visible)draw(g,clock);}if(animated()&&[...galaxies.values()].some(g=>g.visible))raf=requestAnimationFrame(tick);}
  function wake(){cancelAnimationFrame(raf);raf=0;last=0;for(const g of galaxies.values())if(g.visible)draw(g,clock);if(animated()&&[...galaxies.values()].some(g=>g.visible))raf=requestAnimationFrame(tick);}
  function scan(){
    for(const [shell,g] of galaxies)if(!shell.isConnected){g.ro.disconnect();g.io.disconnect();galaxies.delete(shell);}
    // Galáxias Vivas (galaxias-vivas.js) é o único renderizador dos fundos de mapas.
    const nav=document.querySelector('#sidebar .nav');
    if(nav&&!nav.querySelector('.one-nav')){const a=document.createElement('a');a.href='#one-membership';a.className='one-nav';a.textContent='✦ Membro One · nível '+(membership?.level||1);a.addEventListener('click',e=>{e.preventDefault();openCenter();});nav.append(a);}
    wake();
  }
  let queued=false, pageTransition;
  const observer=new MutationObserver(records=>{
    if(animated()&&records.some(r=>r.target.id==='main')){
      pageTransition?.cancel();
      pageTransition=document.getElementById('main').animate([{opacity:.65,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'});
    }
    if(!queued){queued=true;queueMicrotask(()=>{queued=false;scan();});}});
  for(const id of ['main','sidebar']){const el=document.getElementById(id);if(el)observer.observe(el,{childList:true});}
  new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',wake);reduce.addEventListener('change',wake);
  function status(text,error=false){const el=dialog?.querySelector('.one-status');if(el){el.textContent=text;el.classList.toggle('one-error',error);}}
  function panel(){
    const m=membership;
    dialog.innerHTML=`<header><div><span class="eyebrow">SEU UNIVERSO, EM EVOLUÇÃO</span><h2>${escape(m.name)}</h2></div><button class="one-close" aria-label="Fechar central">✕</button></header>
      <p>Níveis 1 e 2 desbloqueados por conquistas. O One Premium custa R$ 25/mês, está em acesso antecipado por convite e ainda não está disponível para compra. Nenhuma cobrança é realizada.</p>
      <label for="one-progress">${m.score} de 6 conquistas · ${m.nextAt?`nível 2 com ${m.nextAt} conquistas`:(m.level===3?'Premium autorizado':'nível 2 conquistado · Premium por convite')}</label><progress id="one-progress" class="one-progress" value="${m.score}" max="6"></progress>
      <div class="one-grid">${[['Explorer','Organização e galáxias animadas','Foco de 25 minutos'],['Orbit','Relatório do portfólio','Visão de tarefas bloqueadas'],['One Premium · R$ 25/mês','Exportação CSV e backup criptografado','Insights exclusivos e acesso antecipado às novidades']].map((tier,i)=>`<article class="one-tier ${m.level===i+1?'active':''}"><small>NÍVEL ${i+1} · ${m.level>=i+1?'LIBERADO':(i===2?'SOMENTE CONVIDADOS':'CONQUISTE')}</small><h3>${tier[0]}</h3><ul><li>${tier[1]}</li><li>${tier[2]}</li></ul></article>`).join('')}</div>
      <section class="one-premium-notice"><strong>✦ One Premium — R$ 25/mês</strong><p>O Premium foi liberado apenas para alguns usuários do sistema, porém ainda não está disponível para compra.</p><button type="button" id="one-premium-info">Conhecer o Premium</button></section>
      <ul class="one-milestones">${m.milestones.map(x=>`<li class="${x.done?'done':''}">${x.done?'✓':'○'} ${escape(x.label)}</li>`).join('')}</ul>
      <div class="one-actions"><button id="one-refresh">Atualizar progresso</button><span>Após salvar suas alterações, atualize os marcos.</span></div>
      <section class="one-section"><h3>Atmosfera da galáxia</h3><div class="one-actions"><label>Paleta <select id="one-theme">${[['violet','Nebulosa violeta'],['blue','Aurora azul'],['gold','Poeira dourada'],['aurora','Verde aurora Nolvya'],['solar','Poeira solar'],['midnight','Mar profundo'],['emerald','Jardim estelar']].map(([v,l])=>`<option value="${v}" ${theme===v?'selected':''}>${l}</option>`).join('')}</select></label><label><input id="one-motion" type="checkbox" ${motion?'checked':''}> Movimento ambiente</label></div><p>A preferência de movimento reduzido do dispositivo e do Nolvya sempre tem prioridade.</p></section>
      <section class="one-section"><h3>Sessão de foco</h3><p>Reserve 25 minutos para sua próxima tarefa. O cronômetro continua enquanto você navega nesta aba.</p><div class="one-focus-clock" aria-label="Tempo restante">25:00</div><div class="one-actions"><button id="one-focus">${focusEnd?'Voltar ao foco':'Iniciar foco'}</button><button id="one-stop">Encerrar foco</button></div></section>
      <section class="one-section"><h3>Inteligência do portfólio · nível 2</h3><div class="one-actions"><button id="one-report" ${m.features.reports?'':'disabled'}>Analisar projetos</button><button id="one-export" ${m.features.export?'':'disabled'}>Exportar CSV · nível 3</button></div><div id="one-report-content"></div></section>
      <section class="one-section"><h3>One Insights · análise exclusiva Premium</h3><p>Diagnóstico do progresso e dos bloqueios, com orientação baseada nos dados reais de seus projetos.</p><button id="one-insights" ${m.features.insights?'':'disabled'}>Gerar diagnóstico Premium</button><div id="one-insights-content" aria-live="polite"></div></section>
      <section class="one-section"><h3>Backup privado · One Premium</h3><p>AES-256-GCM com senha derivada por PBKDF2. A senha não é enviada ao servidor. Guarde-a: não há recuperação de senha. A proteção é do arquivo exportado; os dados do servidor não são alterados.</p><label>Senha do backup (mínimo 12 caracteres)<input id="one-password" type="password" autocomplete="new-password" minlength="12"></label><label>Confirme a senha para criar o backup<input id="one-password-confirm" type="password" autocomplete="new-password"></label><div class="one-actions"><button id="one-backup" ${m.features.encryptedBackup?'':'disabled'}>Baixar backup protegido</button><button id="one-unlock">Abrir backup protegido</button><input id="one-file" type="file" accept=".json,application/json" hidden></div><p>Ao abrir, você baixa uma cópia JSON descriptografada. Importe-a em Configurações para restaurar, com a confirmação e o backup já existentes.</p></section><p class="one-status" role="status" aria-live="polite"></p>`;
    dialog.querySelector('.one-close').onclick=()=>dialog.close();
    dialog.querySelector('#one-premium-info').onclick=()=>{dialog.querySelector('.one-premium-notice').scrollIntoView({behavior:'smooth',block:'center'});status(m.level===3?'Seu acesso Premium antecipado está autorizado.':'O Premium foi liberado apenas para alguns usuários do sistema, porém ainda não está disponível para compra. Valor previsto: R$ 25/mês.');};
    dialog.querySelector('#one-refresh').onclick=async()=>{try{status('Atualizando…');membership=(await api('status')).membership;panel();document.querySelectorAll('.one-nav').forEach(a=>a.textContent='✦ Membro One · nível '+membership.level);}catch(e){status(e.message,true);}};
    dialog.querySelector('#one-theme').onchange=e=>{theme=e.target.value;try{localStorage.setItem('nolvya:galaxy',theme);}catch{}for(const g of galaxies.values())g.build();wake();window.NolvyaGalaxies?.refresh();};
    dialog.querySelector('#one-motion').onchange=e=>{motion=e.target.checked;try{localStorage.setItem('nolvya:motion',motion?'on':'off');}catch{}wake();window.NolvyaGalaxies?.refresh();};
    dialog.querySelector('#one-focus').onclick=startFocus;dialog.querySelector('#one-stop').onclick=stopFocus;
    dialog.querySelector('#one-report').onclick=async e=>{e.target.disabled=true;try{status('Analisando dados salvos…');const r=(await api('report')).report;dialog.querySelector('#one-report-content').innerHTML=`<p>${r.tasks} tarefas · ${r.done} concluídas · ${r.blocked} bloqueadas</p><div class="one-table-wrap"><table><caption>Projetos ordenados por quantidade de bloqueios</caption><thead><tr><th>Projeto</th><th>Progresso</th><th>Bloqueadas</th></tr></thead><tbody>${r.projects.map(p=>`<tr><td>${escape(p.name)}</td><td>${p.progress}% (${p.done}/${p.tasks})</td><td>${p.blocked}</td></tr>`).join('')||'<tr><td colspan="3">Nenhum projeto ativo.</td></tr>'}</tbody></table></div>`;status('Relatório atualizado.');}catch(err){status(err.message,true);}finally{e.target.disabled=false;}};
    dialog.querySelector('#one-insights').onclick=async()=>{try{status('Analisando portfólio…');const data=(await api('insights')).insights;const el=dialog.querySelector('#one-insights-content');el.innerHTML=`<p><strong>${data.completionRate}%</strong> de conclusão · ${data.unfinishedTasks} tarefas pendentes · ${data.blockedTasks} bloqueadas</p><p>${escape(data.recommendation)}</p><h4>Projetos que merecem atenção</h4><ul>${data.projectsAtRisk.map(p=>`<li>${escape(p.name)}: ${p.blocked} tarefas bloqueadas</li>`).join('')||'<li>Nenhum projeto com bloqueios.</li>'}</ul>`;status('Diagnóstico concluído.');}catch(e){status(e.message,true);}};
    dialog.querySelector('#one-export').onclick=async()=>{try{const r=await fetch('/api/membership.php?action=export',{cache:'no-store'});if(!r.ok)throw Error((await r.json()).error);download(await r.text(),'nolvya-portfolio.csv','text/csv;charset=utf-8');status('CSV exportado.');}catch(e){status(e.message,true);}};
    dialog.querySelector('#one-backup').onclick=async e=>{
      const password=dialog.querySelector('#one-password'),confirm=dialog.querySelector('#one-password-confirm');
      if(password.value.length<12||password.value!==confirm.value){status('Use pelo menos 12 caracteres e confirme a mesma senha.',true);return;}
      e.target.disabled=true;
      try{status('Protegendo backup…');const data=await api('backup');const encrypted=await OneCrypto.encrypt(data.state,password.value);download(JSON.stringify(encrypted),'nolvya-protegido-'+new Date().toISOString().slice(0,10)+'.json','application/json');password.value=confirm.value='';status('Backup protegido baixado.');}catch(err){status(err.message,true);}finally{e.target.disabled=false;}
    };
    dialog.querySelector('#one-unlock').onclick=()=>dialog.querySelector('#one-file').click();
    dialog.querySelector('#one-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>16*1024*1024)throw Error('Arquivo acima do limite de 16 MB.');status('Abrindo backup…');const data=await OneCrypto.decrypt(JSON.parse(await f.text()),dialog.querySelector('#one-password').value);download(JSON.stringify(data,null,2),'nolvya-restaurar.json','application/json');dialog.querySelector('#one-password').value='';status('Cópia JSON descriptografada baixada. Proteja este arquivo e importe em Configurações.');}catch(err){status(err.message,true);}finally{e.target.value='';}};
    updateClock();
  }
  async function openCenter(){
    if(!dialog){dialog=document.createElement('dialog');dialog.className='one-dialog';dialog.setAttribute('aria-label','Central Membro One');document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.querySelectorAll('input[type=password]').forEach(e=>e.value='');});}
    if(!membership)return;
    panel();if(!dialog.open)dialog.showModal();
    try{membership=(await api('status')).membership;if(dialog.open)panel();}catch(e){status(e.message,true);}
  }
  function updateClock(){const left=Math.max(0,Math.ceil((focusEnd-Date.now())/1000));const text=focusEnd?`${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`:'25:00';const el=dialog?.querySelector('.one-focus-clock');if(el)el.textContent=text;const exit=document.querySelector('.one-focus-exit');if(exit)exit.textContent=left?'Foco '+text+' · encerrar':'Sessão concluída · fechar';if(focusEnd&&left===0){clearInterval(focusTimer);document.body.classList.remove('one-focus');}}
  function startFocus(){if(!focusEnd||focusEnd<Date.now())focusEnd=Date.now()+25*60000;document.body.classList.add('one-focus');if(!document.querySelector('.one-focus-exit')){const b=document.createElement('button');b.className='one-focus-exit';b.onclick=stopFocus;document.body.append(b);}clearInterval(focusTimer);focusTimer=setInterval(updateClock,1000);updateClock();dialog.close();}
  function stopFocus(){focusEnd=0;clearInterval(focusTimer);document.body.classList.remove('one-focus');document.querySelector('.one-focus-exit')?.remove();updateClock();}
  const topbar=document.querySelector('.topbar .row:last-child');
  if(topbar){const entry=document.createElement('button');entry.className='one-mobile-entry';entry.textContent='✦ One';entry.setAttribute('aria-label','Abrir central Membro One');entry.onclick=openCenter;topbar.prepend(entry);}
  scan();
})();

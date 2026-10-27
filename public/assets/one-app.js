(()=>{
  'use strict';
  const boot=window.__NOLVYA_BOOTSTRAP__;
  if(!boot)return;
  const state=boot.workspaceState||{};
  const items=key=>Array.isArray(state[key])?state[key].filter(x=>x&&!x.archived):[];
  const getName=()=>String(boot.user?.name||'Explorador').split(' ')[0].slice(0,32);
  let deferred=null,dialog=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;updateInstall();});
  window.addEventListener('appinstalled',()=>{deferred=null;updateInstall();});
  if('serviceWorker' in navigator && location.protocol==='https:'){
    window.addEventListener('load',()=>navigator.serviceWorker.register('/service-worker.js').catch(()=>{}),{once:true});
  }
  function updateInstall(){
    if(!dialog)return;
    const btn=dialog.querySelector('#one-app-install');
    if(btn)btn.textContent=deferred?'Instalar Nolvya no dispositivo':'Como instalar no celular';
  }
  function open(){
    if(!dialog){
      dialog=document.createElement('dialog');
      dialog.className='one-app-dialog';
      dialog.setAttribute('aria-label','Prévia do aplicativo Nolvya One');
      dialog.innerHTML=`<div class="one-app-frame">
        <header class="one-app-head"><div class="one-app-brand"><span class="one-app-symbol">✦</span><span>NOLVYA <strong>ONE</strong><small>EXPERIÊNCIA MOBILE</small></span></div><button class="one-app-close" aria-label="Fechar prévia do aplicativo">✕</button></header>
        <div class="one-app-scroll">
          <div class="one-app-greeting"><span class="one-app-caption">SEU UNIVERSO EM MOVIMENTO</span><h2>Olá, <span id="one-app-user"></span> <span aria-hidden="true">✳</span></h2><p>O que você quer construir hoje?</p></div>
          <div class="one-app-orbit" aria-label="Mapa ilustrativo do seu universo"><div class="one-app-orbit-ring"></div><span class="one-app-orbit-center">N</span><span class="one-app-orbit-star star-a">✦</span><span class="one-app-orbit-star star-b">✧</span><span class="one-app-orbit-star star-c">✦</span></div>
          <section class="one-app-highlights"><div><span>PROJETOS</span><strong id="one-app-projects">0</strong></div><div><span>TAREFAS</span><strong id="one-app-tasks">0</strong></div><div><span>CONCLUÍDAS</span><strong id="one-app-done">0</strong></div></section>
          <section class="one-app-block"><div class="one-app-blockhead"><h3>Acesso rápido</h3><span>SEUS ESPAÇOS</span></div><div class="one-app-shortcuts">
          <button data-one-route="#/projects"><span>◈</span>Projetos</button>
          <button data-one-route="#/pulse"><span>✓</span>Atividades</button>
          <button data-one-route="#/timeline"><span>◎</span>Linha do tempo</button>
          <button data-one-route="#/core"><span>✧</span>Galáxias</button></div></section>
          <section class="one-app-feature"><span>MEMBRO ONE</span><h3 id="one-app-level">Membro Explorer</h3><p>Conquiste o Orbit gratuitamente. One Premium: R$ 25/mês, somente para usuários selecionados e ainda indisponível para compra.</p><button id="one-app-plan">Ver minha progressão</button></section>
          <section class="one-app-install"><h3>Leve o Nolvya no bolso</h3><p>Esta é uma primeira experiência instalável pela web. Os dados exigem conexão e permanecem no seu workspace atual.</p><button id="one-app-install">Como instalar no celular</button><p class="one-app-install-note" aria-live="polite"></p></section>
        </div><nav class="one-app-tabbar" aria-label="Atalhos do aplicativo"><button data-one-route="#/home"><span>⌂</span>Início</button><button data-one-route="#/projects"><span>◈</span>Projetos</button><button data-one-route="#/pulse"><span>☑</span>Atividades</button><button data-one-route="#/settings"><span>⚙</span>Ajustes</button></nav>
      </div>`;
      document.body.append(dialog);
      dialog.querySelector('.one-app-close').onclick=()=>dialog.close();
      dialog.querySelectorAll('[data-one-route]').forEach(btn=>btn.addEventListener('click',()=>{dialog.close();location.hash=btn.dataset.oneRoute;}));
      dialog.querySelector('#one-app-plan').onclick=()=>{dialog.close();document.querySelector('.one-mobile-entry, .one-nav')?.click();};
      dialog.querySelector('#one-app-install').onclick=async()=>{
        if(deferred){
          const prompt=deferred;deferred=null;await prompt.prompt();await prompt.userChoice;updateInstall();
          return;
        }
        const hint=/iPhone|iPad|iPod/.test(navigator.userAgent)?'No Safari: Compartilhar → Adicionar à Tela de Início.':'No Chrome: menu ⋮ → Adicionar à tela inicial ou Instalar aplicativo.';
        dialog.querySelector('.one-app-install-note').textContent=hint;
      };
    }
    dialog.querySelector('#one-app-user').textContent=getName();
    dialog.querySelector('#one-app-projects').textContent=String(items('projects').length);
    const tasks=items('tasks');
    dialog.querySelector('#one-app-tasks').textContent=String(tasks.length);
    dialog.querySelector('#one-app-done').textContent=String(tasks.filter(t=>t.status==='Done').length);
    dialog.querySelector('#one-app-level').textContent=boot.membership?.name||'Membro Explorer';
    dialog.querySelector('.one-app-install-note').textContent='';
    updateInstall();
    if(!dialog.open)dialog.showModal();
    fetch('/api/membership.php?action=status',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(data?.membership&&dialog?.open)dialog.querySelector('#one-app-level').textContent=data.membership.name;}).catch(()=>{});
  }
  const topbar=document.querySelector('.topbar .row:last-child');
  if(topbar){const entry=document.createElement('button');entry.type='button';entry.className='one-app-entry';entry.textContent='◈ App';entry.setAttribute('aria-label','Visualizar Nolvya One para celular');entry.addEventListener('click',open);topbar.prepend(entry);}
  if(new URLSearchParams(location.search).get('app')==='preview')window.addEventListener('load',()=>open(),{once:true});
  window.NolvyaAppPreview={open};
})();
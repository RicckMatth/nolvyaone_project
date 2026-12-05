(() => {
 'use strict';
 const mount=document.querySelector('.hero-actions'),api=window.NolvyaInstall;
 if(!mount||!api)return;
 const button=document.createElement('button');button.type='button';button.className='btn btn-google one-public-install';button.textContent='Instalar aplicativo';
 button.setAttribute('aria-label','Instalar Nolvya One no dispositivo');mount.append(button);
 const update=()=>{button.hidden=!api.state().available;button.disabled=api.state().busy};
 window.addEventListener('nolvya-install-change',update);
 button.addEventListener('click',async()=>{button.disabled=true;await api.install();update();});
 update();
})();

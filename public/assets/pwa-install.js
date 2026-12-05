/* Capture installability before the application renders. No private data or caches. */
(() => {
 'use strict';
 let pending=null, installed=false, busy=false, error='';
 const standalone=()=>installed||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const state=()=>({installed:standalone(),available:!standalone()&&!busy&&(!!pending||typeof navigator.install==='function'),busy,error});
 const update=()=>window.dispatchEvent(new Event('nolvya-install-change'));
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pending=e;error='';update();});
 window.addEventListener('appinstalled',()=>{pending=null;installed=true;error='';update();});
 async function install(){
  if(standalone())return 'installed';
  if(busy)return 'busy';
  if(!pending&&typeof navigator.install!=='function')return 'unavailable';
  busy=true;error='';
  const event=pending;pending=null;
  try{
   // Invoke the browser synchronously in the click's activation, before any await.
   if(event){await event.prompt();const choice=await event.userChoice;return choice.outcome==='accepted'?'accepted':'dismissed';}
   await navigator.install();return 'accepted';
  }catch(e){error=e?.name||'InstallError';return error==='AbortError'?'dismissed':'error';}
  finally{busy=false;update();}
 }
 window.NolvyaInstall=Object.freeze({state,install});
 if('serviceWorker' in navigator&&window.isSecureContext){
  navigator.serviceWorker.register('/service-worker.js',{scope:'/',updateViaCache:'none'}).catch(e=>{error=e?.name||'ServiceWorkerError';update();});
 }
})();

'use strict';
(async()=>{
 const boot=window.NolvyaPair;
 const description=document.querySelector('#pair-description');
 const status=document.querySelector('#pair-status');
 const btn=document.querySelector('#pair-confirm');
 const summary=document.querySelector('#pair-summary');
 const params=new URLSearchParams(location.hash.slice(1));
 let request=boot.pending, completed=false;
 const showError=(s)=>{status.textContent=s;status.className='problem';};
 const expired=()=>!request||Date.now()>=request.expiry*1000;
 const read=async r=>{
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(data.message||'Pareamento indisponível. Tente novamente ou abra o Deck.');
  return data;
 };
 if(params.has('deckCompanion')){
  request={fingerprint:params.get('deckCompanion'),name:params.get('pc')||'',expiry:Number(params.get('expires'))};
  // Apague o QR do histórico sem pôr a referência em query, log, ou Referer.
  history.replaceState(null,'',location.pathname);
 }
 if(expired()){showError('QR ausente ou vencido. Gere um novo no Companion e escaneie de novo.');return;}
 if(!/^[0-9a-f]{64}$/.test(request.fingerprint)||!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,62}$/.test(request.name)||!Number.isSafeInteger(request.expiry)){
  showError('QR inválido. Use apenas o código mostrado no Companion.');return;
 }
 document.querySelector('#pair-name').textContent=request.name;
 document.querySelector('#pair-reference').textContent=request.fingerprint.slice(0,8).toUpperCase();
 summary.hidden=false;
 description.textContent='Compare a referência com a que aparece no seu PC. Não aprove códigos recebidos por mensagem.';
 btn.hidden=false;
 btn.textContent=boot.authenticated?'Vincular meu PC':'Entrar para continuar';
 btn.addEventListener('click',async()=>{
  if(completed||btn.disabled)return;
  if(expired()){btn.hidden=true;showError('Este QR expirou. Gere outro no Companion.');return;}
  btn.disabled=true;status.className='';status.textContent='Aguarde…';
  try{
   if(!boot.authenticated){
    const body=new FormData();
    for(const [k,v] of Object.entries({...request,csrf:boot.csrf}))body.set(k,String(v));
    await read(await fetch('/deck-pair.php',{method:'POST',body,credentials:'same-origin'}));
    location.assign('/login.php');return;
   }
   await read(await fetch('/api/deck-companion.php',{method:'POST',cache:'no-store',credentials:'same-origin',
    signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json','X-CSRF-Token':boot.csrf},
    body:JSON.stringify({op:'approve',...request})}));
   completed=true;btn.hidden=true;status.textContent='Vínculo confirmado. Volte ao Companion no Windows para ver o PC online.';
   status.className='success';
  }catch(e){showError(e.message||'Não foi possível vincular o PC.');}
  finally{btn.disabled=false;}
 });
})();

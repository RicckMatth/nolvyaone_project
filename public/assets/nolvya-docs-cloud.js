(() => {
  'use strict';
  const canvas=document.getElementById('wordcraft_canvas');
  if(!canvas || canvas.dataset.host!=='page') return;
  const query=new URLSearchParams(location.search);
  const docs=new Map(), failed=new Set();
  let csrf='', pending=0, dirty=false, ready=false, opening=false, tail=Promise.resolve();
  const limit=15*1024*1024;
  const panel=document.createElement('div');
  panel.setAttribute('role','status');
  panel.style.cssText='position:fixed;right:14px;bottom:14px;z-index:2147483647;display:flex;align-items:center;gap:9px;max-width:calc(100vw - 28px);padding:9px 12px;border:1px solid #536451;border-radius:10px;background:#203329;color:#e9eee5;font:12px system-ui,sans-serif;box-shadow:0 3px 14px #0003';
  const status=document.createElement('span'),home=document.createElement('a'),retry=document.createElement('button');
  home.textContent='Biblioteca';home.href='../home.html';home.style.cssText='color:#c5f36a;font-weight:600';
  retry.type='button';retry.textContent='Salvar';retry.disabled=true;retry.style.cssText='border:0;border-radius:6px;background:#c5f36a;color:#203329;padding:6px 10px;cursor:pointer;font-weight:650';
  panel.append(status,retry,home);document.body.append(panel);
  const say=(s,error=false)=>{status.textContent=s;status.style.color=error?'#ffb6a9':'#e9eee5';};
  say('Conectando à nuvem…');
  async function session(){
    if(csrf)return csrf;
    const r=await fetch('/api/tool-files.php?tool=wordcraft',{credentials:'same-origin',cache:'no-store'});
    const data=await r.json().catch(()=>null);
    if(!r.ok||!data?.ok||!data.csrf)throw Error('Entre na conta Nolvya para salvar.');
    csrf=data.csrf;return csrf;
  }
  function slotFor(name, newFile, key){
    let slot=docs.get(key);
    // A new name is a new file. A retry with the same name keeps the same id.
    if(!slot || (newFile && slot.name!==name)){
      slot={id:crypto.randomUUID().replace(/-/g,''),name,revision:''};docs.set(key,slot);
    }
    return slot;
  }
  // Called by the Rust save service, with the engine document id. Resolution means committed.
  window.NolvyaDocsSave=(name,bytes,newFile,documentId)=>{
    const key=String(documentId),blob=new Blob([bytes]);
    if(!ready||opening)return Promise.reject(Error('Aguarde a abertura do documento.'));
    if(blob.size<1||blob.size>limit){failed.add(key);say('Documento acima de 15 MB ou vazio.',true);return Promise.reject(Error('Limite de 15 MB por documento.'));}
    const slot=slotFor(String(name),Boolean(newFile),key);
    pending++;say('Salvando no Nolvya…');
    const task=tail.catch(()=>{}).then(async()=>{
      const form=new FormData();
      form.append('id',slot.id);form.append('revision',slot.revision);form.append('filename',String(name));form.append('file',blob,String(name));
      const token=await session();
      const response=await fetch('/api/docs-files.php',{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':token},body:form,signal:AbortSignal.timeout(45000)});
      const result=await response.json().catch(()=>null);
      if(!response.ok||!result?.ok||result.file?.id!==slot.id||!result.file?.revision){
        if([401,403].includes(response.status))csrf='';
        throw Error(result?.message||'Falha ao confirmar o salvamento. Tente novamente.');
      }
      slot.revision=result.file.revision;slot.name=String(name);failed.delete(key);
      say('Salvo no Nolvya · '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}));
      return result.file;
    }).catch(error=>{failed.add(key);say(error.message||'Não foi salvo.',true);throw error;}).finally(()=>{pending--;});
    tail=task;return task;
  };
  // Host exports are copies (PDF, PNG, TXT etc.), never silent cloud overwrites.
  canvas.addEventListener('wordcraft:save',event=>{
    const {name,bytes}=event.detail||{};
    if(!name||!bytes)return;
    const url=URL.createObjectURL(new Blob([bytes]));
    const a=document.createElement('a');a.href=url;a.download=name;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  canvas.addEventListener('wordcraft:dirty',event=>{
    dirty=event.detail?.dirty===true;
    if(dirty&&!pending&&!failed.size&&!opening)say('Alterações não salvas');
  });
  window.addEventListener('beforeunload',event=>{
    if(dirty||pending||failed.size||opening){event.preventDefault();event.returnValue='';}
  });
  retry.addEventListener('click',async()=>{
    try{await window.wordcraft.execute('file.save',{});}catch(error){say(error.message,true);}
  });
  async function openCloud(id){
    opening=true;retry.disabled=true;
    const lock=document.createElement('div');
    lock.style.cssText='position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;background:#203329ed;color:#fff;font:16px system-ui';
    lock.textContent='Abrindo documento da biblioteca…';document.body.append(lock);
    try{
      const before=await window.wordcraft.uiInspect({});
      const known=new Set((before.documents||[]).map(d=>String(d.id)));
      const r=await fetch('/api/docs-files.php?id='+encodeURIComponent(id),{credentials:'same-origin',cache:'no-store'});
      if(!r.ok)throw Error('Documento não encontrado ou sessão expirada.');
      const name=decodeURIComponent(r.headers.get('X-Nolvya-Filename')||''),revision=r.headers.get('X-Nolvya-Revision');
      const bytes=await r.arrayBuffer();
      if(!name||!revision||bytes.byteLength>limit)throw Error('Documento inválido.');
      canvas.dispatchEvent(new CustomEvent('wordcraft:open',{detail:{name,bytes}}));
      let doc;
      for(let i=0;i<80;i++){
        const ui=await window.wordcraft.uiInspect({});
        doc=(ui.documents||[]).find(d=>!known.has(String(d.id)) && (d.path===name||String(d.path||'').split(/[\\/]/).pop()===name||d.title===name));
        if(doc)break;
        await new Promise(resolve=>setTimeout(resolve,150));
      }
      if(!doc)throw Error('O editor não confirmou a abertura. Volte à biblioteca e tente novamente.');
      docs.set(String(doc.id),{id,name,revision});
      say('Documento aberto da nuvem');
    }finally{opening=false;retry.disabled=false;lock.remove();}
  }
  canvas.addEventListener('wordcraft:failed',event=>say(event.detail?.error||'Falha ao iniciar o editor.',true));
  canvas.addEventListener('wordcraft:ready',async()=>{
    if(ready)return;ready=true;
    try{
      const mode=query.get('theme');
      if(['light','dark'].includes(mode))await window.wordcraft.execute('ui.theme',{value:mode});
      const id=query.get('cloud');
      if(id){
        if(!/^[a-f0-9]{32}$/.test(id))throw Error('Documento inválido.');
        await openCloud(id);
      }else if(query.get('nolvya')==='new'){await window.wordcraft.execute('file.new',{});}
      await session();
      if(!id)say('Nuvem conectada · Salvar no Nolvya');
    }catch(error){say(error.message||'Nuvem indisponível.',true);}
    finally{retry.disabled=false;}
  });
})();

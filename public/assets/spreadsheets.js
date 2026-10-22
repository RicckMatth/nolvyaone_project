/* Nolvya One / Spreadsheets. Progressive enhancement, no frontend framework.
 * Data lives in a versioned MySQL aggregate. No fake offline persistence.
 */
(function (root) {
  "use strict";
  const endpoint = "/api/spreadsheets.php";
  const formula = root.NolvyaFormulas;
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g,
    char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const escapeAttr = escapeHTML;
  const writable = () => ["owner","admin","member"].includes(root.__NOLVYA_BOOTSTRAP__?.workspace?.role);
  const blank = () => ({sheets:[{id:"sheet1",name:"Folha 1",cells:{}}]});
  let container, context={}, item=null, items=[], activeIndex=0, dirty=false, saving=false,
      blocked=false, revision=0, timer=null, renderId=0, undoStack=[], redoStack=[], selected="A1";
  const projectList = () => Array.isArray(context.projects) ? context.projects : [];
  const canEdit = () => writable() && !context.historical && !blocked;
  const byId = id => container?.querySelector("#" + id);
  const stateKey = () => "nolvya:sheet-draft:" + (root.__NOLVYA_BOOTSTRAP__?.workspace?.publicId || "local") + ":" + item?.id;
  const label = value => escapeHTML(value || "Sem nome");
  function status(message, tone) {
    const element=byId("sheetSaveStatus");
    if (element) { element.textContent=message; element.dataset.tone=tone || ""; }
  }
  function persistDraft() {
    if (!item || !dirty) return;
    try { sessionStorage.setItem(stateKey(), JSON.stringify({
      id:item.id, version:item.version, title:item.title, data:item.data,
      projectId:item.projectId, savedLocallyAt:new Date().toISOString()
    })); }
    catch(e) { status("Sem espaço para rascunho local: exporte a planilha.","warn"); }
  }
  function clearDraft() { try { sessionStorage.removeItem(stateKey()); } catch(e) {} }
  function schedule() {
    if (!canEdit() || !item) return;
    dirty=true; revision++; persistDraft();
    status("Alterações ainda não salvas", "warn");
    clearTimeout(timer);
    timer=setTimeout(save, 650);
  }
  async function call(method, payload, id) {
    const options={method, credentials:"same-origin", headers:{"Accept":"application/json"}};
    if (method==="POST") {
      options.headers["Content-Type"]="application/json";
      options.headers["X-CSRF-TOKEN"]=root.__NOLVYA_BOOTSTRAP__?.csrf || "";
      options.body=JSON.stringify({csrf:root.__NOLVYA_BOOTSTRAP__?.csrf, ...payload});
    }
    const response=await fetch(endpoint + (id ? "?id=" + encodeURIComponent(id) : ""), options);
    const data=await response.json().catch(() => ({}));
    if (!response.ok) {
      const error=new Error(data.message || ({
        MIGRATION_REQUIRED:"Instale a migração SQL de planilhas antes de utilizar o editor.",
        CONFLICT:"Outra aba alterou esta planilha. Exporte seu rascunho e recarregue.",
        FORBIDDEN:"Seu perfil não permite alterar planilhas.",
        NOT_FOUND:"Esta planilha não está disponível."
      }[data.error] || "Falha de comunicação com o servidor."));
      error.status=response.status; error.code=data.error;
      throw error;
    }
    return data;
  }
  async function save() {
    if (!item || !dirty || saving || !canEdit()) return;
    saving=true;
    const savingItem=item;
    const sentRevision=revision, payload={
      action:"save", id:item.id, version:item.version, title:item.title,
      projectId:item.projectId || null, favorite:!!item.favorite, archived:!!item.archived,
      data:JSON.parse(JSON.stringify(item.data))
    };
    status("Salvando no servidor...");
    try {
      const result=await call("POST",payload);
      savingItem.version=result.version;
      if (item !== savingItem) { try { sessionStorage.removeItem("nolvya:sheet-draft:" + (root.__NOLVYA_BOOTSTRAP__?.workspace?.publicId || "local") + ":" + savingItem.id); } catch(e) {} return; }
      if (revision===sentRevision) {
        dirty=false; clearDraft(); status("Salvo no servidor", "ok");
      } else {
        dirty=true; persistDraft(); status("Novas alterações pendentes", "warn");
      }
    } catch(error) {
      if(error.status===409) {
        blocked=true; clearTimeout(timer); status("Conflito: exporte o rascunho antes de recarregar","error");
        showError(error.message,true);
      } else {
        status("Falha ao salvar. Rascunho preservado nesta aba.","error");
        showError(error.message,true);
      }
    } finally {
      saving=false;
      if (dirty && canEdit() && revision !== sentRevision) schedule();
    }
  }
  function showError(message, canExport=false) {
    const host=byId("sheetNotice");
    if(!host) return;
    host.innerHTML='<div class="ns-alert" role="alert">'+escapeHTML(message)+
      (canExport ? ' <button type="button" data-sheet-action="export-json">Baixar rascunho JSON</button>' : "")+'</div>';
  }
  function icon() { return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 3v18M9 15h12"/></svg>'; }
  function projectOptions(selectedProject) {
    return '<option value="">Sem projeto vinculado</option>'+projectList()
      .filter(p=>p && p.id).map(p=>'<option value="'+escapeAttr(p.id)+'"'+(p.id===selectedProject?' selected':'')+'>'+label(p.name||p.title)+'</option>').join("");
  }
  function header(heading, sub, actionMarkup) {
    return '<div class="ns-heading"><div class="ns-heading-title"><span class="ns-heading-icon">'+icon()+'</span><div><span class="ns-eyebrow">NOLVYA / WORKSPACE</span><h1>'+escapeHTML(heading)+'</h1><p>'+escapeHTML(sub)+'</p></div></div><div class="ns-heading-actions">'+(actionMarkup||"")+'</div></div>';
  }
  function emptyOrError(error) {
    if (!container) return;
    container.innerHTML=header("Planilhas","Dados organizados, relacionados aos seus projetos.")+
      '<section class="ns-card ns-empty" role="alert"><h2>Não foi possível carregar as planilhas</h2><p>'+
      escapeHTML(error.message || error)+'</p><button type="button" data-sheet-action="retry">Tentar novamente</button></section>';
  }
  function listMarkup(search="") {
    const visible=items.filter(row=>{
      const text=(row.title+" "+(projectList().find(p=>p.id===row.projectId)?.name || "")).toLowerCase();
      return text.includes(search.toLowerCase());
    });
    return '<div class="ns-table-wrap"><table class="ns-list"><thead><tr><th>Nome</th><th>Projeto vinculado</th><th>Atualização</th><th>Versão</th><th>Ações</th></tr></thead><tbody>'+
      visible.map(row=>'<tr><td><a class="ns-list-name" href="#/spreadsheets/'+encodeURIComponent(row.id)+'">'+(row.favorite ? '★ ' : '')+label(row.title)+'</a></td>'+
       '<td>'+label(projectList().find(p=>p.id===row.projectId)?.name || "—")+'</td>'+
       '<td>'+escapeHTML(row.updatedAt||"—")+'</td><td>'+escapeHTML(row.version)+'</td>'+
       '<td><a href="#/spreadsheets/'+encodeURIComponent(row.id)+'">Abrir</a></td></tr>').join("")+
      '</tbody></table></div>'+(visible.length?"":'<div class="ns-empty">Nenhuma planilha encontrada. Crie a primeira para começar.</div>');
  }
  async function list() {
    const run=renderId;
    try {
      const result=await call("GET");
      if(run!==renderId || !location.hash.startsWith("#/spreadsheets"))return;
      items=result.items || []; item=null; dirty=false; blocked=false;
      if(!container) return;
      container.innerHTML=header("Planilhas","Crie tabelas, calcule resultados e conecte informações aos projetos.",
        writable()?'<button class="ns-primary" data-sheet-action="new">+ Nova planilha</button>':"")+
        '<section class="ns-card"><div class="ns-filter"><label for="nsSearch">Buscar planilhas</label>'+
        '<input id="nsSearch" type="search" placeholder="Nome ou projeto" autocomplete="off">'+
        '<span>'+items.length+' planilha(s)</span></div><div id="nsList">'+listMarkup()+'</div></section>';
    } catch(error){ emptyOrError(error); }
  }
  async function open(id) {
    const run=renderId;
    try {
      const result=await call("GET",null,id);
      if(run!==renderId || !location.hash.startsWith("#/spreadsheets"))return;
      item=result.item;
      if (!item || !item.data || !Array.isArray(item.data.sheets)) throw Error("Estrutura inválida no servidor.");
      item.data.sheets.forEach(s=>{ if (!s.cells || Array.isArray(s.cells)) s.cells=Object.assign({},s.cells||{}); });
      activeIndex=0; undoStack=[];redoStack=[];selected="A1";dirty=false;blocked=false;revision=0;
      editor();
      try {
        if (sessionStorage.getItem(stateKey())) showError(
          "Existe um rascunho anterior não confirmado nesta aba. Baixe o JSON antes de editar ou descarte-o conscientemente.",true);
      } catch(e) {}
    } catch(error) { emptyOrError(error); }
  }
  function selectedSheet(){ return item.data.sheets[activeIndex]; }
  function draftCell(ref) { return String(selectedSheet()?.cells?.[ref] ?? ""); }
  function cellDisplay(ref) {
    const value=draftCell(ref);
    return value.startsWith("=") ? String(formula.calculate(selectedSheet().cells,ref)) : value;
  }
  function gridMarkup() {
    const cols=12, rows=40, names=Array.from({length:cols},(_,i)=>formula.colLabel(i+1));
    let html='<table class="ns-grid" role="grid" aria-label="Grade de planilha"><thead><tr><th class="ns-corner"></th>'+
      names.map(c=>'<th scope="col">'+c+'</th>').join("")+'</tr></thead><tbody>';
    for(let r=1;r<=rows;r++){
      html+='<tr><th scope="row">'+r+'</th>';
      for(const col of names) {
        const ref=col+r;
        html+='<td><input type="text" data-sheet-cell="'+ref+'" aria-label="Célula '+ref+'"'+
          (canEdit()?'':' readonly')+' value="'+escapeAttr(cellDisplay(ref))+'" spellcheck="false" autocomplete="off"></td>';
      }
      html+='</tr>';
    }
    return html+'</tbody></table>';
  }
  function editor() {
    if(!container || !item) return;
    const write=canEdit();
    const disabled=write?'':' disabled';
    container.innerHTML=header("Editor de planilhas","Salvamento versionado · histórico preservado",
      '<a class="ns-back" href="#/spreadsheets">← Biblioteca</a>')+
      '<section class="ns-editor ns-card"><div class="ns-document-bar">'+
      '<label class="ns-title-label">Nome da planilha<input id="nsTitle" maxlength="160"'+
      (write?'':' readonly')+' value="'+escapeAttr(item.title)+'"></label>'+
      '<label class="ns-project-label">Projeto vinculado<select id="nsProject"'+disabled+'>'+projectOptions(item.projectId)+'</select></label>'+
      '<div class="ns-document-actions"><span class="ns-status" id="sheetSaveStatus" role="status">Salvo no servidor</span>'+
      (write?'<button type="button" data-sheet-action="favorite">'+(item.favorite?'★ Favorito':'☆ Favoritar')+'</button>'+
      '<button type="button" data-sheet-action="archive">'+(item.archived?'Desarquivar':'Arquivar')+'</button>'+
      '<button class="ns-primary" type="button" data-sheet-action="save">Salvar</button>'+
      '<button type="button" data-sheet-action="delete" class="ns-danger">Excluir</button>':'<span class="ns-readonly">Somente leitura</span>')+'</div></div>'+
      '<div id="sheetNotice"></div>'+
      '<div class="ns-toolbar">'+
      (write?'<button type="button" data-sheet-action="undo" title="Desfazer">↶ Desfazer</button>'+
      '<button type="button" data-sheet-action="redo" title="Refazer">↷ Refazer</button>':'')+
      '<button type="button" data-sheet-action="export-csv">Exportar CSV</button>'+
      '<button type="button" data-sheet-action="export-json">Exportar JSON</button>'+
      (write?'<label class="ns-import">Importar CSV<input type="file" accept=".csv,text/csv" id="nsImport"></label>':'')+
      '<span class="ns-toolbar-hint">Enter ↵ · Tab ⇥ · Ctrl+V para colar intervalo</span></div>'+
      '<div class="ns-formula-bar"><strong id="nsSelected" aria-live="polite">'+selected+'</strong>'+
      '<span aria-hidden="true">ƒx</span><input id="nsFormula" aria-label="Barra de fórmulas"'+
      (write?'':' readonly')+' value="'+escapeAttr(draftCell(selected))+'"></div>'+
      '<div class="ns-grid-scroll">'+gridMarkup()+'</div>'+
      '<div class="ns-tabs" role="tablist" aria-label="Folhas">'+
      item.data.sheets.map((s,i)=>'<button role="tab" aria-selected="'+(i===activeIndex)+'" data-sheet-tab="'+i+'" class="'+(i===activeIndex?'active':'')+'">'+label(s.name)+'</button>').join("")+
      (write?'<button data-sheet-action="add-tab" title="Nova folha">+ Folha</button>':'')+
      '</div></section>';
  }
  function reformatGrid() {
    const cells=selectedSheet().cells;
    container?.querySelectorAll("[data-sheet-cell]").forEach(input=>{
      if (document.activeElement!==input) {
        const raw=String(cells[input.dataset.sheetCell] ?? "");
        input.value=raw.startsWith("=") ? String(formula.calculate(cells,input.dataset.sheetCell)) : raw;
      }
    });
  }
  function select(ref) {
    selected=ref;
    if(byId("nsSelected")) byId("nsSelected").textContent=ref;
    if(byId("nsFormula")) byId("nsFormula").value=draftCell(ref);
  }
  function setCell(ref,value) {
    if(!canEdit() || !item) return;
    const sheet=selectedSheet(), prior=String(sheet.cells[ref] ?? "");
    value=String(value).slice(0,1000);
    if(prior===value) return;
    undoStack.push({index:activeIndex,ref,prior,next:value});
    if(undoStack.length>100) undoStack.shift();
    redoStack=[];
    if(value==="") delete sheet.cells[ref]; else sheet.cells[ref]=value;
    schedule();reformatGrid();
    if(selected===ref && byId("nsFormula") && document.activeElement!==byId("nsFormula"))
      byId("nsFormula").value=value;
  }
  function undoOrRedo(isRedo) {
    if(!canEdit()) return;
    const source=isRedo?redoStack:undoStack,other=isRedo?undoStack:redoStack;
    const entry=source.pop();if(!entry)return;
    const sheet=item.data.sheets[entry.index]; if(!sheet)return;
    const value=isRedo?entry.next:entry.prior;
    if(value==="") delete sheet.cells[entry.ref];else sheet.cells[entry.ref]=value;
    other.push(entry);activeIndex=entry.index;schedule();editor();
  }
  function blobSave(filename,mime,contents) {
    const blob=new Blob([contents],{type:mime});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function exportData(json) {
    if(!item)return;
    if(json) {
      blobSave("planilha-"+item.id+".json","application/json",JSON.stringify({
        id:item.id,version:item.version,title:item.title,projectId:item.projectId,data:item.data
      },null,2));
      return;
    }
    const sheet=selectedSheet();
    let rows=[];
    for(let r=1;r<=40;r++) {
      const cols=[];
      for(let c=1;c<=12;c++) {
        const value=String(sheet.cells[formula.colLabel(c)+r]??"");
        // Prevent spreadsheet formula injection when CSV is opened in Excel/LibreOffice.
        const safe=/^[\s]*[=+@-]/.test(value) ? "'"+value : value;
        cols.push('"'+safe.replace(/"/g,'""')+'"');
      }
      rows.push(cols.join(","));
    }
    blobSave("planilha-"+sheet.id+".csv","text/csv;charset=utf-8","\ufeff"+rows.join("\r\n"));
  }
  function decodeCSV(text) {
    const rows=[], current=[]; let field="",quoted=false;
    const data=text.replace(/^\ufeff/,"");
    for(let i=0;i<data.length;i++) {
      const ch=data[i];
      if(ch==='"') {
        if(quoted && data[i+1]==='"'){field+='"';i++;}
        else quoted=!quoted;
      } else if(!quoted && (ch===',' || ch===';' || ch==='\n' || ch==='\r')){
        if(ch===','||ch===';'){ current.push(field);field=""; }
        else { if(ch==='\r'&&data[i+1]==='\n')i++;current.push(field);rows.push([...current]);current.length=0;field=""; }
      } else field+=ch;
    }
    current.push(field);rows.push(current);
    return rows;
  }
  async function importCSV(input) {
    if(!canEdit() || !input.files?.[0])return;
    const file=input.files[0];
    if(file.size>1024*1024){showError("CSV excede 1 MB.");return;}
    try {
      const data=decodeCSV(await file.text());
      const sheet=selectedSheet();
      if(!confirm("Substituir os valores da folha atual pelos dados do CSV?"))return;
      const next={};
      data.slice(0,40).forEach((row,r)=>row.slice(0,12).forEach((value,c)=>{
        if(value!=="")next[formula.colLabel(c+1)+(r+1)]=value.slice(0,1000);
      }));
      sheet.cells=next;undoStack=[];redoStack=[];schedule();editor();
    }catch(e){showError("Não foi possível importar o CSV: "+e.message);}
  }
  async function create() {
    if(!canEdit() && !writable())return;
    try {
      const result=await call("POST",{action:"create",title:"Nova planilha",projectId:null});
      location.hash="/spreadsheets/"+encodeURIComponent(result.item.id);
    }catch(error){showError(error.message);}
  }
  async function remove() {
    if(!canEdit() || !confirm("Excluir esta planilha? Ela ficará preservada no banco para recuperação administrativa."))return;
    try {
      if(dirty) await save();
      if(dirty || blocked) return;
      await call("POST",{action:"delete",id:item.id,version:item.version});
      clearDraft();location.hash="/spreadsheets";
    }catch(error){showError(error.message,true);}
  }
  function interact(event) {
    const target=event.target;
    const cell=target.closest?.("[data-sheet-cell]");
    if(event.type==="focusin" && cell) {
      select(cell.dataset.sheetCell);
      cell.value=draftCell(selected);
      return;
    }
    if(event.type==="focusout" && cell) {
      setCell(cell.dataset.sheetCell,cell.value);
      cell.value=cellDisplay(cell.dataset.sheetCell);
      return;
    }
    if(event.type==="keydown" && cell && event.key==="Enter") {
      event.preventDefault();
      const parts=formula.cellParts(cell.dataset.sheetCell);
      const next=byId("nsGridHidden") || container.querySelector('[data-sheet-cell="'+formula.colLabel(parts.col)+Math.min(40,parts.row+1)+'"]');
      next?.focus();next?.select();
      return;
    }
    if(event.type==="paste" && cell && canEdit()) {
      const text=event.clipboardData?.getData("text/plain") || "";
      if(!/[\t\n]/.test(text))return;
      event.preventDefault();
      const start=formula.cellParts(cell.dataset.sheetCell), lines=text.replace(/\r/g,"").split("\n");
      lines.slice(0,40).forEach((line,row)=>{
        line.split("\t").slice(0,12).forEach((value,col)=>{
          if(start.row+row<=40 && start.col+col<=12)
            setCell(formula.colLabel(start.col+col)+(start.row+row),value);
        });
      });
      reformatGrid();return;
    }
    if(event.type==="input" && target.id==="nsSearch"){
      if(byId("nsList"))byId("nsList").innerHTML=listMarkup(target.value);
    }
    if(event.type==="change" && item && canEdit()){
      if(target.id==="nsTitle"){ item.title=target.value.slice(0,160);schedule(); }
      if(target.id==="nsProject"){ item.projectId=target.value||null;schedule(); }
      if(target.id==="nsFormula"){ setCell(selected,target.value);reformatGrid(); }
      if(target.id==="nsImport"){ importCSV(target); }
    }
    if(event.type!=="click")return;
    const tab=target.closest?.("[data-sheet-tab]");
    if(tab){activeIndex=Number(tab.dataset.sheetTab);selected="A1";editor();return;}
    const button=target.closest?.("[data-sheet-action]");
    if(!button)return;
    const action=button.dataset.sheetAction;
    if(action==="retry")return render(container,context);
    if(action==="new")return create();
    if(action==="save"){clearTimeout(timer);return save();}
    if(action==="delete")return remove();
    if(action==="favorite" && canEdit()){item.favorite=!item.favorite;schedule();editor();return;}
    if(action==="archive" && canEdit()){item.archived=!item.archived;schedule();editor();return;}
    if(action==="export-csv")return exportData(false);
    if(action==="export-json")return exportData(true);
    if(action==="undo")return undoOrRedo(false);
    if(action==="redo")return undoOrRedo(true);
    if(action==="add-tab" && canEdit()) {
      if(item.data.sheets.length>=10){showError("Limite de 10 folhas atingido.");return;}
      item.data.sheets.push({id:"sheet"+Date.now(),name:"Folha "+(item.data.sheets.length+1),cells:{}});
      activeIndex=item.data.sheets.length-1;schedule();editor();
    }
  }
  function render(element,ctx={}) {
    renderId++;
    clearTimeout(timer);
    container=element;context=ctx;
    item=null;dirty=false;blocked=false;undoStack=[];redoStack=[];
    if(!container)return;
    container.innerHTML='<div class="ns-loading" role="status">Carregando planilhas...</div>';
    const path=location.hash.replace(/^#\/?/,"").split("?")[0].split("/");
    if(path[0]==="spreadsheets" && /^[a-f0-9]{32}$/.test(path[1]||""))open(path[1]);
    else list();
  }
  function cleanup(){
    clearTimeout(timer);
    if(dirty) {
      persistDraft();
      if(!saving && canEdit()) void save();
    }
    renderId++;
  }
  document.addEventListener("click",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  document.addEventListener("input",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  document.addEventListener("change",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  document.addEventListener("focusin",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  document.addEventListener("focusout",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  document.addEventListener("keydown",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  document.addEventListener("paste",event=>{
    if(container && container.contains(event.target) && location.hash.startsWith("#/spreadsheets"))interact(event);
  });
  async function mountProjectLinks(projectId, historical=false) {
    const main=document.querySelector("#main");
    if (!main || !projectId || main.querySelector("#nsProjectSheets")) return;
    const section=document.createElement("section");
    section.id="nsProjectSheets";
    section.className="ns-project-widget";
    section.innerHTML='<div class="ns-project-widget-head"><div><span class="ns-eyebrow">DOCUMENTOS CONECTADOS</span>'+
      '<h2>Planilhas deste projeto</h2><p>Dados vinculados ao projeto atual</p></div>'+
      (writable()&&!historical?'<button type="button" class="ns-primary" id="nsProjectCreate">+ Planilha</button>':"")+'</div>'+
      '<div id="nsProjectSheetList" role="status">Buscando planilhas vinculadas...</div>';
    main.appendChild(section);
    const create=section.querySelector("#nsProjectCreate");
    if(create)create.addEventListener("click",async ()=>{
      create.disabled=true;
      try {
        const result=await call("POST",{action:"create",title:"Planilha do projeto",projectId});
        location.hash="/spreadsheets/"+encodeURIComponent(result.item.id);
      }catch(error){
        const target=section.querySelector("#nsProjectSheetList");
        if(target)target.textContent=error.message;
        create.disabled=false;
      }
    });
    try {
      const result=await call("GET");
      if(!section.isConnected)return;
      const linked=(result.items||[]).filter(sheet=>sheet.projectId===projectId && !Number(sheet.archived));
      const target=section.querySelector("#nsProjectSheetList");
      if(target)target.innerHTML=linked.length
        ?linked.map(sheet=>'<a class="ns-project-sheet-link" href="#/spreadsheets/'+encodeURIComponent(sheet.id)+'">'+
          icon()+'<span>'+escapeHTML(sheet.title)+'</span><small>Versão '+escapeHTML(sheet.version)+'</small></a>').join("")
        :'<p class="ns-project-sheet-empty">Nenhuma planilha vinculada ainda.</p>';
    }catch(error){
      const target=section.querySelector("#nsProjectSheetList");
      if(target)target.textContent=error.message;
    }
  }
  async function mountHomeRecents() {
    const main=document.querySelector("#main");
    if(!main || main.querySelector("#nsHomeSheets"))return;
    const section=document.createElement("section");
    section.className="ns-home-widget";section.id="nsHomeSheets";
    section.innerHTML='<div class="ns-home-head"><div><span class="ns-eyebrow">WORKSPACE</span>'+
      '<h2>Planilhas recentes</h2><p>Continue de onde parou, com dados salvos no servidor.</p></div>'+
      '<a class="ns-back" href="#/spreadsheets">Ver todas →</a></div>'+
      '<div class="ns-home-content" role="status">Carregando...</div>';
    main.appendChild(section);
    try {
      const result=await call("GET");
      if(!section.isConnected)return;
      const target=section.querySelector(".ns-home-content"),recent=(result.items||[])
        .filter(sheet=>!Number(sheet.archived)).slice(0,4);
      if(target)target.innerHTML=recent.length
        ?recent.map(sheet=>'<a class="ns-home-link" href="#/spreadsheets/'+encodeURIComponent(sheet.id)+'">'+
          '<span class="ns-home-icon">'+icon()+'</span><strong>'+escapeHTML(sheet.title)+'</strong>'+
          '<small>'+escapeHTML(sheet.updatedAt||"")+'</small></a>').join("")
        :'<p>Ainda não existem planilhas. Acesse Planilhas para criar a primeira.</p>';
    }catch(error){
      const target=section.querySelector(".ns-home-content");
      if(target)target.textContent=error.message;
    }
  }
  root.NolvyaSheets=Object.freeze({render,cleanup,mountProjectLinks,mountHomeRecents});
})(window);

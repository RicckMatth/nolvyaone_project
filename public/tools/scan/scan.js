"use strict";
const $=id=>document.getElementById(id);
const pages=[];let busy=false;
const root=new URL("./",location.href);
const assets=new URL("ocr-v1/",root);
const scripts=new Map();
function loadScript(name,globalName){
  if(window[globalName])return Promise.resolve(window[globalName]);
  if(!scripts.has(name))scripts.set(name,new Promise((resolve,reject)=>{
    const s=document.createElement("script");s.src=new URL(name,assets).href;
    s.onload=()=>window[globalName]?resolve(window[globalName]):reject(Error("Biblioteca não inicializada."));
    s.onerror=()=>{s.remove();reject(Error("Motor indisponível. Verifique a publicação e a conexão."))};document.head.append(s);
  }).catch(e=>{scripts.delete(name);throw e}));
  return scripts.get(name);
}
function msg(s,v=null){$("status").textContent=s;$("progress").hidden=v===null;if(v!==null)$("progress").value=Math.max(0,Math.min(1,v))}
function result(s){$("result").textContent=s}
function lock(v){busy=v;document.querySelectorAll("button,input,textarea,select").forEach(e=>e.disabled=v)}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function button(text,fn,cls){const b=el("button",text,cls);b.type="button";b.onclick=()=>{if(!busy)fn()};return b}
function add(files){if(busy)return;let skipped=0;for(const file of files){if(pages.length>=10||file.size>20*1024*1024||(!file.type.startsWith("image/")&&!/\.(jpe?g|png|webp|heic|heif|bmp|tiff?)$/i.test(file.name))){skipped++;continue}pages.push({name:file.name,url:URL.createObjectURL(file),rotation:0,rows:[],confidence:null,contrast:true})}paint();msg(skipped?"Algumas imagens não foram adicionadas: confira o formato, 20 MB e limite de 10 páginas.":"Documento adicionado. Selecione Extrair dados.")}
function width(p){return Math.max(1,...p.rows.map(r=>r.length))}
function paint(){
  const host=$("pages");host.replaceChildren();
  pages.forEach((p,i)=>{
    const card=el("section",undefined,"panel"),head=el("div",undefined,"page-head");head.append(el("h2","Página "+(i+1)+" · "+p.name),button("Remover",()=>{if(p.url)URL.revokeObjectURL(p.url);pages.splice(i,1);paint()}));card.append(head);
    if(p.url){
      const preview=el("div",undefined,"preview"),img=el("img");img.src=p.url;img.alt="Documento original";img.style.transform="rotate("+p.rotation+"deg)";preview.append(img);card.append(preview);
      const a=el("div",undefined,"actions"),label=el("label",undefined,"check"),check=el("input");check.type="checkbox";check.checked=p.contrast;check.onchange=()=>p.contrast=check.checked;label.append(check,"Melhorar contraste");
      a.append(button("Girar 90°",()=>{p.rotation=(p.rotation+90)%360;paint()}),button(p.rows.length?"Ler novamente":"Extrair dados",()=>{if(!p.rows.length||confirm("Substituir os dados revisados desta página?"))read(p)},"primary"),label);card.append(a);
    }
    card.append(el("p",p.confidence===null?"Revise os dados ou edite a tabela manualmente.":"Confiança média do OCR: "+Math.round(p.confidence)+"%. Confira especialmente valores e alinhamento."));
    const review=el("div",undefined,"review"),table=el("table"),body=el("tbody"),w=width(p),heading=el("tr");heading.append(el("th","#"));
    for(let c=0;c<w;c++){const th=el("th");th.append(el("span",String(c+1)+" "),button("×",()=>{if(w<=1)return;p.rows.forEach(r=>r.splice(c,1));paint()}));heading.append(th)}heading.append(el("th","Linha"));body.append(heading);
    p.rows.forEach((r,ri)=>{const tr=el("tr");tr.append(el("th",String(ri+1)));for(let c=0;c<w;c++){const td=el("td"),input=el("input");input.value=r[c]??"";input.maxLength=2000;input.setAttribute("aria-label","Página "+(i+1)+", linha "+(ri+1)+", coluna "+(c+1));input.oninput=()=>r[c]=input.value;td.append(input);tr.append(td)}const td=el("td");td.append(button("Excluir",()=>{p.rows.splice(ri,1);paint()}));tr.append(td);body.append(tr)});
    table.append(body);review.append(table);card.append(review);
    const actions=el("div",undefined,"actions");actions.append(button("+ Linha",()=>{if(p.rows.length>=300)return msg("Limite de 300 linhas por página.");p.rows.push(Array(w).fill(""));paint()}),button("+ Coluna",()=>{if(w>=30)return msg("Limite de 30 colunas por página.");if(!p.rows.length)p.rows.push([""]);p.rows.forEach(r=>{while(r.length<w)r.push("");r.push("")});paint()}),button("Editar texto TSV",()=>{if(card.querySelector("textarea"))return;const area=el("textarea");area.value=p.rows.map(r=>r.join("\t")).join("\n");area.setAttribute("aria-label","Texto separado por tabulações");const b=button("Aplicar texto",()=>{const rows=area.value.split(/\r?\n/).map(s=>s.split("\t"));if(!validSize(rows))return msg("Use até 300 linhas, 30 colunas e 2.000 caracteres por célula.");p.rows=rows;paint()});card.append(area,b);area.focus()}));card.append(actions);host.append(card);
  });
}
function validSize(rows){return rows.length<=300&&rows.every(r=>r.length<=30&&r.every(v=>String(v??"").length<=2000))}
async function canvas(p){const img=new Image();img.src=p.url;await img.decode();const maxDim=Math.max(img.naturalWidth,img.naturalHeight);const s=maxDim<1800?Math.min(2.5,2000/maxDim):Math.min(1,2600/maxDim);const w=Math.max(1,Math.round(img.naturalWidth*s)),h=Math.max(1,Math.round(img.naturalHeight*s)),c=document.createElement("canvas");c.width=p.rotation%180?h:w;c.height=p.rotation%180?w:h;const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.translate(c.width/2,c.height/2);ctx.rotate(p.rotation*Math.PI/180);if(p.contrast)ctx.filter="grayscale(1) contrast(1.45) brightness(1.05)";ctx.drawImage(img,-w/2,-h/2,w,h);return c}
async function read(p){lock(true);msg("Preparando reconhecimento…",0);let worker;try{
  const image=await canvas(p),T=await loadScript("tesseract.min.js","Tesseract");
  worker=await T.createWorker("por+eng",1,{workerPath:new URL("worker.min.js",assets).href,corePath:assets.href.replace(/\/$/,""),langPath:assets.href.replace(/\/$/,""),workerBlobURL:false,logger:m=>msg(m.status==="recognizing text"?"Reconhecendo texto…":"Carregando motor OCR…",m.progress||0)});
  await worker.setParameters({tessedit_pageseg_mode:"6",preserve_interword_spaces:"1",user_defined_dpi:"300"});
  const {data}=await worker.recognize(image);const rows=rowsFromOCR(data);
  if(!rows.some(r=>r.some(v=>String(v??"").trim())))throw Error("Nenhum texto encontrado. Tente outra foto ou desative o contraste.");
  if(!validSize(rows))throw Error("Documento excede 300 linhas, 30 colunas ou 2.000 caracteres por célula. Fotografe em partes.");
  p.rows=rows;p.confidence=data.confidence;msg("Leitura concluída. Revise as células.");
}catch(e){msg(e.message||"Não foi possível ler a imagem. Tente JPG ou PNG.")}finally{if(worker)try{await worker.terminate()}catch(_){}lock(false);paint()}}
function checkedPages(){if(!pages.length||pages.some(p=>!validSize(p.rows)||!p.rows.some(r=>r.some(v=>String(v??"").trim()))))throw Error("Extraia ou preencha todas as páginas antes de gerar o arquivo.");return pages}
function filename(ext){return ($("name").value.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,"_").replace(/\.(xlsx|csv)$/i,"")||"Documento digitalizado")+"."+ext}
async function makeExcel(){checkedPages();const Excel=await loadScript("exceljs.min.js","ExcelJS");const book=new Excel.Workbook();for(let i=0;i<pages.length;i++){const p=pages[i],sheet=book.addWorksheet("Página "+(i+1));p.rows.forEach(r=>sheet.addRow(Array.from({length:r.length},(_,j)=>cellValue(r[j],$("convert").checked))));for(let j=1;j<=width(p);j++)sheet.getColumn(j).width=22}return new Blob([await book.xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}
function download(blob,name){const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function saveCloud(blob,name){
 const endpoint="/api/tool-files.php";const resp=await fetch(endpoint+"?tool=gridcraft",{credentials:"same-origin",cache:"no-store"});const info=await resp.json().catch(()=>({}));
 if(!resp.ok||!info.ok||!info.csrf)throw Error("Entre no Nolvya para salvar na nuvem, ou faça download local.");
 if(info.files?.some(f=>f.filename===name)&&!confirm("Já existe um arquivo com esse nome na nuvem. Substituir?"))return false;
 const form=new FormData();form.append("tool","gridcraft");form.append("filename",name);form.append("mime",blob.type);form.append("file",blob,name);
 const post=await fetch(endpoint,{method:"POST",credentials:"same-origin",headers:{"X-CSRF-Token":info.csrf},body:form});const data=await post.json().catch(()=>({}));if(!post.ok||!data.ok)throw Error(data.message||"Falha ao salvar na nuvem. Baixe o Excel para não perder os dados.");return true;
}
async function finish(mode){if(busy)return;lock(true);result("Gerando arquivo…");try{checkedPages();if(mode==="csv"){const csv=pages[0].rows.map(r=>Array.from({length:r.length},(_,i)=>safeCsv(r[i])).join(",")).join("\r\n");download(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}),filename("csv"));result("CSV da primeira página gerado.");return}const blob=await makeExcel(),name=filename("xlsx");if(mode==="cloud"){const ok=await saveCloud(blob,name);result(ok?"Planilha salva na nuvem do Nolvya Sheets. Abra o editor e selecione o arquivo na nuvem, ou baixe uma cópia.":"Salvamento cancelado.");if(ok){const a=el("a"," Abrir Nolvya Sheets ↗");a.href="/tools/gridcraft/index.html";a.target="_blank";a.rel="noopener";$("result").append(a)}}else{download(blob,name);result("Planilha Excel gerada. Abra no Nolvya Sheets ou no Excel.")}}catch(e){result(e.message||"Não foi possível gerar a planilha.")}finally{lock(false)}}
for(const id of ["camera","files"])$(id).onchange=e=>{add([...e.target.files]);e.target.value=""};
$("manual").onclick=()=>{if(busy)return;if(pages.length>=10)return msg("Limite de 10 páginas.");pages.push({name:"Tabela manual",rows:[["Descrição","Valor"],["",""]],confidence:null});paint()};
$("download").onclick=()=>finish("xlsx");$("cloud").onclick=()=>finish("cloud");$("csv").onclick=()=>finish("csv");
window.addEventListener("beforeunload",e=>{if(pages.length){e.preventDefault();e.returnValue=""}});

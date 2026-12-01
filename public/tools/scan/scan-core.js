"use strict";
function rowsFromOCR(data){
  const words=(data.words||[]).filter(w=>w.text?.trim()&&w.bbox&&Number.isFinite(w.bbox.x0)&&Number.isFinite(w.bbox.y0)&&w.bbox.y1>w.bbox.y0);
  if(!words.length)return String(data.text||"").split(/\r?\n/).filter(l=>l.trim()).map(l=>l.trim().split(/\t+| {2,}/));
  const hs=words.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b),h=hs[Math.floor(hs.length/2)]||12;
  const lines=[];
  for(const w of [...words].sort((a,b)=>(a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1))){
    const y=(w.bbox.y0+w.bbox.y1)/2;
    let line=lines.find(l=>Math.abs(l.y-y)<h*.6);
    if(!line){line={y,words:[]};lines.push(line)}
    line.words.push(w);
  }
  const groups=lines.map(l=>{
    const out=[];
    for(const w of l.words.sort((a,b)=>a.bbox.x0-b.bbox.x0)){
      const last=out[out.length-1];
      if(last&&w.bbox.x0-last.end<h*1.1){last.text+=" "+w.text;last.end=w.bbox.x1}
      else out.push({x:w.bbox.x0,end:w.bbox.x1,text:w.text});
    }
    return out;
  });
  const max=Math.max(...groups.map(g=>g.length));
  if(max===1)return groups.map(g=>g.map(v=>v.text));
  // Prefer the most complete row as the initial column geometry. Nearby starts
  // or right-aligned ends are matched, preserving empty cells when possible.
  const anchors=groups.find(g=>g.length===max);
  return groups.map(g=>{
    if(g.length===max)return g.map(v=>v.text);
    const result=Array(max).fill("");
    let prev=-1;
    for(let k=0;k<g.length;k++){
      const v=g[k],upper=max-(g.length-k);
      let best=prev+1,score=Infinity;
      for(let j=prev+1;j<=upper;j++){
        const a=anchors[j],d=Math.min(Math.abs(v.x-a.x),Math.abs(v.end-a.end));
        if(d<score){best=j;score=d}
      }
      result[best]=v.text;prev=best;
    }
    return result;
  });
}

function cellValue(value,convert){
  const v=String(value??"").trim();
  if(!convert)return v;
  const s=v.replace(/^R\$\s*/,"").replace(/\s/g,"");
  if(/^-?(?:0|[1-9]\d{0,2}(?:\.\d{3})+|[1-9]\d*),\d{1,4}$/.test(s)&&s.replace(/\D/g,"").length<=15)return Number(s.replace(/\./g,"").replace(",","."));
  if(/^(?:R\$\s*)?-?(?:0|[1-9]\d{0,11})$/.test(v))return Number(s);
  return v;
}

function safeCsv(value){const s=String(value??"");return '"'+(/^[\s]*[=+\-@]/.test(s)&&!/^[-+]?\d+(?:[.,]\d+)?$/.test(s)?"'"+s:s).replace(/"/g,'""')+'"'}
if(typeof module==="object")module.exports={rowsFromOCR,cellValue,safeCsv};

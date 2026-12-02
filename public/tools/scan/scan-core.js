"use strict";
function cleanWordText(text){
  return String(text??"").replace(/^[|│¦]+|[|│¦]+$/g,"").trim();
}
function isGridArtifact(text){
  return /^[|│¦\[\](){}.,;:_—–\-\\\/]+$/.test(String(text??"").trim())&&!/^\d+$/.test(String(text??"").trim());
}
function rowsFromOCR(data){
  const rawWords=(data.words||[]).filter(w=>w.text?.trim()&&w.bbox&&Number.isFinite(w.bbox.x0)&&Number.isFinite(w.bbox.y0)&&w.bbox.y1>w.bbox.y0&&w.bbox.x1>w.bbox.x0);
  if(!rawWords.length)return String(data.text||"").split(/\r?\n/).filter(l=>l.trim()).map(l=>l.trim().split(/\t+| {2,}/));

  const hs=rawWords.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b),h=hs[Math.floor(hs.length/2)]||12;
  const words=[];
  for(const w of rawWords){
    const raw=w.text.trim();
    if(isGridArtifact(raw)&&w.bbox.x1-w.bbox.x0<h*0.9){
      words.push({split:true,bbox:w.bbox});
      continue;
    }
    const hadLeftPipe=/^[|│¦]/.test(raw);
    const hadRightPipe=/[|│¦]$/.test(raw);
    const cleaned=cleanWordText(raw);
    if(!cleaned)continue;
    words.push({text:cleaned,bbox:w.bbox,hadLeftPipe,hadRightPipe});
  }
  if(!words.some(w=>!w.split))return [];

  // Group words into horizontal lines by vertical midpoint
  const lines=[];
  for(const w of [...words].sort((a,b)=>(a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1))){
    const y=(w.bbox.y0+w.bbox.y1)/2;
    let line=lines.find(l=>Math.abs(l.y-y)<h*0.55);
    if(!line){line={y,words:[]};lines.push(line);}
    line.words.push(w);
  }

  // Merge words within the same cell only when spacing is clearly a word space and no gridline separates them
  const mergeGap=Math.max(2,h*0.62);
  const groups=lines.map(l=>{
    const out=[];
    let forceBreak=false;
    for(const w of l.words.sort((a,b)=>a.bbox.x0-b.bbox.x0)){
      if(w.split){forceBreak=true;continue;}
      const last=out[out.length-1];
      if(!forceBreak&&!w.hadLeftPipe&&last&&!last.hadRightPipe&&(w.bbox.x0-last.end)<mergeGap){
        last.text+=" "+w.text;
        last.end=Math.max(last.end,w.bbox.x1);
        last.hadRightPipe=w.hadRightPipe;
      }else{
        out.push({x:w.bbox.x0,end:w.bbox.x1,text:w.text,hadRightPipe:w.hadRightPipe});
      }
      forceBreak=false;
    }
    return out;
  }).filter(g=>g.length>0);

  if(!groups.length)return [];
  const maxColsInRow=Math.max(...groups.map(g=>g.length));
  if(maxColsInRow===1&&groups.every(g=>g.length===1))return groups.map(g=>[g[0].text]);

  // Build global column bands from all cell X-intervals across all rows
  const allBoxes=groups.flat().map(c=>({x:c.x,end:c.end})).sort((a,b)=>a.x-b.x);
  const tol=Math.max(2,h*0.2);
  const bands=[];
  for(const b of allBoxes){
    const prev=bands[bands.length-1];
    if(prev&&b.x<=prev.end+tol){
      // Only merge if there is real horizontal overlap, not just touching
      const overlap=Math.min(prev.end,b.end)-Math.max(prev.x,b.x);
      if(overlap>=-tol){
        prev.x=Math.min(prev.x,b.x);
        prev.end=Math.max(prev.end,b.end);
        continue;
      }
    }
    bands.push({x:b.x,end:b.end});
  }

  const colCount=Math.max(bands.length,maxColsInRow);
  if(bands.length<colCount){
    // Fallback if bands collapsed below maxColsInRow
    const anchors=groups.find(g=>g.length===maxColsInRow);
    return groups.map(g=>{
      if(g.length===maxColsInRow)return g.map(v=>v.text);
      const result=Array(maxColsInRow).fill("");
      let prev=-1;
      for(let k=0;k<g.length;k++){
        const v=g[k],upper=maxColsInRow-(g.length-k);
        let best=prev+1,score=Infinity;
        for(let j=prev+1;j<=upper;j++){
          const a=anchors[j],d=Math.min(Math.abs(v.x-a.x),Math.abs(v.end-a.end));
          if(d<score){best=j;score=d;}
        }
        result[best]=v.text;prev=best;
      }
      return result;
    });
  }

  // Map each row's cells onto the global column bands in left-to-right order
  const rows=groups.map(g=>{
    const result=Array(bands.length).fill("");
    let minIdx=0;
    for(let k=0;k<g.length;k++){
      const c=g[k];
      const maxIdx=bands.length-(g.length-k);
      let best=minIdx,bestScore=-Infinity;
      for(let j=minIdx;j<=maxIdx;j++){
        const b=bands[j];
        const overlap=Math.min(c.end,b.end)-Math.max(c.x,b.x);
        const dist=Math.abs(((c.x+c.end)/2)-((b.x+b.end)/2));
        const score=overlap>0?overlap*10-dist*0.01:-dist;
        if(score>bestScore){bestScore=score;best=j;}
      }
      result[best]=result[best]?result[best]+" "+c.text:c.text;
      minIdx=best+1;
    }
    return result;
  });

  // Drop completely empty columns if any
  const usedCols=bands.map((_,ci)=>rows.some(r=>r[ci]!==""));
  return rows.map(r=>r.filter((_,ci)=>usedCols[ci]));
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

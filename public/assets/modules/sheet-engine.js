(function(root) {
 'use strict';
 const aliases={SOMA:'SUM','MÉDIA':'AVERAGE',MEDIA:'AVERAGE','CONT.NÚM':'COUNT',CONTNUM:'COUNT',SE:'IF',E:'AND',OU:'OR',ARRED:'ROUND',SOMASE:'SUMIF','CONT.SE':'COUNTIF'};
 const colName=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
 function position(ref){const m=/^\$?([A-Z]{1,2})\$?([1-9]\d{0,2})$/i.exec(ref);if(!m)throw Error('#REF!');return [Number(m[2])-1,[...m[1].toUpperCase()].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1]}
 function parse(text){
  if(text.length>2000)throw Error('#LIMIT!');
  const tokens=[];let i=0;
  const re=/\s+|"(?:[^"]|"")*"|'(?:[^']|'')*'|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|\$?[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_0-9.$]*|<>|<=|>=|[+\-*/^%=<>()!,;:]/y;
  while(i<text.length){re.lastIndex=i;const m=re.exec(text);if(!m)throw Error('#VALUE!');i=re.lastIndex;if(!/^\s+$/.test(m[0]))tokens.push(m[0]);if(tokens.length>500)throw Error('#LIMIT!')}
  let at=0,depth=0;
  function expr(min=0){
   if(++depth>64)throw Error('#LIMIT!');
   let token=tokens[at++],node;
   if(token===undefined)throw Error('#VALUE!');
   if(token==='+'||token==='-')node={type:'unary',op:token,value:expr(5)};
   else if(token==='('){node=expr();if(tokens[at++]!==')')throw Error('#VALUE!')}
   else if(/^"/.test(token))node={type:'literal',value:token.slice(1,-1).replace(/""/g,'"')};
   else if(/^\d|^\.\d/.test(token))node={type:'literal',value:Number(token)};
   else {
    if(tokens[at]==='('){at++;const args=[];if(tokens[at]!==')'){do{args.push(expr());if(![',',';'].includes(tokens[at]))break;at++}while(true)}if(tokens[at++]!==')')throw Error('#VALUE!');node={type:'call',name:aliases[token.toUpperCase()]||token.toUpperCase(),args}}
    else if(['TRUE','FALSE','VERDADEIRO','FALSO'].includes(token.toUpperCase()))node={type:'literal',value:['TRUE','VERDADEIRO'].includes(token.toUpperCase())};
    else {let sheet=null;if(tokens[at]==='!'){sheet=token.startsWith("'")?token.slice(1,-1).replace(/''/g,"'"):token;at++;token=tokens[at++]}
     position(token||'');node={type:'ref',sheet,ref:token.replace(/\$/g,'').toUpperCase()};
     if(tokens[at]===':'){at++;const end=tokens[at++];position(end||'');node={type:'range',sheet,start:node.ref,end:end.replace(/\$/g,'').toUpperCase()}}
    }
   }
   if(tokens[at]==='%'){at++;node={type:'binary',op:'/',a:node,b:{type:'literal',value:100}}}
   const precedence={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'+':2,'-':2,'*':3,'/':3,'^':4};
   while(precedence[tokens[at]]>=min){const op=tokens[at++],p=precedence[op];node={type:'binary',op,a:node,b:expr(op==='^'?p:p+1)}}
   depth--;return node;
  }
  const ast=expr();if(at!==tokens.length)throw Error('#VALUE!');return ast;
 }
 function calculator(book){
  const cache=new Map(),active=new Set();let steps=0;
  const number=v=>{if(typeof v==='number')return v;if(v===''||v===false)return 0;if(v===true)return 1;if(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v)))return Number(v);throw Error('#VALUE!')};
  function tick(){if(++steps>100000)throw Error('#LIMIT!')}
  function sheetBy(name,current){const sheet=name===null?current:book.sheets.find(s=>s.name.toLowerCase()===name.toLowerCase());if(!sheet)throw Error('#REF!');return sheet}
  function cell(sheet,ref){
   tick();const [r,c]=position(ref);if(r>=sheet.rows||c>=sheet.cols)throw Error('#REF!');
   const key=sheet.id+'!'+ref;if(active.has(key))throw Error('#CYCLE!');if(active.size>=64)throw Error('#LIMIT!');if(cache.has(key))return cache.get(key);
   active.add(key);try {const raw=sheet.cells[ref]??'';let value=raw;
    if(raw.startsWith("'"))value=raw.slice(1);else if(raw.startsWith('='))value=evalNode(parse(raw.slice(1)),sheet);else if(raw.trim()!==''&&Number.isFinite(Number(raw)))value=Number(raw);
    if(Array.isArray(value))throw Error('#VALUE!');if(typeof value==='number'&&!Number.isFinite(value))throw Error('#NUM!');cache.set(key,value);return value;
   }finally{active.delete(key)}
  }
  function evalNode(n,s){
   tick();if(n.type==='literal')return n.value;
   if(n.type==='ref')return cell(sheetBy(n.sheet,s),n.ref);
   if(n.type==='range'){const sh=sheetBy(n.sheet,s),[r,c]=position(n.start),[er,ec]=position(n.end);if(er<r||ec<c||er>=sh.rows||ec>=sh.cols||(er-r+1)*(ec-c+1)>25000)throw Error('#REF!');const out=[];for(let y=r;y<=er;y++)for(let x=c;x<=ec;x++)out.push(cell(sh,colName(x)+(y+1)));return out}
   if(n.type==='unary')return (n.op==='-'?-1:1)*number(evalNode(n.value,s));
   if(n.type==='binary'){const a=evalNode(n.a,s),b=evalNode(n.b,s);switch(n.op){case '=':return a===b;case '<>':return a!==b;case '<':return a<b;case '>':return a>b;case '<=':return a<=b;case '>=':return a>=b;case '+':return number(a)+number(b);case '-':return number(a)-number(b);case '*':return number(a)*number(b);case '/':if(number(b)===0)throw Error('#DIV/0!');return number(a)/number(b);case '^':return number(a)**number(b)}}
   if(n.type==='call'){
    if(n.name==='IF'){if(n.args.length<2||n.args.length>3)throw Error('#VALUE!');return evalNode(evalNode(n.args[0],s)?n.args[1]:(n.args[2]||{type:'literal',value:false}),s)}
    const args=n.args.map(a=>evalNode(a,s)),flat=args.flat(),nums=flat.filter(v=>typeof v==='number');
    const sum=values=>values.filter(v=>typeof v==='number').reduce((a,b)=>a+b,0);
    switch(n.name){
     case 'SUM':return sum(flat);case 'AVERAGE':if(!nums.length)throw Error('#DIV/0!');return sum(nums)/nums.length;
     case 'MIN':return nums.length?Math.min(...nums):0;case 'MAX':return nums.length?Math.max(...nums):0;
     case 'COUNT':return nums.length;case 'COUNTA':return flat.filter(v=>v!=='').length;
     case 'AND':return flat.every(Boolean);case 'OR':return flat.some(Boolean);
     case 'ROUND':{if(args.length!==2)throw Error('#VALUE!');const d=number(args[1]);if(!Number.isInteger(d)||Math.abs(d)>12)throw Error('#NUM!');return Math.round(number(args[0])*10**d)/10**d}
     case 'SUMIF':case 'COUNTIF':{
      if(args.length<2||args.length>(n.name==='SUMIF'?3:2))throw Error('#VALUE!');const range=[args[0]].flat(),values=args.length===3?[args[2]].flat():range;if(range.length!==values.length)throw Error('#VALUE!');
      const match=v=>{const criterion=args[1];if(typeof criterion!=='string')return v===criterion;const m=/^(<=|>=|<>|=|<|>)(.*)$/.exec(criterion);if(!m)return String(v).toLowerCase()===criterion.toLowerCase();const rhs=m[2].trim()!==''&&Number.isFinite(Number(m[2]))?Number(m[2]):m[2];switch(m[1]){case '=':return v===rhs;case '<>':return v!==rhs;case '<':return v<rhs;case '>':return v>rhs;case '<=':return v<=rhs;case '>=':return v>=rhs}};
      return range.reduce((total,v,i)=>total+(match(v)?(n.name==='COUNTIF'?1:typeof values[i]==='number'?values[i]:0):0),0)
     }
     default:throw Error('#NAME?');
    }
   }
   throw Error('#VALUE!');
  }
  return {value(sheetId,ref){steps=0;try{const s=book.sheets.find(s=>s.id===sheetId);if(!s)throw Error('#REF!');return cell(s,ref)}catch(e){return /^#/.test(e.message)?e.message:'#VALUE!'}}};
 }
 function csvParse(text){
  if(text.length>1048576)throw Error('CSV excede 1 MiB.');text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],value='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++}else{quoted=false;closed=true}}else value+=c}
   else if(c==='"'&&!value&&!closed)quoted=true;
   else if(c===','||c==='\n'||c==='\r'){row.push(value);value='';closed=false;if(c!==','){rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}}
   else {if(closed)throw Error('CSV inválido após aspas.');value+=c}
   if(rows.length>500||row.length>50||value.length>2000)throw Error('CSV excede os limites de linhas, colunas ou células.');
  }
  if(quoted)throw Error('CSV com aspas não fechadas.');if(value||row.length||closed)rows.push([...row,value]);
  if(rows.length>500||rows.some(r=>r.length>50))throw Error('CSV excede 500 linhas ou 50 colunas.');return rows;
 }
 function csvExport(sheet,calc){const rows=[];for(let r=0;r<sheet.rows;r++){const values=[];for(let c=0;c<sheet.cols;c++){let v=String(calc.value(sheet.id,colName(c)+(r+1)));if(/^[\s\u0000-\u001f]*[=+@-]/.test(v)||/^[\t\r]/.test(v))v="'"+v;values.push('"'+v.replace(/"/g,'""')+'"')}rows.push(values.join(','))}return '\uFEFF'+rows.join('\r\n')}
 const api={colName,position,parse,calculator,csvParse,csvExport};root.NolvyaSheetEngine=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

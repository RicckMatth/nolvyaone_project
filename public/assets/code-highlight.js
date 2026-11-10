/* Small dependency-free, escaped lexical highlighter. It never executes source. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.NolvyaCode=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const keywords=new Set(('const let var function return async await class extends new throw try catch finally if else for while do switch case break continue import export from default true false null undefined this typeof instanceof interface type public private static final void int string bool echo namespace use def lambda self None True False elif with as pass raise except print param begin end select from where join on insert into update delete create table alter drop values set and or not is in order by group having limit union distinct null function foreach done fi then elif sudo').split(' '));
 function highlight(source,language){
  if(language==='text')return escape(source);
  const re=/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|--[^\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b)/g;
  let html='',last=0;for(const match of String(source).matchAll(re)){
   html+=escape(source.slice(last,match.index));const token=match[0];let kind='';
   if(/^(\/\*|\/\/|#|--)/.test(token))kind='comment';else if(/^["'`]/.test(token))kind='string';else if(/^\d/.test(token))kind='number';else if(keywords.has(token)||keywords.has(token.toLowerCase()))kind='keyword';
   html+=kind?'<span class="syntax-'+kind+'">'+escape(token)+'</span>':escape(token);last=match.index+token.length;
  }return html+escape(source.slice(last));
 }
 return {highlight,escape};
});

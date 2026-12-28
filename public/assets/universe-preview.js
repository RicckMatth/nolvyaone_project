(()=>{'use strict';
const nav=document.getElementById('preview-nav'),view=document.getElementById('preview-view');
const tabs=['Visão geral','Projetos','Conhecimento','Linha do tempo'];
const tasks=[{name:'Reunir referências',done:true},{name:'Desenhar a capa',done:false},{name:'Revisar o portfólio',done:false}];let tab=0;
function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
function render(){nav.replaceChildren();tabs.forEach((name,i)=>{const b=el('button',name);b.type='button';b.setAttribute('aria-pressed',String(i===tab));b.onclick=()=>{tab=i;render()};nav.append(b)});view.replaceChildren();
 const completed=tasks.filter(t=>t.done).length;
 if(tab===0||tab===1){view.append(el('h2',tab===0?'Visão geral':'Projeto de exemplo'));const cards=el('div','','cards'),card=el('article','','card');card.append(el('h2','Novo portfólio'),el('p',completed+' de '+tasks.length+' tarefas concluídas'));const bar=el('progress');bar.max=tasks.length;bar.value=completed;bar.setAttribute('aria-label','Progresso do projeto');card.append(bar);cards.append(card);view.append(cards);
  tasks.forEach(t=>{const row=el('label','','task'),c=el('input');c.type='checkbox';c.checked=t.done;c.onchange=()=>{t.done=c.checked;render()};row.append(c,el('span',t.name));view.append(row)});
 }else if(tab===2){view.append(el('h2','Conhecimento conectado'));const card=el('article','','card');card.append(el('h2','Referências do portfólio'),el('p','Anotação de exemplo vinculada ao projeto Novo portfólio.'));view.append(card)}
 else{view.append(el('h2','Linha do tempo'));tasks.forEach(t=>view.append(el('p',(t.done?'Concluída · ':'Pendente · ')+t.name)))}
}
render();
})();

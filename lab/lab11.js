'use strict';
const roomLesson=key=>roomLessons.find(l=>l.key===key);
const roomImage=key=>window.machineShots?.[key]||'3d/preview/'+key+'.webp';
function findLessons(query){
 const term=query.trim().toLowerCase().replace(/\s+/g,'');
 return roomLessons.filter(v=>{
  const text=['实验室11','11号实验室','第11实验室','lab11','3d实验室','3d机械结构','三维机械结构','3d示教室','拆装','爆炸图',v.key,v.name,v.topic,v.tags].join(' ');
  return text.toLowerCase().includes(term)||('3d'+v.name.toLowerCase().replace(/\s+/g,'')).includes(term)
 })
}
function lessonLinks(list){
 return list.map(v=>`<a href="#lab11/${v.key}"><img loading="lazy" width="76" height="54" alt="" src="${roomImage(v.key)}"><span>${v.name}<small>${v.topic}</small></span></a>`).join('')
}
function roomCard(q=''){
 const matches=findLessons(q);
 if(!matches.length)return '';
 return `<section id="lab11Card" class="card labcard room-card">
 <a href="#lab11" class="labhead"><div><small>实验室 11　/　${roomLessons.length} 套装置</small><h2>3D 机械结构</h2></div><span class="pill">进入实验室 ${ic('ArrowRight')}</span></a>
 <div class="room-links">${lessonLinks(matches)}</div></section>`
}
function quickResults(term){
 const s=term.trim().toLowerCase(),modelsFound=seq(50,i=>i+1).filter(i=>(pad(i)+titles[i]+labs[models[i].group][1]).toLowerCase().includes(s));
 const spatial=findLessons(term);
 const rooms=spatial.length?`<div class="quick-room"><a class="title" href="#lab11">${ic('Boxes')}实验室 11 · 3D 机械结构</a><div class="room-links">${lessonLinks(spatial)}</div></div>`:'';
 const flat=modelsFound.length?links(modelsFound):'';
 return (s?rooms+flat:flat+rooms)||'<p>未找到匹配的模型，试试输入机构名称或编号。</p>'
}
function relatedRoom(id){
 const lesson=roomLessons.find(item=>item.model===id);
 return lesson?navlink('lab11/'+lesson.key,'3D · '+lesson.name,'Boxes','btn'):''
}
// A separate document keeps Three.js, its render loop and the solver globals isolated.
// The platform owns history and records the selected lesson, including on file://.
function mountLab11(key){
 const lesson=roomLesson(key)||roomLesson('planet');
 document.body.classList.add('in-lab11');
 const frame=document.createElement('iframe'),options=[lesson.key,+prefs.reduced,+prefs.hc].join(':');
 frame.id='lab11Room';frame.title='实验室 11 · 3D 机械结构';
 const bundle=$('roomBundle');
 if(bundle)frame.srcdoc=bundle.content.textContent.replace('<head>','<head><meta name="lab11" content="'+options+'">');
 else frame.src='3d/index.html?lab11='+options;
 function onMessage(event){
  if(event.source!==frame.contentWindow||event.data?.app!=='mechanics-lab11')return;
  if(location.protocol!=='file:'&&event.origin!==location.origin)return;
  const {action,key,project}=event.data;
  if(action==='directory'){location.hash='home/lab11';return}
  if(action==='projection'){document.body.classList.toggle('room-project',!!project);return}
  const v=roomLesson(key);
  if(!v)return;
  if(action==='related'&&v.model){location.hash='m'+v.model;return}
  if(action!=='lesson')return;
  document.title=v.name+' · 实验室 11 · 机械原理';
  save('last3d',key);save('resume3d',true);
  const hash='#lab11/'+key;
  if(location.hash!==hash){
   try{history.replaceState(history.state,'',hash)}catch{/* Some file viewers disallow history edits. */}
  }
 }
 addEventListener('message',onMessage);
 page.replaceChildren(frame);
 cleanup=()=>{
  removeEventListener('message',onMessage);
  document.body.classList.remove('in-lab11','room-project');
  frame.remove()
 }
}

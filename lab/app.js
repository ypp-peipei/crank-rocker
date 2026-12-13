'use strict';
const $=id=>document.getElementById(id),all=(s,el=document)=>[...el.querySelectorAll(s)],page=$('page');
const ic=k=>`<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><use href="#${k}"/></svg>`;
const btn=(task,label,icon='',cls='',attrs='')=>`<button type="button" data-act="${task}" class="${cls}" ${attrs}>${icon?ic(icon):''}${label}</button>`;
const tool=(task,label,icon,cls='')=>btn(task,'',icon,'sq '+cls,`title="${label}" aria-label="${label}"`);
const head=(icon,title)=>`<h2 class="title">${ic(icon)}${title}</h2>`;
const navlink=(href,name,icon='',cls='')=>`<a class="${cls}" href="#${href}">${icon?ic(icon):''}${name}</a>`;
const opts=(items,sel=0)=>items.map((v,i)=>`<option value="${i}" ${i===sel?'selected':''}>${esc(v)}</option>`).join('');
const seg=(items,task,sel=0)=>`<div class="segment">${items.map((k,i)=>btn(task+':'+i,k,'',i===sel?'active':'',`aria-pressed="${sel===i}"`)).join('')}</div>`;
const storageKey='kinlab.v1.';
function load(key,d=null){try{return JSON.parse(localStorage.getItem(storageKey+key))??d}catch{return d}}
function save(key,value){try{localStorage.setItem(storageKey+key,JSON.stringify(value))}catch{notify('当前浏览器无法存储，请导出副本')}}
let prefs=load('prefs',{hc:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,hide:false});
function applyPrefs(){document.body.classList.toggle('hc',prefs.hc);document.body.classList.toggle('reduced',prefs.reduced)}
let action={},current='',cleanup=()=>{},toastTimeout,filter='',tab=0,chosenGroup=-1,session=null;
function notify(s){clearTimeout(toastTimeout);$('toast').textContent=s;$('toast').hidden=false;toastTimeout=setTimeout(()=>$('toast').hidden=true,3100)}
function modal(title,html,wide=false){
 const d=$('modal');d.className=wide?'wide':'';
 d.innerHTML=`<div class="between"><h2>${title}</h2>${tool('close','关闭','X','quiet')}</div><div class="stack">${html}</div>`;
 if(!d.open)d.showModal()
}
function download(name,data,type='text/plain;charset=utf-8'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
const csvText=rows=>'\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
function filePick(cb,accept='.json'){
 const input=document.createElement('input');input.type='file';input.accept=accept;
 input.onchange=async()=>{try{let f=input.files[0];if(!f)return;guard(f.size<4000000,'文件过大，最大为 4 MB');let text=await f.text();cb(accept==='.json'?JSON.parse(text):text,f.name)}
 catch(e){notify('未导入 · '+e.message)}};input.click()
}
const table=(head,rows)=>`<div class="table"><table><thead><tr>${head.map(x=>'<th>'+esc(x)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(num(x)?fmt(x,5):x)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
function printDoc(){
 const unopened=all('main details:not([open])');unopened.forEach(x=>x.open=true);const hide=[];for(const el of all('main textarea,main input[type=text],main select')){
  let a=document.createElement('div');a.className='printText';a.textContent=el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:el.value;el.after(a);hide.push([el,el.hidden,a]);el.hidden=true
 }
 window.print();unopened.forEach(x=>x.open=false);for(const [el,old,a] of hide){a.remove();el.hidden=old}
}
const sections=[['home','模型库','Grid2X2'],['lab11','3D 实验室','Boxes'],['labs','课程实验','FlaskConical'],['project','专题研究','NotebookPen'],['quiz','练习中心','GraduationCap'],['learn','课程资源','BookOpen']];
const unitTitles=['绪论','典型机构系统认知','机械结构分析','实验一 · 运动简图测绘','平面机构运动分析','力分析与机械效率','机械平衡','系统动力学','实验二 · 动力参数测定','平面连杆机构','实验三 · 连杆分析','凸轮设计','齿轮设计','齿轮系设计','其他常用机构','系统方案设计与专题研究'];
const routes=['learn','m2','group0','exp1','group1','group2','group3','group4','exp2','group5','exp3','group6','group7','group8','group9','project'];
const demoIds=[2,9,17,21,27,28,36,41,46,49];
const labAbbr=['结构与自由度','平面运动分析','受力与摩擦','转子平衡','动力学与飞轮','平面连杆','凸轮机构','齿轮机构','齿轮系与减速器','间歇与组合机构'];
function art(i,u=.16,extra={}){
 const m=models[i],p={...defaults(m),...extra},s=read(m,p,u);
 if(s.error)return '';let prev=vis;vis={names:0,guide:0,path:1,limits:1,contact:1,dim:0,acc:1,vel:1,force:1,detail:3};
 let out=frame(s.draw());vis=prev;zone=[];return out
}
function mini(i,u=.16,extra={}){
 return `<svg viewBox="20 0 680 400" aria-hidden="true" style="pointer-events:none">${art(i,u,extra)}</svg>`
}
function links(ids){
 return `<div class="lablist">${ids.map(i=>navlink('m'+i,`<span>${pad(i)}</span>${titles[i]}${ic('ChevronRight')}`)).join('')}</div>`
}
function labCard(group,ids){
 const [start,end]=labs[group],demo=demoIds[group];
 return `<section class="card labcard"><a class="labhead" href="#m${ids[0]}"><div><small>实验室 ${pad(group+1)}　/　${end-start+1} 个模型</small><h2>${labAbbr[group]}</h2></div>${mini(demo,group===9?.48:.16,group===3?{t2:123}:{})}</a>${links(ids)}</section>`
}
function directory(){
 const q=filter.trim().toLowerCase(),found=s=>!q||String(s).toLowerCase().includes(q);
 let out='';
 if(tab===0||q){
 labs.forEach(([a,b,n,l,t,en],i)=>{
  if(chosenGroup!==-1&&chosenGroup!==i&&!q)return;
  let ids=seq(b-a+1,j=>a+j).filter(id=>found([pad(id),titles[id],n,l,t,en,models[id].question,models[id].formula].join(' ')));
  if(ids.length)out+=labCard(i,ids)
 });
 if(chosenGroup===-1||q)out+=roomCard(q);
 }
 if(tab===1||q)unitTitles.forEach((s,i)=>{if(found(s))out+=navlink(routes[i],`<span class="blue">单元 ${pad(i+1)}</span><h3>${s}　${ic('ArrowRight')}</h3>`,'','box')});
 if(tab===2||q)out+=expCards(q);
 if(tab===3||q)out+=questions.map((e,i)=>found(e.title+' '+e.type)?navlink('quiz/'+i,`<small>${e.type} · ${labAbbr[models[e.model].group]}</small><h3>${e.title}</h3>`,'','box'):'').join('');
 $('catalogue').innerHTML=out||'<p>未找到匹配项。可以尝试机构名称、编号或考点。</p>';
}
function home(group=-1){
 chosenGroup=group;tab=0;filter='';
 const last=load('last',28),has=last!==28&&models[last];
 const resume=load('resume3d',false)&&roomLesson(load('last3d'));
 const next=resume?navlink('lab11/'+resume.key,'继续学习 · '+resume.name,'History','btn'):
  has?navlink('m'+last,'继续学习 '+pad(last),'History','btn'):navlink('m28','四杆机构','Activity','btn');
 page.innerHTML=`${group===-1?`<section class="card hero">
 <div><div class="kicker">机械原理　/　本科课程</div><h1>机械原理交互实验室</h1>
 <p>从运动简图到 3D 装配，动手探索 11 个实验室里的机械结构。</p>
 <div class="wrap">${navlink('lab11','实验室 11 · 3D 机械结构','Boxes','btn primary')}${next}</div>
 </div><div class="heroArt dots"><svg id="heroView" viewBox="0 0 720 400" role="img" aria-label="可拖动的曲柄摇杆机构"></svg><span>拖动蓝色曲柄试一试</span></div>
 </section>`:`<div class="between"><h1>${labs[group][2]}</h1>${navlink('home','全部模型','Grid2X2','btn')}</div>`}
 <div class="finder"><h2>课程目录</h2><div class="tabFilter" id="filterTabs">${seg(['机构','章节','实验','考点'],'filter')}</div><div class="search">${ic('Search')}<input id="search" type="search" placeholder="搜索模型、编号或知识点" aria-label="搜索课程"></div></div>
 <div class="triple" id="catalogue"></div>
 <div class="between units"><span class="muted">16 个单元　·　11 个实验室　·　50 个模型　·　9 套 3D 装置　·　3 个实验</span>${navlink('learn','术语与参考资料','BookOpen')}</div>`;
 directory();$('search').oninput=e=>{filter=e.target.value;directory()};
 action.filter=i=>{tab=+i;chosenGroup=-1;$('filterTabs').innerHTML=seg(['机构','章节','实验','考点'],'filter',tab);$('search').value=filter='';directory()};
 let el=$('heroView');
 if(el){
  let f=0,u=.17,active=false,stop=prefs.reduced,last=0;
  const paint=()=>{el.innerHTML=art(28,u,{trace:null,offset:0});el.style.cursor='grab'};
  const tick=time=>{if(stop)return;if(time-last>33){u=mod(u+min(75,time-last)/12500,1);last=time;if(scrollY<420)paint()}f=requestAnimationFrame(tick)};
  paint();if(!stop)f=requestAnimationFrame(tick);el.style.touchAction='none';
  const move=e=>{if(!active)return;let q=toSVG(el,e),state=fourState(defaults(models[28]),u),o=fit([[0,0],state.s.end,...state.scan.points],mid,538,260)([0,0]);u=mod(ang(S(q,o)))/TAU;paint()};
  el.onpointerdown=e=>{active=stop=true;el.setPointerCapture(e.pointerId);move(e)};el.onpointermove=move;el.onlostpointercapture=()=>active=false;
  cleanup=()=>cancelAnimationFrame(f)
 }
}
function toSVG(el,e){
 let a=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse());return [a.x,400-a.y]
}
function settings(){
 modal('显示与课堂设置',`<div>${[['hc','高对比度'],['reduced','减弱动态效果 · 停止自动演示'],['hide','课堂演示 · 隐藏参考答案']].map(([k,l])=>`<label class="check"><input type="checkbox" data-pref="${k}" ${prefs[k]?'checked':''}>${l}</label>`).join('')}</div>
 <hr><p>键盘操作　空格播放 / 暂停，左右键单步，Esc 退出投影。拖动图中的关节或曲线可回到指定位置。速度倍率仅影响回放。</p>
 <p>记录仅保存在当前浏览器。清理网站数据会丢失本地记录，请先导出。课堂遮挡属于显示设置，不用于保密考试。</p>
 ${btn('close','完成','Check','primary')}`);
 all('[data-pref]').forEach(x=>x.onchange=()=>{prefs[x.dataset.pref]=x.checked;save('prefs',prefs);applyPrefs()});
 $('modal').onclose=()=>{$('modal').onclose=null;go(false)}
}
function go(top=true){
 cleanup();clearTimeout(toastTimeout);$('toast').hidden=true;cleanup=()=>{};session=null;document.body.classList.remove('projector');$('modal').close();zone=[];hoverPart='';
 let [path,sub]=(location.hash.slice(1)||'home').split('/');current=path;
 if(path==='group10')path=current='lab11';
 let active=/^exp/.test(path)?'labs':/^m\d|^group/.test(path)?'home':path;
 const nav=sections.map(([k,n,i])=>navlink(k,n,i,k===active?'sel':'')).join('');
 $('top').innerHTML=`<div class="topbar"><a class="brand" href="#home"><img src="icon.png" alt="">机械原理</a><nav class="nav">${nav}</nav><div class="row tight">${tool('index','查找模型','Search','quiet')}${tool('settings','设置与快捷键','Settings2','quiet')}${tool('menu','课程导航','Menu','onlyMobile quiet')}</div></div>`;
 action={close:()=>$('modal').close(),settings,menu:()=>modal('课程导航',sections.map(([k,n,i])=>navlink(k,n,i,'btn')).join('')),index:()=>{modal('打开模型','<input id="quick" type="search" placeholder="输入编号或模型名"><div id="found"></div>');const show=()=>{$('found').innerHTML=quickResults($('quick').value)};show();$('quick').oninput=show;$('quick').focus()},print:printDoc};
 document.title=(models[+path.slice(1)]&&path[0]==='m'?titles[+path.slice(1)]:sections.find(x=>x[0]===path)?.[1]||'交互实验室')+' · 机械原理';
 if(/^m\d+$/.test(path)&&models[+path.slice(1)])studio(+path.slice(1));
 else if(/^group[0-9]$/.test(path))home(+path.slice(-1));
 else if(path==='lab11')mountLab11(sub);
 else if(path==='labs')labHome();
 else if(/^exp[123]$/.test(path))experiment(+path.slice(-1));
 else if(path==='project')projectPage();
 else if(path==='quiz')quizPage(+sub||0);
 else if(path==='learn')resourcePage();
 else home();
 if(path==='home'&&sub==='lab11')$('lab11Card').scrollIntoView({block:'center'});
 else if(top)window.scrollTo(0,0)
}
function boot(){
 document.body.insertAdjacentHTML('afterbegin',sprite.replace('<defs>','<defs>'+metalDefs));applyPrefs();
 document.addEventListener('click',e=>{
  if(e.target.closest('#modal a'))$('modal').close();
  let b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const [name,...args]=b.dataset.act.split(':');action[name]?.(...args)
 });
 addEventListener('hashchange',()=>go());
 addEventListener('keydown',e=>{
  if($('modal').open||e.target.matches('input,textarea,select')||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape'&&document.body.classList.contains('projector'))action.focus();
  if(!session)return;
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();if(!e.repeat)action.play()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();action.step(e.key==='ArrowLeft'?-1:1)}
 });
 go()
}

'use strict';
const layerNames={names:'节点名称',path:'运动轨迹',axes:'平面坐标',dim:'尺寸标注',guide:'辅助线',vel:'速度方向',acc:'加速度',force:'受力箭头',contact:'接触点',limits:'极限位置'};
const legendFor=id=>id===15?['曲柄','连杆','摇杆']:id===29?['曲柄','连杆','滑块']:id===46?['太阳轮','行星轮','标记行星','行星架']:id===41?['主动轮','从动轮']:id===37?['凸轮','从动件']:id>=36&&id<=39?['实体轮廓','推杆','滚子','理论轮廓']:id===50?actionNames:id>=21&&id<=23?['质量 1','质量 2',...(id===23?['配重 A','配重 B']:[])]:[2,8,9,10,11,12,14,28,30,31,32,33,34,35].includes(id)?['曲柄','连杆','摇杆']:id===27?['原系统','加装后']:id===17?['推力','支持力']:id===49?['输出','输入']:id===40?['基圆','渐开线','展长']:[];
const maskRanges=(x,val)=>{x.value=val;x.style.setProperty('--fill',(x.valueAsNumber-Number(x.min))/(Number(x.max)-Number(x.min)||1)*100+'%')};
const sliderRound=(f,v)=>+clamp(f.min+round((v-f.min)/f.step)*f.step,f.min,f.max).toFixed(7);
function fieldHTML(f,v,lock,i){
 const id='input-'+f.k,desc=esc(f.label),note=f.type==='number'?`范围 ${f.min}–${f.max} ${f.unit}，步长 ${f.step}`:'';
 const attrs=`id="${id}" aria-label="${desc}" ${lock?'disabled':''}${note?' title="'+note+'"':''}`;
 const lim=`min="${f.min}" max="${f.max}" step="${f.step}"`;
 return `<div class="field" style="--tone:${palette[i%4]}"><div class="setting"><label for="${id}">${desc}</label><div class="row tight">${tool('lock:'+f.k,lock?'解锁参数':'锁定参数',lock?'Lock':'LockOpen','quiet')}
 ${f.type==='number'?`<span class="edit"><input type="number" inputmode="decimal" ${attrs} ${lim} value="${v}">${f.unit}</span>`:''}</div></div>${
 f.type==='select'?`<select ${attrs}>${opts(f.items,v)}</select>`:f.type==='text'?`<input type="text" ${attrs} value="${esc(v)}" maxlength="2000">`:`<input type="range" id="slider-${f.k}" aria-label="${desc} ${f.unit}" title="${note}" ${lim} value="${v}" ${lock?'disabled':''}><span class="rangeInfo">${note}</span>`}</div>`
}
function studio(id){
 const m=models[id],key='saved'+id,old=load(key),initial=()=>({p:defaults(m),u:id===24||id===17?0:id===49?.46:id===40?.59:id===21?.07:id===46?.035:1/6});
 let state=initial();
 if(old)try{const pp=validate(m,old.p);if(num(old.u)&&old.u>=0&&old.u<=1&&!read(m,pp,old.u).error)state={p:pp,u:old.u}}catch{}
 const slot=load('compare'+id);
 const ctx=session={m,id,state,mode:0,step:0,metric:'',lock:{},history:[],future:[],compare:null,align:'phase',run:[],records:load('log'+id,[]),goal:null};
 if(slot)try{let p=validate(m,slot.p);if(!read(m,p,slot.u).error)ctx.compare={...slot,p}}catch{}
 save('last',id);save('resume3d',false);vis={...vis,...load('layers',{}),detail:3};
 let draft=null,playing=false,dir=1,mult=prefs.reduced?.5:1,raf,last,drag=null,prevGood,shapeZoom=1,oldDims='',cacheTimer;
 let legends=legendFor(id);
 page.innerHTML=`<div class="coursebar">
 <div><div class="crumb">${navlink('home','模型库')}${ic('ChevronRight')}${navlink('group'+m.group,labAbbr[m.group])}</div>
 <h1><span class="blue">${pad(id)}</span>　${m.name}</h1></div>
 <div class="segment" id="modes">${['自由探索','原理讲解','实验记录','设计挑战'].map((v,i)=>btn('mode:'+i,v,'',i?'':'active')).join('')}</div>
 <div class="tools tight">${id>1?navlink('m'+(id-1),ic('ChevronLeft'),'','btn sq'):''}${id<50?navlink('m'+(id+1),ic('ChevronRight'),'','btn sq'):''}${tool('export','导出与打印','Download')}</div></div>
 <div id="warning" class="warning" role="alert" hidden></div><div id="modeBox" hidden></div>
 <div class="work">
 <section class="card stageCard">
 <div class="scene dots" id="stage"><svg id="drawing" viewBox="0 0 720 400" role="img" aria-label="${m.name}交互示意"></svg>
 <div class="legend">${legends.length?legends.map((l,i)=>`<span><i style="background:${palette[i]}"></i>${l}</span>`).join(''):'<span class="pill">'+labAbbr[m.group]+'</span>'}</div>
 <div class="tools">${btn('cases','<span>典型工况</span>','Boxes','caseButton','aria-label="典型工况" title="典型工况"')}${tool('view3','空间视角','Move3d')}${tool('layers','显示图层','Layers')}${tool('capture','导出机构图','Camera','hideMob')}${tool('focus','投影视图','Maximize')}</div>
 <div id="projectionValue"></div><div id="quickValue"></div><div class="note" id="note"></div><div id="floatError" class="warning" hidden></div></div>
 <div class="controls">
 <div class="transport">${tool('step:-1','后退一步','StepBack','quiet')}<button class="primary" data-act="play" aria-label="播放" id="play">${ic('Play')}</button>${tool('step:1','前进一步','StepForward','quiet')}</div>
 ${tool('reverse','反向浏览，不改变物理方向','RotateCcw','quiet')}
 <input type="range" id="scrub" aria-label="播放位置" min="0" max="360" step=".01">
 <button class="quiet" id="time" data-act="seek" title="精确定位"></button>
 <select id="rate" aria-label="回放倍率" title="回放倍率">${[.1,.25,.5,.75,1,1.5,2,3,4,5].map(v=>`<option value="${v}" ${v===mult?'selected':''}>${v}×</option>`).join('')}</select>
 </div></section>
 <section class="card params"><div class="between">${head('SlidersHorizontal','机构参数')}<div class="row tight">${tool('toggleParams','展开或折叠参数','ChevronDown','onlyMobile quiet')}${tool('undo','撤销','Undo2','quiet')}${tool('redo','重做','Redo2','quiet')}${btn('reset','重置','RotateCcw','quiet sm')}</div></div>
 <div class="scroll" id="fields"></div><div class="paramfoot">${btn('preset','方案','Save')}${btn('compare','对比','Split')}${btn('export','导出','Download')}</div></section>
 <section class="card chart"><div class="between">${head('ChartSpline','运动曲线')}<select id="channel" aria-label="曲线观察量"></select><div class="row tight">${tool('axis','切换时间或相位横轴','Clock','quiet')}${tool('chartExport','导出运动曲线','Camera','quiet hideMob')}</div></div>
 <div id="plot"><svg role="img" aria-label="拖动曲线定位" id="chart"></svg></div></section>
 <section class="card measures"><div class="between">${head('Activity','实时读数')}<span id="status" class="status">已暂停</span></div><div id="values" class="scroll"></div></section>
 </div><div class="pair actions">
 <section class="box"><div class="between">${head('Lightbulb','观察与验证')}${btn('explain','逐步讲解','BookOpen','sm')}</div><h3>${m.question}</h3><div class="formula">${m.formula}</div><p>${m.assume}</p><div class="wrap" id="special"></div>
 <small>${refHTML(m.group)}　·　手动拖动或暂停后读数，点击时间或角度可精确定位。</small></section>
 <section class="box"><div class="between">${head('NotebookPen','我的结论')}${btn('record','记录当前值','Plus','sm')}</div><textarea id="notes" rows="4" placeholder="改变了什么？读数如何变化？写下证据与适用条件。">${esc(load('note'+id,''))}</textarea><small>保存在本机浏览器，不随参数方案分享。</small>
 <div class="wrap">${[1,2,3].filter(i=>{let [a,b]=[[2,7],[24,27],[28,35]][i-1];return id>=a&&id<=b}).map(i=>navlink('exp'+i,'实验 '+i,'FlaskConical','btn')).join('')}${relatedRoom(id)}${navlink('project','加入专题研究','ArrowUpRight','btn')}${btn('practice','配套练习','GraduationCap','sm')}</div></section></div>`;
 const cText=d=>Object.entries(d).slice(0,3).map(([k,v])=>k+' = '+fmt(v)).join('　');
 const drawing=$('drawing'),chart=$('chart'),select=$('channel');
 const getAct=name=>document.querySelector('[data-act="'+name+'"]');
 const sync=()=>{
  for(let f of m.fields){
   const input=$('input-'+f.k);
   if(document.activeElement!==input||input.type!=='text')input.value=(draft||state.p)[f.k];
   if(f.type==='number')maskRanges($('slider-'+f.k),(draft||state.p)[f.k])
  }
  getAct('undo').disabled=!ctx.history.length&&!draft;getAct('redo').disabled=!ctx.future.length
 };
 function inputs(){
  const y=$('fields').scrollTop;
  $('fields').innerHTML=m.fields.map((f,i)=>fieldHTML(f,state.p[f.k],ctx.lock[f.k],i)).join('');
  for(const f of m.fields){
   const field=$('input-'+f.k),slider=$('slider-'+f.k);
   field.onkeydown=e=>{if(e.key==='Enter')field.blur();if(e.key==='Escape'){field.value=state.p[f.k];field.blur()}};
   field.onchange=()=>{
    const v=f.type==='text'?field.value:field.value===''?NaN:Number(field.value);
    if(f.type==='number'&&(!num(v)||v<f.min||v>f.max)){warn(f.label+' 有效范围 '+f.min+'–'+f.max+' '+f.unit);field.value=state.p[f.k];return}
    update({[f.k]:f.type==='number'?sliderRound(f,v):v},true);
   };
   if(slider){
    slider.onpointerdown=()=>{slider._first=true};
    slider.oninput=()=>{update({[f.k]:slider.valueAsNumber},slider._first!==false);slider._first=false};
    slider.onchange=()=>{slider._first=true}
   }
  }
  sync();$('fields').scrollTop=y
 }
 function warn(s=''){
  for(const id of ['warning','floatError']){
   const q=$(id);q.textContent=s?s+'。保留最近有效构型。':'';q.hidden=!s||(id==='floatError'?!document.body.classList.contains('projector'):document.body.classList.contains('projector'))
  }
 }
 function remember(){ctx.history.push({p:{...state.p},u:state.u});if(ctx.history.length>45)ctx.history.shift();ctx.future=[]}
 function storeState(){clearTimeout(cacheTimer);cacheTimer=setTimeout(()=>save(key,state),220)}
 function update(change,push=false){
  if(change.u!==undefined&&Object.keys(change).length===1){seek(change.u);return}
  let patch={};
  for(const f of m.fields)if(f.k in change&&!ctx.lock[f.k]){
    patch[f.k]=f.type==='number'?sliderRound(f,change[f.k]):change[f.k]
  }
  const next={...(draft||state.p),...patch};
  let newU=change.u===undefined?state.u:clamp(change.u,0,1);
  if('rpm' in patch&&Math.sign(next.rpm)*Math.sign(state.p.rpm)===-1&&![13,45,46,47,48].includes(id))newU=1-state.u;
  const r=read(m,next,newU);
  if(r.error){play(false);draft=next;warn(r.error+'。可继续修改或点撤销');sync();return false}
  draft=null;
  if(push)remember();
  state.p=next;state.u=newU;sync();hoverPart='';resample();paint();return true
 }
 function setState(v,push=false){
  const p=validate(m,v.p);guard(num(v.u)&&v.u>=0&&v.u<=1,'回放位置错误');
  const checked=read(m,p,v.u);guard(!checked.error,checked.error);
  draft=null;ctx.node="";play(false);if(push)remember();Object.assign(state,{u:v.u,p});ctx.lock={};hoverPart='';inputs();resample();paint()
 }
 function seek(value,manual=true){
  if(draft){play(false);warn('编辑值尚不满足装配条件，继续修改或撤销后再播放');return}if(manual)play(false);const u=clamp(value,0,1),r=read(m,state.p,u);
  if(r.error){play(false);warn(r.error);return}
  state.u=u;paint(r);if(r.stop&&playing)play(false)
 }
 function paint(r=read(m,state.p,state.u)){
  if(r.error){warn(r.error);return}
  ctx.result=prevGood=r;zone=[];if(!draft)warn();
  const three=m.space?.(state.p);
  getAct('view3').hidden=!three;

  const size=drawing.clientWidth,fs=size<480?1.3:1;
  const mobile=size<560;
  let crop=[1,4,5,16,17,18,19,24,26,36,39,40,48,49].includes(id)?(mobile?484:650):[28,31,32,33,34,35,41].includes(id)?(mobile?596:700):720;
  if(mobile&&[36,39].includes(id)&&state.p.type===3)crop=720;
  if(mobile&&id===46)crop=472;
  if([28,31,32,33,34,35].includes(id)&&mobile&&r.bundle?.scan?.points.length&&r.bundle.q.d>r.bundle.q.c*2)crop=695;
  drawing.setAttribute('viewBox',[(720-crop)/2,0,crop,400].join(' '));
  let art=r.draw();
  if(mobile&&id===46)art=art.replace(/<text [^>]*>[^<]*<\/text>/g,'');
  if(fs>1)art=art.replace(/font-size="(\d+)"/g,(_,s)=>'font-size="'+min(23,+s*1.38)+'"');
  const scaleFactor=shapeZoom*([28,31,32,35].includes(id)?(mobile?1.03:1.14):1);
  drawing.innerHTML=frame(group(art,[360*(1-scaleFactor),200*(1-scaleFactor)],0,scaleFactor));
  if(id===3&&ctx.node)drawing.querySelector('[data-node="'+ctx.node+'"] circle:last-child')?.setAttribute('stroke',B);
  drawing.style.cursor=three?'move':'ew-resize';
  $('note').innerHTML=ic(three?'Move3d':zone.length?'Hand':'Activity')+esc(hoverPart||r.info);
  const keys=Object.keys(r.data);
  if(oldDims!==keys.join(';')){
   $('values').innerHTML=keys.map((v,i)=>`<div class="metric"><span><i style="background:${i===0?B:'#bdcadc'}"></i>${esc(v)}</span><b></b></div>`).join('');oldDims=keys.join(';')
  }
  keys.forEach((k,i)=>{let a=$('values').children[i].lastElementChild,b=fmt(r.data[k],3);if(a.textContent!==b)a.textContent=b});
  maskRanges($('scrub'),state.u*360);
  const time=m.time||id===17;
  $('time').textContent=time?fmt(state.u*duration(m,state.p))+' s':fmt(state.u*360,1)+'°';
  if(r.limited||[3,4,6,7,35,40,42].includes(id))$('time').textContent=fmt(state.u*100,1)+'%';
  if(ctx.curve)cursor(ctx);
  if($('projectionValue'))$('projectionValue').textContent=ctx.metric+'　'+fmt(r.data[ctx.metric]);
  if(!playing)storeState();
  if($('guideNow'))$('guideNow').textContent=cText(r.data);
  if($('quickValue'))$('quickValue').textContent=ctx.metric+'  '+fmt(r.data[ctx.metric]);
 }
 function resample(){
  const n=[38,39,41,49,50].includes(id)?360:180;
  ctx.run=seq(n+1,(i,u)=>read(m,state.p,u));
  ctx.run.forEach((v,i)=>{v.draw=null;v.u=i/n;delete v.bundle;delete v.profile});
  const channels=[...new Set(ctx.run.flatMap(r=>Object.keys(r.data).filter(k=>num(r.data[k])&&(id!==37||!lawNames.some(l=>k.startsWith(l))))))];
  const dynamic=channels.filter(k=>ctx.run.some(v=>num(v.data[k])&&abs(v.data[k]-(ctx.run.find(x=>num(x.data[k]))?.data[k]||0))>1e-7));
  if(!channels.includes(ctx.metric))ctx.metric=dynamic[0]||channels[0];
  if(!channels.length){ctx.metric='相位 °';ctx.run.forEach(v=>v.data[ctx.metric]=360*v.u);channels.push(ctx.metric)}
  if(ctx.metric==='角位置')ctx.metric=channels[0];
  select.innerHTML=channels.map(k=>`<option ${k===ctx.metric?'selected':''}>${esc(k)}</option>`).join('');
  ctx.overlay=ctx.compare?seq(n+1,(i,u)=>{
   let p=ctx.compare.p,uu=ctx.align==='time'?u*duration(m,state.p)/duration(m,p):u;
   if(ctx.align!=='time'&&![13,45,46,47,48].includes(id)){if(p.rpm*state.p.rpm<0)uu=1-u;if((p.start||0)!==(state.p.start||0))uu=mod(uu+((state.p.start||0)-(p.start||0))/360*(p.rpm<0?-1:1),1)}
   if(uu>1)return null;
   let r=read(m,p,uu);return r.error?null:r.data
  }):null;
  if(id===37&&!ctx.compare)ctx.overlay=ctx.run.map(r=>r.data);
  plotGraph(ctx)
 }
 function play(value){
  if(value&&draft){warn('请先修改待确认的参数或撤销');return}if(value===playing)return;
  playing=value;$('play').innerHTML=ic(playing?'Pause':'Play');$('play').setAttribute('aria-label',playing?'暂停':'播放');
  $('status').textContent=playing?dir===1?'正向浏览':'反向浏览':'已暂停';$('status').classList.toggle('on',playing);
  if(!value){cancelAnimationFrame(raf);storeState();return}
  if(state.u>=1&&dir===1)seek(0,false);if(state.u<=0&&dir<0)seek(1,false);
  last=null;raf=requestAnimationFrame(tick)
 }
 function tick(t){
  if(!playing)return;
  if(last===null)last=t;
  let dt=min(.15,(t-last)/1000);last=t;
  let u=state.u+dt*mult*dir/duration(m,state.p);
  if(u>1||u<0){
   if(m.time||id===17||m.sweep||ctx.result.limited||[3,4,6,7,13,19].includes(id)){seek(clamp(u,0,1));return}u=mod(u,1)
  }
  seek(u,false);if(playing)raf=requestAnimationFrame(tick)
 }
 function dragPoint(e){
  const world=drawing.firstElementChild.firstElementChild;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(world.getScreenCTM().inverse());
  return [pt.x,pt.y]
 }
 const touches=new Map;
 let pinch=null;
 const distance=()=>{const [a,b]=Array.from(touches.values());return len(S(a,b))};
 if(id===3){
  const legend=document.querySelector('#stage .legend');
  legend.classList.add('editNodes');ctx.tool=0;
  const buttons=()=>legend.innerHTML=seg(['连杆','固定','移点'],'nodeTool',ctx.tool);
  buttons();
  action.nodeTool=i=>{ctx.tool=+i;ctx.node='';buttons();paint();notify(['点两节点增删杆，或选点后点击空白新增杆','点按节点设置或取消固定','拖动节点调整简图布局'][ctx.tool])}
 }
 function editGraph(e){
  const name=e.target.closest('[data-node]')?.dataset.node;
  const {edges,fixed}=topology(state.p),coords={...ctx.result.coords};
  play(false);
  if(ctx.tool===1){
   if(name)update({ground:fixed.includes(name)?fixed.filter(k=>k!==name).join(''):fixed.concat(name).join(''),layout:saveLayout(coords)},true);
   return
  }
  if(ctx.tool===2){
   if(name){drag={id:e.pointerId,move:pt=>({layout:saveLayout({...coords,[name]:pt})}),first:true};drawing.setPointerCapture(e.pointerId)}
   return
  }
  if(!ctx.node){if(name){ctx.node=name;paint();notify('已选 '+name+'，再点一个节点或空白位置')}return}
  const next=name||[...'ABCDEFGHIJKL'].find(k=>!coords[k]);
  if(!next){notify('最多可布置 12 个节点');return}
  if(!name)coords[next]=dragPoint(e);
  const pair=ctx.node+next;ctx.node='';paint();
  if(pair[0]===pair[1])return;
  const i=edges.findIndex(e=>e===pair||e===pair[1]+pair[0]);
  if(i<0)edges.push(pair);else edges.splice(i,1);
  if(!edges.length){notify('至少保留一根活动杆');return}
  update({edges:edges.join(' '),layout:saveLayout(coords)},true)
 }
 drawing.onpointerdown=e=>{
  if(e.button!==0)return;
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,[e.clientX,e.clientY]);drawing.setPointerCapture(e.pointerId);
   if(touches.size>=2){drag=null;pinch={start:max(distance(),1),zoom:shapeZoom};return}
  }
  if(id===3){editGraph(e);return}
  const grab=e.target.closest('[data-grab]'),partEl=e.target.closest('[data-part]');
  if(partEl&&!grab){let name=partEl.dataset.part;hoverPart=hoverPart===name?'':name;paint();if(!m.space?.(state.p))return}
  if(!grab&&!m.space?.(state.p)){
   if(partEl||ctx.mode===1)return;
   play(false);drag={id:e.pointerId,x:e.clientX,u:state.u,whole:true};drawing.setPointerCapture(e.pointerId);return
  }
  play(false);drag={id:e.pointerId,move:grab?zone[+grab.dataset.grab]:null,x:e.clientX,y:e.clientY,first:true};drawing.setPointerCapture(e.pointerId)
 };
 drawing.onpointermove=e=>{
  if(touches.has(e.pointerId)&&pinch){
   touches.set(e.pointerId,[e.clientX,e.clientY]);shapeZoom=clamp(pinch.zoom*distance()/pinch.start,.6,1.8);paint();return
  }
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.whole){seek(clamp(drag.u+(e.clientX-drag.x)/(.74*drawing.clientWidth),0,1));return}
  if(drag.move){const v=drag.move(dragPoint(e));if(v){update(v,drag.first);drag.first=false}}
  else{cam3.yaw+=(e.clientX-drag.x)*.012;cam3.tilt=clamp(cam3.tilt+(e.clientY-drag.y)*.012,-1.55,1.55);drag.x=e.clientX;drag.y=e.clientY;paint()}
 };
 drawing.onpointerup=drawing.onpointercancel=drawing.onlostpointercapture=e=>{
  touches.delete(e.pointerId);if(touches.size<2)pinch=null;
  if(drag?.id===e.pointerId)drag=null
 };
 drawing.onwheel=e=>{if(m.space?.(state.p)){e.preventDefault();cam3.zoom=clamp(cam3.zoom-e.deltaY*.002,.5,1.9);paint()}};
 const chartSeek=e=>{if(!ctx.curve)return;const x=e.clientX-chart.getBoundingClientRect().left;seek((x-ctx.curve.x0)/(ctx.curve.x1-ctx.curve.x0))};
 chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);chartSeek(e)};chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))chartSeek(e)};
 $('rate').onchange=e=>mult=+e.target.value;
 $('scrub').oninput=e=>seek(+e.target.value/360);
 select.onchange=()=>{ctx.metric=select.value;plotGraph(ctx);paint()};
 $('notes').oninput=e=>save('note'+id,e.target.value);
 Object.assign(ctx,{paint,play,resample,setState,update,seek,inputs,warn});
 Object.assign(action,{
  toggleParams:()=>document.querySelector('.params').classList.toggle('folded'),play:()=>play(!playing),step:v=>seek(state.u+v/360),
  reverse:()=>{dir*=-1;getAct('reverse').classList.toggle('active',dir<0);getAct('reverse').innerHTML=ic(dir<0?'RotateCw':'RotateCcw');$('status').textContent=playing?dir===1?'正向浏览':'反向浏览':dir<0?'反向待播':'已暂停'},
  axis:()=>{ctx.align=ctx.align==='time'?'phase':'time';getAct('axis').classList.toggle('active',ctx.align==='time');resample()},
  lock:k=>{ctx.lock[k]=!ctx.lock[k];inputs()},
  undo:()=>{if(draft){draft=null;sync();warn();return}if(ctx.history.length){ctx.future.push({...state});setState(ctx.history.pop())}},
  redo:()=>{if(ctx.future.length){ctx.history.push({...state});setState(ctx.future.pop())}},
  reset:()=>{dir=1;getAct('reverse').classList.remove('active');getAct('reverse').innerHTML=ic('RotateCcw');shapeZoom=1;mult=1;$('rate').value='1';setState(initial(),true)},
  focus:()=>{document.body.classList.toggle('projector');getAct('focus').innerHTML=ic(document.body.classList.contains('projector')?'Minimize':'Maximize');paint()},
  seek:()=>{play(false);const cycle=m.time||id===17?duration(m,state.p):360;
   modal('精确定位',`<label>${cycle===360?'周期相位（°）':'时间（s）'} <input type="number" id="jump" min="0" max="${cycle}" step="any" value="${+((state.u*cycle).toFixed(6))}"></label>${btn('jump','定位','Target','primary')}`);
   action.jump=()=>{if(!num($('jump').valueAsNumber))return;seek(+$('jump').value/cycle);action.close()};$('jump').onkeydown=e=>{if(e.key==='Enter')action.jump()}
  },
  layers:()=>{play(false);modal('显示图层',`<div class="pair">${Object.entries(layerNames).map(([k,n])=>`<label class="check" style="flex-direction:row"><input type="checkbox" data-layer="${k}" ${vis[k]?'checked':''}>${n}</label>`).join('')}</div><div class="row">${btn('zoom:-1','缩小','Minus')}${btn('zoom:1','放大','Plus')}${btn('zoom:0','复位','RotateCcw')}</div><small>双指捏合可缩放机构。只显示当前模型已计算的图层。投影模式可隐藏参数和图表。</small>${btn('close','完成','Check','primary')}`);
   all('[data-layer]').forEach(x=>x.onchange=()=>{vis[x.dataset.layer]=+x.checked;save('layers',vis);paint()})},
  zoom:n=>{shapeZoom=+n?clamp(shapeZoom+n*.1,.6,1.6):1;paint()},
  cases:()=>scenarios(ctx),view3:()=>{play(false);spaceControls(ctx)},
  explain:()=>action.mode(1),mode:n=>modePanel(ctx,+n),
  practice:()=>{let i=questions.findIndex(e=>e.model===id);if(i<0)i=questions.findIndex(e=>models[e.model].group===m.group);location.hash='quiz/'+max(i,0)}
 });
 inputs();resample();paint();recordActions(ctx);
 const obs=new ResizeObserver(()=>{if(ctx===session){plotGraph(ctx);paint()}});obs.observe($('stage'));obs.observe($('plot'));
 const pinOnScroll=()=>{const panel=document.querySelector('.stageCard');panel?.classList.toggle('pinned',panel.getBoundingClientRect().top<=1)};addEventListener('scroll',pinOnScroll,{passive:true});const hide=()=>{if(document.hidden)play(false)};document.addEventListener('visibilitychange',hide);
 cleanup=()=>{removeEventListener('scroll',pinOnScroll);obs.disconnect();cancelAnimationFrame(raf);clearTimeout(cacheTimer);save(key,state);document.removeEventListener('visibilitychange',hide)}
}
function spaceControls(c){
 modal('空间视角与装配',`<div class="pair">${[['ortho','正交投影'],['follow','跟随构件'],['alpha','半透明'],['cut','扇区剖切']].map(([k,n])=>`<label class="check" style="flex-direction:row"><input type="checkbox" data-space="${k}" ${cam3[k]?'checked':''}>${n}</label>`).join('')}</div>
 ${[['zoom','缩放',.5,1.9,.05],['spread','爆炸间距',0,60,1],['tilt','仰角',-1.5,1.5,.01],['yaw','方位',-PI,PI,.01]].map(([k,n,lo,hi,step])=>`<label>${n}<input data-space="${k}" type="range" min="${lo}" max="${hi}" step="${step}" value="${cam3[k]}"></label>`).join('')}
 <p>在图中拖动旋转视角。剖切与分离用来展示装配关系，所有读数仍按复装后的机构计算。</p><div class="wrap">${btn('reassemble','复装并复位','RotateCcw')}${btn('close','完成','Check','primary')}</div>`);
 all('[data-space]').forEach(x=>x.oninput=()=>{cam3[x.dataset.space]=x.type==='checkbox'?x.checked:+x.value;c.paint()});
 action.reassemble=()=>{cam3={yaw:-.57,tilt:.46,zoom:1,ortho:true,alpha:false,cut:false,spread:0,follow:false};c.paint();action.close()}
}
function plotGraph(c){
 const el=$('chart'),W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;
 const key=c.metric,v=c.run.map(r=>r.data[key]),time=c.align==='time'||c.m.time||c.id===17;
 const rows=[v],colors=[B,O,V,E,G],labels=['当前'];
 if(c.overlay&&c.compare){
  rows.push(c.overlay.map(r=>r?.[key]));labels.push('基准 · '+(time?'同时间':'同相位'))
 }
 else if(c.id===27&&key==='加装后 rpm'){rows.push(c.run.map(r=>r.data['原转速 rpm']));labels.push('原系统')}
 else if(c.id===37&&key.includes(' mm')){lawNames.forEach((s,i)=>{if(i!==c.state.p.law){rows.push(c.run.map(a=>a.data[s+key.slice(key.indexOf(' '))]));labels.push(s)}});labels[0]=lawNames[c.state.p.law]}
 const values=rows.flat().filter(num);if(!values.length){el.innerHTML='<text x="22" y="45" fill="#536886">该区间无有效读数</text>';c.curve=null;return}
 let lo=min(...values),hi=max(...values);if(hi-lo<1e-8){const v=max(1,abs(lo)*.12);lo-=v;hi+=v}
 let step=10**floor(Math.log10((hi-lo)/3)),tick=[1,1.5,2,2.5,3,4,5,6,8,10].map(v=>v*step).find(v=>v>=(hi-lo)/3)||step*10;
 lo=floor(lo/tick)*tick;hi=ceil(hi/tick)*tick;
 const ticks=round((hi-lo)/tick),display=v=>fmt(v,4),x0=clamp(max(...seq(ticks+1,i=>display(lo+i*tick).length))*7+14,32,78),x1=W-18,y0=labels.length===1?13:30,y1=H-23;
 const X=u=>x0+(x1-x0)*u,Y=v=>y1-(y1-y0)*(v-lo)/(hi-lo),duration1=duration(c.m,c.state.p);
 const n=W<450?4:6;
 let out=`<defs><linearGradient id="gradient-area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3979ff" stop-opacity=".19"/><stop offset="1" stop-color="#3979ff" stop-opacity=".01"/></linearGradient></defs>`;
 for(let i=0;i<=n;i++){
  let x=X(i/n);out+=line([x,y0],[x,y1],'#e5ebf5',1,'3 4')+`<text x="${x}" y="${H-4}" text-anchor="middle">${time?fmt(i/n*duration1,2)+'s':i/n*360+'°'}</text>`
 }
 for(let i=0;i<=ticks;i++){const v=lo+tick*i,y=Y(v);out+=line([x0,y],[x1,y],abs(v)<1e-9?'#bdcbde':'#e1e8f1',1)+`<text x="${x0-7}" y="${y+4}" text-anchor="end">${display(v)}</text>`}
 rows.forEach((vs,j)=>{
  let pts=[];
  const flush=()=>{if(!pts.length)return;
   if(!j&&rows.length===1)out+=shape([[pts[0][0],y1],...pts,[pts.at(-1)[0],y1]],'none','url(#gradient-area)',0);
   out+=poly(pts,colors[j],j?1.9:2.6,'none',j&&rows.length===2?'6 4':'');pts=[]
  };
  vs.forEach((v,i)=>{if(num(v))pts.push([X(i/(vs.length-1)),Y(v)]);else flush()});flush();
  if(labels.length>1){let x=6+j*(W-4)/labels.length;out+=`<text fill="${colors[j]}" x="${x}" y="13" font-size="11">${labels[j]}</text>`}
 });
 el.innerHTML=`<g fill="#60728b" font-family="system-ui" font-size="${W<470?11:12}">${out}</g><g id="cursor"></g>`;
 c.curve={X,Y,x0,x1,y0,y1};cursor(c)
}
function cursor(c){
 if(!c.curve||!c.result)return;
 const {X,Y,x0,x1,y0,y1}=c.curve,v=c.result.data[c.metric]??(c.metric==='相位 °'?c.state.u*360:null);
 const x=X(c.state.u),t=fmt(v),w=t.length*7+17,y=num(v)?clamp(Y(v),y0,y1):y1;
 const a=clamp(x,x0+w/2,x1-w/2),b=y+(y<(y0+y1)/2?23:-23);
 const reference=c.compare&&c.overlay?c.overlay[round(c.state.u*(c.run.length-1))]?.[c.metric]:null;
 const guide=num(reference)?C([x,clamp(Y(reference),y0,y1)],4.5,O,W,1.6):'';
 $('cursor').innerHTML=guide+line([x,y0],[x,y1],B,1.5,'4 4')+(num(v)?C([x,y],9,'#306afa22','none')+C([x,y],5.5,B,W,2.5)+rect([a,b],w,22,B,'none',6)+`<text x="${a}" y="${b+4}" fill="white" text-anchor="middle" font-size="12">${t}</text>`:'')
}

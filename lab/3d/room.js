'use strict';
const $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),clamp=(x,a,b)=>min(b,max(a,x));
const patterns={
 mark:'M12 2 22 7v10l-10 5-10-5V7z M2 7l10 5 10-5 M12 12v10 M7 4.5l10 5',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M9 9a3 3 0 1 1 5 2.2c-1 .7-2 1-2 2.4 M12 17h.01',
 expand:'M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5',close:'M6 6l12 12 M6 18 18 6',
 layers:'m3 7 9-5 9 5-9 5z M3 12l9 5 9-5 M3 17l9 5 9-5',
 front:'M3 4h18v16H3z M7 8h10v8H7z',orbit:'M3 10a9 9 0 1 1 2 8 M3 4v6h6',
 left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',reverse:'M3 10a9 9 0 1 1 2 8 M3 4v6h6 M12 8v5l3 2',
 hand:'M6 11V7a1.5 1.5 0 0 1 3 0v3-6a1.5 1.5 0 1 1 3 0v6-5a1.5 1.5 0 1 1 3 0v5-3a1.5 1.5 0 1 1 3 0v8a7 7 0 0 1-12.6 4.2L2 14a1.5 1.5 0 0 1 2-2l2 2z',play:'M7 4 20 12 7 20z',pause:'M7 5h3v14H7z M14 5h3v14h-3z'
};
const icon=i=>`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="${i==='play'||i==='pause'?'currentColor':'none'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${patterns[i]}"/></svg>`;
for(const b of document.querySelectorAll('[data-i]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.i));
$('brandMark').innerHTML=icon('mark');
// In the integrated view, the host page owns navigation and browser history.
const roomConfig=new URLSearchParams(location.search).get('lab11')||document.querySelector('meta[name="lab11"]')?.content||'';
const embedded=parent!==window&&roomConfig.match(/^([a-z]+):([01]):([01])$/);
const postRoom=(action,extra={})=>{
 if(embedded)parent.postMessage({app:'mechanics-lab11',action,...extra},/^https?:$/.test(location.protocol)?location.origin:'*')
};
if(embedded){
 document.body.classList.add('embedded');
 document.body.classList.toggle('contrast',embedded[3]==='1');
 const brand=document.querySelector('.brand'),back=document.createElement('button');
 back.id='returnLab';back.innerHTML=icon('left')+'<span>目录</span>';back.setAttribute('aria-label','返回课程目录');
 back.onclick=()=>postRoom('directory');
 const label=document.createElement('strong');label.textContent='实验室 11 · 3D 机械结构';
 brand.replaceWith(back,label);
}
const canvas=$('screen'),scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,100),reduced=embedded?embedded[2]==='1':matchMedia('(prefers-reduced-motion: reduce)').matches;
const shots=window.machineShots||{},imageFor=key=>shots[key]||'preview/'+key+'.webp';
let renderer,studio,floorMesh,rig,m,model,step,course,alt=0,u=0,dir=1,playing=false,lastTime,dirty=true,zoom=1,yaw=0,pitch=0,target=vec(),fit=6,open=0,openGoal=0,focus=-1,points=[],disposed=false,manual=false;
const ghost=new T.MeshStandardMaterial({color:0x99b2d4,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide,roughness:.6});
const dims=()=>[canvas.clientWidth,canvas.clientHeight];
function setup(){
 try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(min(devicePixelRatio,1.8));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.045;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const pm=new T.PMREMGenerator(renderer),room=new T.RoomEnvironment();
  studio=pm.fromScene(room,.033);scene.environment=studio.texture;scene.environmentIntensity=.8;room.dispose();pm.dispose();
  const sun=new T.DirectionalLight(0xfff6e8,2.2);sun.position.set(-4,8,6);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00035;sun.shadow.normalBias=.026;
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:24});sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,new T.HemisphereLight(0xeef5ff,0xc7d4f2,.58));
  const fill=new T.DirectionalLight(0xe3f2ff,1.35);fill.position.set(5,3,-4);scene.add(fill);
  floorMesh=new T.Mesh(new T.PlaneGeometry(48,48),new T.ShadowMaterial({color:0x334873,opacity:.094}));floorMesh.receiveShadow=true;floorMesh.rotation.x=-PI/2;scene.add(floorMesh)
 }catch(e){
  console.warn('3D rendering unavailable',e.message);renderer=null;$('fallback').hidden=false;$('transport').hidden=true;
  for(const id of ['home','ortho','manualDrive','explode','adjust','readout','guide','steps'])$(id).hidden=true
 }
}
function clean(){
 if(!model)return;scene.remove(model);const geom=new Set,mat=new Set;
 model.traverse(o=>{if(o.isMesh){geom.add(o.geometry);mat.add(o.userData.orig||o.material)}});
 geom.forEach(g=>g.dispose());mat.forEach(c=>{if(c!==ghost)c.dispose()});model=null
}
function build(){
 clean();rig=kit();model=rig.root;step=m.build(rig,alt);scene.add(model);
 for(const g of rig.parts)g.traverse(o=>{if(o.isMesh){o.userData.orig=o.material;o.userData.role=g.userData.role}});
 // Sample the support points of each rigid body throughout its cycle. Fit never follows the current phase.
 points=[];
 const caches=[];
 model.traverse(o=>{
  if(!o.isMesh)return;
  const verts=o.geometry.attributes.position,local=[];
  for(let j=0;j<verts.count;j+=max(1,floor(verts.count/38)))local.push(vec().fromBufferAttribute(verts,j));
  caches.push([o,local])
 });
 for(let i=0;i<14;i++){
  step(i*TAU/14);model.updateMatrixWorld();
  for(const [o,local] of caches)for(const v of local)points.push(v.clone().applyMatrix4(o.matrixWorld))
 }
 floorMesh.position.y=min(m.floor,new T.Box3().setFromPoints(points).min.y-.054);
 fitCamera();syncFocus();render()
}
function fitCamera(){
 if(!renderer)return;
 const [w,h]=dims();if(!w||!h)return;
 const forward=vec(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)),side=vec(cos(yaw),0,-sin(yaw)),up=forward.clone().cross(side);
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 for(const v of points){const s=v.dot(side),y=v.dot(up);l=min(l,s);r=max(r,s);t=max(t,y);b=min(b,y)}
 let moreW=0,moreH=0;
 for(const g of rig.parts){
  moreW=max(moreW,abs(g.userData.shift.dot(side)));moreH=max(moreH,abs(g.userData.shift.dot(up)))
 }
 const ext=open,wide=w/(max(1,w-(w<600?28:76))),high=h/max(1,h-(h<420?115:143));
 fit=max((r-l+ext*1.85*moreW)*wide*h/w,(t-b+ext*1.72*moreH)*high)*1.025;
 target.copy(side).multiplyScalar((l+r)/2).addScaledVector(up,(b+t)/2);
 camera.position.copy(target).addScaledVector(forward,26);camera.lookAt(target);
 const H=fit/(2*zoom);camera.left=-H*w/h;camera.right=H*w/h;camera.top=H;camera.bottom=-H;camera.updateProjectionMatrix();
 floorMesh.visible=pitch>.09&&open<.01;
 dirty=true
}
function centerCourse(){
 const rail=$('rail'),sel=rail.children[course];
 if(sel&&rail.scrollWidth>rail.clientWidth)rail.scrollLeft=sel.offsetLeft-rail.offsetLeft+(sel.offsetWidth-rail.clientWidth)/2
}
function resize(){centerCourse();
 if(!renderer)return;const [w,h]=dims();if(!w||!h)return;
 renderer.setSize(w,h,false);if(model)fitCamera();dirty=true
}
const stops={
 bearing:[['标记起点',0],['内圈半转',.5],['内圈一转',1]],
 vise:[['初始间距',0],['手柄一转',.25],['手柄两转',.5]],
 belt:[['对齐刻线',0],['小轮半转',.5],['小轮一转',1]],
 valve:[['气门关闭',0],['下压途中',.25],['完全打开',.5]],
 rack:[['左端',.75],['中位',.5],['右端',.25]],
 planet:[['初始位置',0],['输入半圈',.5],['输入一圈',1]],
 geneva:[['拨销进入',()=>.25+.5/(alt?6:4)],['槽底附近',.5],['锁止停歇',.82]],
 joint:[['叉头竖直',0],['转过 45°',.125],['转过 90°',.25]],
 robot:[['取件',.0275],['俯视路径',.22],['放件',.44]]
};
let activeStop=-1,showEnd=false;
function markStop(index=-1){
 activeStop=index;
 [...$('steps').children].forEach((b,i)=>b.setAttribute('aria-pressed',index===i))
}
function jumpTo(index){
 play(false);const h=stops[m.key][index][1];u=typeof h==='function'?h():h;showEnd=u===1;
 markStop(index);open=0;setOpen(false);selectRole(-1);initialView();
 if(m.key==='robot'&&index===1){yaw=0;pitch=1.488}
 if(['joint','valve','belt','rack','geneva','planet','bearing'].includes(m.key)){yaw=0;pitch=0}
 if(m.key==='vise'){yaw=.18;pitch=.32}
 fitCamera();render()
}
const initialView=()=>{[yaw,pitch]=m.view;zoom=1};
function play(on){
 playing=!!on;lastTime=0;if(playing){setManual(false);markStop();showEnd=false}$('play').innerHTML=icon(on?'pause':'play');$('play').setAttribute('aria-label',on?'暂停':'播放')
}
function setOpen(want){
 openGoal=+want;if(want){play(false);markStop();if(!['joint','robot','vise'].includes(m.key)&&abs(yaw)<.72)yaw=.944;if(abs(pitch)<.2)pitch=.25}
 $('explode').setAttribute('aria-pressed',!!want);$('explode').innerHTML=icon('layers')+(want?'复装':'拆开');
 if(zoom>1)zoom=1;guide();if(model)fitCamera();dirty=true
}
function setManual(on){
 manual=on;canvas.style.cursor=on?'ew-resize':'grab';$('manualDrive').setAttribute('aria-pressed',on);if(on)play(false);guide()
}
function guide(){
 $('guide').textContent=manual?'左右拖动 · 手动驱动':focus>=0?'已选中 · '+m.roles[focus]:openGoal?'分层示意 · 保留运动关系':'拖动旋转 · 点选部件'
}
function render(){
 if(!renderer||!step)return;
 for(const g of rig.parts)g.position.copy(g.userData.shift).multiplyScalar(open);
 const value=step(u*TAU);
 if($('value').textContent!==value)$('value').textContent=value;
 const f=showEnd?1:u-floor(u);
 $('phase').value=round(f*3600);$('percent').value=round(100*f)+'%';
 renderer.render(scene,camera);dirty=false
}
function frame(t){
 if(disposed)return;
 let elapsed=lastTime?min(.09,(t-lastTime)/1000):0;lastTime=t;
 if(playing&&!document.hidden){u+=elapsed*+$('rate').value*dir/m.seconds;dirty=true}
 if(open!==openGoal){
  open+=reduced?openGoal-open:clamp(openGoal-open,-elapsed*2.2,elapsed*2.2);
  if(abs(openGoal-open)<.002)open=openGoal;
  fitCamera()
 }
 if(dirty)render();requestAnimationFrame(frame)
}
function syncFocus(){
 if(model)model.traverse(o=>{if(o.isMesh){const active=focus<0||o.userData.role===focus;o.material=active?o.userData.orig:ghost;o.castShadow=active}});
 [...$('roles').children].forEach((b,i)=>b.setAttribute('aria-pressed',focus===i));
 $('desc').textContent=focus<0?m.trick:m.details[focus];guide();dirty=true
}
function selectRole(i){focus=i===focus?-1:i;syncFocus()}
function pick(e){
 if(!model)return;
 const box=canvas.getBoundingClientRect(),x=2*(e.clientX-box.left)/box.width-1,y=1-2*(e.clientY-box.top)/box.height;
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x,y),camera);
 const hit=ray.intersectObject(model,true).find(h=>h.object.userData.role>=0);
 selectRole(hit?.object.userData.role??-1)
}
function variant(which){
 alt=which;[...$('choose').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===alt));if(renderer){build();if(activeStop>=0)jumpTo(activeStop)}
}
function courseAt(i){
 course=(i+machines.length)%machines.length;m=machines[course];activeStop=-1;showEnd=false;u=m.start;focus=-1;alt=0;dir=1;open=0;setManual(false);setOpen(false);initialView();
 $('reverse').setAttribute('aria-pressed',false);$('rate').value='1';
 $('topic').textContent='第 '+pad(course+1)+' 课　 /　'+m.topic;
 $('name').textContent=$('stamp').textContent=m.name;$('task').textContent=m.task;$('metric').textContent=m.read;
 document.title=m.name+' · 机械结构示教室';
 if(!embedded&&/^https?:$/.test(location.protocol)){
  const link=document.getElementById('hostLink')||document.createElement('a');
  link.id='hostLink';link.href='../#lab11/'+m.key;
  link.textContent='在主平台打开实验室 11 ↗';
  document.querySelector('footer').prepend(link)
 }
 if(embedded){
  postRoom('lesson',{key:m.key});
  document.getElementById('related2d')?.remove();
  if(m.model){
   const link=document.createElement('button');
   link.id='related2d';link.textContent='查看平面模型 '+pad(m.model);
   link.onclick=()=>postRoom('related',{key:m.key});
   document.querySelector('.panel').append(link)
  }
 }
 $('roles').innerHTML=m.roles.map((name,i)=>`<button aria-pressed="false"><i style="--tone:${['#1762dc','#df8a17','#009985'][i]}"></i><span>${['输入','传递','输出'][i]}</span>${name}${icon('right')}</button>`).join('');
 [...$('roles').children].forEach((b,i)=>b.onclick=()=>selectRole(i));
 $('factor').textContent=m.adjust[0];$('choose').innerHTML=m.adjust.slice(1).map(name=>'<button>'+name+'</button>').join('');
 [...$('choose').children].forEach((b,i)=>b.onclick=()=>{play(false);variant(i)});
 $('steps').innerHTML=stops[m.key].map(([s],i)=>'<button aria-pressed="false"><i></i>'+s+'</button>').join('');
 [...$('steps').children].forEach((b,i)=>b.onclick=()=>jumpTo(i));
 const rail=$('rail');
 [...rail.children].forEach((b,i)=>i===course?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 const selected=rail.children[course];
 rail.scrollLeft=selected.offsetLeft-rail.offsetLeft+selected.offsetWidth/2-rail.clientWidth/2;
 if(renderer){variant(0);play(!reduced)}else{$('still').src=imageFor(m.key);syncFocus()}
}
function change(i){
 if(embedded){courseAt(i);window.scrollTo(0,0);return}
 const next=machines[(i+machines.length)%machines.length];location.hash=next.key
}
function route(){const idx=machines.findIndex(v=>v.key===(embedded?embedded[1]:location.hash.slice(1)));courseAt(idx===-1?5:idx)}
function projection(){
 document.body.classList.toggle('project');const flag=document.body.classList.contains('project');postRoom('projection',{project:flag});
 $('big').innerHTML=icon(flag?'close':'expand')+(flag?'退出投影':'课堂投影');$('big').setAttribute('aria-label',flag?'退出投影':'课堂投影');window.scrollTo(0,0);resize()
}
function controls(){
 $('rail').innerHTML=machines.map((v,i)=>`<button><small>${pad(i+1)}</small><img alt="" src="${imageFor(v.key)}">${v.name}</button>`).join('');
 [...$('rail').children].forEach((b,i)=>b.onclick=()=>change(i));
 $('prev').onclick=()=>change(course-1);$('next').onclick=()=>change(course+1);
 $('help').onclick=()=>{$('manual').showModal();play(false)};$('close').onclick=()=>$('manual').close();
 for(const id of ['big','help'])$(id).setAttribute('aria-label',$(id).textContent);
 $('big').onclick=projection;
 $('play').onclick=()=>play(!playing);$('manualDrive').onclick=()=>setManual(!manual);
 $('reverse').onclick=()=>{dir*=-1;$('reverse').setAttribute('aria-pressed',dir<0)};
 $('home').onclick=()=>{initialView();fitCamera()};
 $('ortho').onclick=()=>{yaw=pitch=0;zoom=1;fitCamera()};
 $('all').onclick=()=>selectRole(-1);
 $('explode').onclick=()=>setOpen(!openGoal);
 $('phase').oninput=e=>{play(false);markStop();const k=floor(u)-(showEnd?1:0);showEnd=+e.target.value===3600;u=k+e.target.value/3600;render()};
 const contacts=new Map();let origin,motion,pinch;
 const separation=()=>{const [p,q]=[...contacts.values()];return hypot(p.x-q.x,p.y-q.y)};
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});origin=[e.clientX,e.clientY];motion=0;
  if(contacts.size>=2){motion=100;pinch=[max(1,separation()),zoom]}
 };
 canvas.onpointermove=e=>{
  const p=contacts.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  motion+=hypot(dx,dy);
  if(contacts.size>1)zoom=clamp(pinch[1]*separation()/pinch[0],.5,2.6);
  else if(manual){markStop();showEnd=false;u+=dx/(canvas.clientWidth*.76);dirty=true;return}
  else {yaw-=dx*.011;pitch=clamp(pitch+dy*.011,-1.48,1.49)}
  fitCamera()
 };
 canvas.onpointerup=e=>{if(contacts.size===1&&motion<5)pick(e);contacts.delete(e.pointerId)};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>contacts.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0014),.5,2.6);fitCamera()};
 window.addEventListener('keydown',e=>{
  if($('manual').open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&document.body.classList.contains('project'))projection();
  if(e.target.matches('input,select')||e.code==='Space'&&e.target.matches('button'))return;
  if(e.code==='Space'){e.preventDefault();play(!playing)}
  if(e.code==='KeyE')setOpen(!openGoal);
  if(e.code==='KeyM')setManual(!manual);
  if(e.code==='KeyR')$('home').click();
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();play(false);markStop();showEnd=false;u+=(e.code==='ArrowLeft'?-1:1)/360;dirty=true}
 });
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();play(false)});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 if(!embedded)window.addEventListener('hashchange',route);new ResizeObserver(resize).observe($('stage'))
}
setup();controls();resize();route();requestAnimationFrame(frame);

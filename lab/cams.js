'use strict';
const lawNames=['等速','等加速等减速','简谐','摆线','五次多项式'];
function law(k,x){
 switch(k){
  case 0:return [x,1,0,0];
  case 1:return x<.5?[2*x*x,4*x,4,0]:[1-2*(1-x)**2,4*(1-x),-4,0];
  case 2:return [(1-cos(PI*x))/2,PI*sin(PI*x)/2,PI*PI*cos(PI*x)/2,-(PI**3)*sin(PI*x)/2];
  case 3:return [x-sin(TAU*x)/TAU,1-cos(TAU*x),TAU*sin(TAU*x),TAU*TAU*cos(TAU*x)];
  default:return [10*x**3-15*x**4+6*x**5,30*x*x*(1-x)**2,60*x*(1-x)*(1-2*x),60*(1-6*x+6*x*x)]
 }
}
function camMotion(p,t){
 const v=mod(t)/D,d=p.rise,w=d+p.rest,h=w+p.fall;
 let rise=v<d,back=v>=w&&v<h,span=(rise?d:p.fall)*D,x=rise?v/d:(v-w)/p.fall;
 const edge=[0,d,w,h,360].some(a=>abs(v-a)<1e-6),midpoint=(rise||back)&&abs(x-.5)<1e-6;
 let [s,ds,dd,j]=rise||back?law(p.law,x):[v>=d&&v<w?1:0,0,0,0];
 const k=back?-p.h:p.h;
 return {s:back?p.h*(1-s):s*p.h,ds:ds*k/span,dd:dd*k/span**2,j:j*k/span**3,edge,midpoint,stage:rise?'推程':v<w?'远休止':back?'回程':'近休止'}
}
function camPoint(p,t){
 const m=camMotion(p,t),sw=p.type===3,flat=p.type===2,roller=p.type===1||sw?p.roller:0,e=sw||flat?0:p.e;
 const z=sqrt((p.r+roller)**2-e*e),anchor=[105,z],tip=sw?ray(anchor,105,PI-m.s/105):[e,z+m.s];
 const dir=sw?[sin(m.s/105),cos(m.s/105)]:[0,1],vel=S(K(dir,m.ds),normal(tip)),n=unit(normal(vel));
 const contact=flat?[m.ds,z+m.s]:S(tip,K(n,roller));
 return {...m,tip,contact,anchor,n:flat?[0,1]:n,roller,alpha:flat?0:acos(abs(dot(n,dir)))/D,theory:rot(tip,-t),actual:rot(contact,-t)}
}
const profile=memo(p=>{
 guard(p.rise+p.rest+p.fall<=360,'分段超出 360° · 缩短推程、远休止或回程');
 guard(p.type>1||abs(p.e)<p.r+(p.type===0?0:p.roller),'偏距超出理论基圆，推杆无初始交点');
 const n=720,pts=seq(n,i=>camPoint(p,i*TAU/n)),r=pts[0].roller;
 let maxA=0,index=0,minR=Infinity,bad=[];
 pts.forEach((s,i)=>{
  if(s.alpha>maxA){maxA=s.alpha;index=i}
  const a=pts[mod(i-1,n)].theory,c=pts[(i+1)%n].theory,b=s.theory;
  const v=S(b,a),w=S(c,b),den=-2*cross(v,w);
  if(den>1e-11){
   const rho=len(v)*len(w)*len(S(c,a))/den;minR=min(minR,rho);
   if(rho<=r+.05)bad.push(i)
  }
  if(p.type===2&&p.r+s.s+s.dd<=0)bad.push(i)
 });
 return {pts,maxA,index,minR:num(minR)?minR:null,bad}
});
function drawCam(p,t,s,prof,id){
 const o=[id===37?294:350,181],k=min(128/(p.r+p.h+2*s.roller+abs(p.e)),2.3),m=z=>A(o,K(z,k)),world=z=>m(rot(z,t));
 const tip=m(s.tip),cp=m(s.contact),n=s.n;
 let list=prof.pts.filter((a,i)=>id!==38||floor(i*p.steps/720)!==floor((i-1)*p.steps/720));
 let out=shape(list.map(a=>world(a.actual)),B,'#b8d6ff',3)+C(o,p.r*k,'none',B,1.8,'7 5');
 if(vis.guide)out+=poly(prof.pts.concat(prof.pts[0]).map(a=>world(a.theory)),V,1.6,'none','6 5');
 if(id===38&&vis.detail>0){
  const rings=list.filter((a,i)=>i<list.length*vis.detail/3);
  for(let a of rings)out+=C(world(a.theory),max(2,s.roller*k),'none','#008f8088',1);
 }
 if(id===39)out+=prof.bad.map(i=>C(world(prof.pts[i].actual),3,E,E)).join('')+C(world(prof.pts[prof.index].actual),6,O,W);
 const marker=ray(o,p.r*k*.73,t);
 out+=bar(o,marker,B,15)+pin(o)+pin(marker,7);
 if(p.type===3)out+=bar(m(s.anchor),tip,G,16)+base(m(s.anchor))+pin(m(s.anchor));
 else out+=bar(tip,[tip[0],371],G,15)+rect([tip[0],346],41,24,'#d0dbeb',I);
 if(p.type===2)out+=bar([min(tip[0],cp[0])-43,tip[1]+5],[max(tip[0],cp[0])+43,tip[1]+5],I,10);
 if(s.roller)out+=C(tip,s.roller*k,'#e5fffb',G,3)+pin(tip,min(7,s.roller*k*.54));
 if(vis.contact)out+=arrow(cp,A(cp,K(n,69)),E,2.6,'n')+C(cp,5,E,W,2);
 out+=turnHit(o,marker,0,Math.sign(p.rpm)||1);
 if(id===38){
  let x=82;[p.rise,p.rest,p.fall,360-p.rise-p.rest-p.fall].forEach((v,i)=>{
   let w=556*v/360;out+=rect([x+w/2,21],w,12,palette[i],'none',2);x+=w;
   if(i<3)out+=C([x,21],7,W,palette[i])+hit([x,21],z=>{
    let b=(z[0]-82)*360/556;
    if(!i){b=clamp(b,20,min(240,p.rise+p.rest));return {rise:b,rest:p.rise+p.rest-b}}
    if(i===1){b=clamp(b,p.rise,p.rise+p.rest+p.fall-20);return {rest:b-p.rise,fall:p.rise+p.rest+p.fall-b}}
    return {fall:clamp(b-p.rise-p.rest,20,360-p.rise-p.rest)}
   },15)
  })
 }
 if(id===37){
  const x=500,y=155;
  lawNames.forEach((v,i)=>{out+=poly(seq(91,(_,u)=>[x+152*u,y+113*law(i,u)[0]]),palette[i],i===p.law?4:1.5)+T([568,127-i*21],v,palette[i],14)});
  out+=T([574,300],'单次推程 s / h')
 }
 return out
}
for(let id=36;id<=39;id++){
 M(id,['滚子半径变化时，升程会跟着变吗？','五种运动规律在休止段附近有什么区别？','反转法怎样从滚子中心轨迹得到实体轮廓？','增大滚子半径可能引发什么问题？'][id-36],
 's = h f(θ/β)，v = ωs′，a = ω²s″，j = ω³s‴。滚子轮廓为节曲线的内法向等距线。',
 '恒速、刚性接触。曲率用 0.5° 三点差分估计，平底按包络线计算，摆杆长 105 mm、升程按弧长。',[Q('type','从动件','尖顶|滚子|平底|摆动滚子',1),Q('law','运动规律',lawNames.join('|'),3),L('h','升程',30,5,90),L('r','基圆半径',48,10,120),L('roller','滚子半径',12,2,50),L('e','直动偏距',0,-50,50),deg('rise','推程',120,20,240),deg('rest','远休止',60,0,240),deg('fall','回程',120,20,240),speed(30),...(id===38?[N('steps','包络分点',48,8,240)]:[]),...(id===39?[deg('allow','压力角限值',32,5,75)]:[])],(p,u)=>{
 const t=phase(p,u),prof=profile(p),s=camPoint(p,t),w=p.rpm*RPM;
 const edge=s.edge&&p.law<3||p.law===1&&s.midpoint;
 const data={'位移 mm':s.s,'速度 mm/s':s.edge&&!p.law?null:s.ds*w,'加速度 mm/s²':edge?null:s.dd*w*w,'跃度 mm/s³':edge||s.edge?null:s.j*w**3,'压力角 °':s.alpha,'最大压力角 °':prof.maxA,'对应位置 °':prof.index/2,'最小凸曲率半径 mm':prof.minR,'近休止 °':360-p.rise-p.fall-p.rest};
 if(id===37)for(let i=0;i<5;i++){
  const alt=camMotion({...p,law:i},t),ed=alt.edge&&i<3||i===1&&alt.midpoint;
  data[lawNames[i]+' mm']=alt.s;
  data[lawNames[i]+' mm/s']=alt.edge&&i===0?null:alt.ds*w;
  data[lawNames[i]+' mm/s²']=ed?null:alt.dd*w**2;
  data[lawNames[i]+' mm/s³']=ed||alt.edge?null:alt.j*w**3;
 }
 let info=s.stage+' · '+['速度不连续','加速度分段跳变','加速度与休止段不连续','加速度连续，跃度跳变','加速度连续，跃度跳变'][p.law];
 if(id===38)info='拖动底部的分界点 · 紫线为理论轨迹，蓝线为实际轮廓';
 if(id===39)info=prof.bad.length?'尖点临界或失真 · 红点为风险区':p.law===0?'等速边界导数不连续，需进一步校核':prof.maxA>p.allow?'压力角超过允许值':'采样校核通过 · 橙点标记最大压力角';
 return R(data,()=>drawCam(p,t,s,prof,id),info,{profile:prof})
 })
}

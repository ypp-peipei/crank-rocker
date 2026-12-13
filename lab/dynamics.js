'use strict';
const balanceFields=()=>[mass('m1','质量 1',2),L('r1','偏心半径 1',55,1,100),deg('t1','安装角 1',15),mass('m2','质量 2',2),L('r2','偏心半径 2',55,1,100),deg('t2','安装角 2',195),speed(120,'rpm','转子转速',1500)];
const planes=()=>[L('z1','平面 1',-65,-130,130),L('z2','平面 2',65,-130,130),Q('view','观察方向','端视|侧视|轴测装配',1)];
function balance(p,u,id){
 const t=phase(p,u),w=p.rpm*RPM,Z=[p.z1||0,p.z2||0,p.za,p.zb].map(x=>(x||0)*mm);
 const rows=seq(id===23?4:2,i=>{let j=i+1,r=p['r'+j]*mm,m=p['m'+j],a=p['t'+j]*D;return {r,m,a,z:Z[i],v:polar(m*r,a)}});
 const sum=(count,order)=>rows.slice(0,count).reduce((v,e)=>A(v,K(e.v,order?e.z:1)),[0,0]);
 let U=sum(2,0),H=sum(2,1),uf=sum(4,0),hf=sum(4,1),correction;
 if(id===23){
  guard(Z[2]!==Z[3],'校正面重合 · 不能独立校正力偶，请移动其中一面');
  const a=K(S(H,K(U,Z[3])),1/(Z[3]-Z[2])),b=S(K(U,-1),a);
  correction={m3:len(a)/rows[2].r,t3:mod(ang(a))/D,m4:len(b)/rows[3].r,t4:mod(ang(b))/D}
 }
 const data={'离心力 N':len(uf)*w*w,'力偶 N·m':len(hf)*w*w,'合向量 kg·mm':len(uf)*1e3,'一阶矩 kg·mm²':len(hf)*1e6,'质心偏心 mm':len(uf)*1e3/rows.reduce((z,v)=>z+v.m,0),'水平力 N':rot(uf,t)[0]*w*w};
 if(id===23)Object.assign(data,{'原合量 kg·mm':len(U)*1e3,'原一阶矩 kg·mm²':len(H)*1e6,'校核':len(uf)*1e3<=p.tol&&len(hf)*1e6<=p.tolH?'达标':'超差'});
 const draw=()=>{
 let o=[215,196],z='',handles='';
 if(p.view===2){
  const P=projector([324,199],t);
  z+=triad()+solid(P,[0,0,0],12,12,370,F,18,0);
  rows.forEach(({z:ax,r,m,a},i)=>{
   let x=ax*1100+(i-1)*cam3.spread;
   z+=solid(P,[x,0,0],102,102,12,palette[i],32,0)+C(P([x,r*1000*cos(a+t),r*1000*sin(a+t)]),10,palette[i],W)
  });return z
 }
 if(p.view===1){
  z=bar([58,195],[437,195],F,18);
  rows.forEach(({z:ax,r,m,a},i)=>{
   const x=248+ax*1210,y=195+1000*r*sin(a+t);
   z+=rect([x,195],15,230,palette[i]+'30',palette[i])+line([x,195],[x,y],palette[i],6)+C([x,y],12,palette[i],W)+tag([x,195],['1','2','A','B'][i],[0,137]);
   handles+=hit([x,y],q=>({[['z1','z2','za','zb'][i]]:(q[0]-248)/1.21}))
  })
 }else{
  z=C(o,134,'#e4edf9',F,3)+C(o,116,W,F,1.5,'6 5')+pin(o)+guide([59,196],[371,196])+guide([215,44],[215,348]);
  rows.forEach(({r,m,a},i)=>{
    const x=ray(o,r*1200,t+a);
    z+=line(o,x,palette[i],3)+C(x,clamp(10+sqrt(m)*3,10,24),palette[i],W,3)+T(x,['1','2','A','B'][i],W,15).replace('#f8fbff',palette[i]);
    handles+=hit(x,pt=>({['t'+(i+1)]:mod(ang(S(pt,o))-t)/D,['r'+(i+1)]:len(S(pt,o))/1.2}),19)
  });
  z+=C(A(o,K(rot(uf,t),1200/rows.reduce((a,v)=>a+v.m,0))),4,E,W)
 }
 for(let j=0;j<2;j++){
  let b=[537,285-170*j],a=b,k=94/(rows.reduce((sum,q)=>sum+len(q.v)*(j?abs(q.z):1),0)||1);
  for(let i=0;i<rows.length;i++){
   const v=rows[i],c=A(a,K(rot(v.v,t),k*(j?v.z:1)));
   z+=arrow(a,c,palette[i]);a=c
  }
  z+=line(a,b,E,2,'5 4')+C(b,4,I,W)+T([557,j?22:194],j?'一阶矩闭合图':'质径积闭合图',I,15)
 }
 return z+handles
 };
 return R(data,draw,(p.view===1?'拖动质量沿轴调整截面':p.view===2?'装配视图 · 轴向间距仅作示意':'拖动质量调整半径和相位')+' · '+(len(uf)<1e-7&&len(hf)>1e-7?'合力抵消，力偶仍存在':'红色虚线表示残差'),{correction})
}
for(let id=21;id<=23;id++)M(id,['两个质径积怎样相消？','为什么合力为零仍会振动？','怎样用两个校正面同时消除合力和力偶？'][id-21],'U = Σ m r，H = Σ z m r，|F| = ω²|U|，|M| = ω²|H|','刚性、恒速转子，基体视为已平衡，质心仅统计偏心质量。',[...balanceFields().map(f=>id===21&&f.k==='t2'?{...f,v:122}:f),...(id===21?[]:planes()),...(id===23?[L('za','校正面 A',-100,-130,130),L('zb','校正面 B',100,-130,130),...[3,4].flatMap(j=>[N('m'+j,'配重 '+(j===3?'A':'B'),0,0,120,.0001,'kg'),L('r'+j,'安装半径 '+(j===3?'A':'B'),60,5,100),deg('t'+j,'安装角 '+(j===3?'A':'B'),0,0,360,.01)]),N('tol','合量限值',.5,.01,10,.01,'kg·mm'),N('tolH','力偶限值',25,.1,400,.1,'kg·mm²')]:[])],(p,u)=>balance(p,u,id),{space:p=>p.view===2});
const inertia=(k='J',l='等效惯量',v=2)=>N(k,l,v,.01,25,.01,'kg·m²'),torque=(k,l,v)=>N(k,l,v,0,100,.1,'N·m');
function torqueState(p,t){
 const w0=p.initial*RPM,T=p.mode===2?0:p.T,first=(T-p.load)/p.J,second=first-(p.mode===1?p.step/p.J:0),a=min(t,p.at),b=t-a;
 let z0=w0*a+first*a*a/2,w1=w0+first*a,w=w1+second*b;
 return {w,teta:z0+w1*b+second*b*b/2,alpha:t>=p.at?second:first,T,w0}
}
M(24,'驱动力矩恰好平衡阻力矩时，动能如何变化？','Jω̇ = T驱 − T阻，ΔE = ∫ T净 dθ','分段恒转矩精确积分，停车后锁止。测试周期 6 秒，不把负速当作反向启动。',[Q('mode','工况','启动或稳态|负载阶跃|自由停车'),speed(30,'initial','初始转速',500),torque('T','驱动力矩',14),torque('load','阻力矩',8),torque('step','阶跃负载',15),N('at','阶跃时刻',3,.1,5.9,.1,'s'),inertia()],(p,u)=>{
 guard(p.initial>=0,'初速应非负，本算例停车后锁止');
 let t=u*6,s=torqueState(p,t);
 if(s.w<0){let l=0,r=t;for(let i=0;i<42;i++){let j=(l+r)/2;if(torqueState(p,j).w>0)l=j;else r=j}s=torqueState(p,l);s.w=s.alpha=0}
 let en=p.J*s.w**2/2,net=en-p.J*s.w0**2/2;
 return R({'转速 rpm':s.w/RPM,'转角 rad':s.teta,'角加速度 rad/s²':s.alpha,'净功率 W':s.alpha*p.J*s.w,'动能 J':en,'净功 J':net,'驱动力矩 N·m':s.T,'阻力矩 N·m':s.T-s.alpha*p.J},()=>wheel(mid,121,B,s.teta)+(s.alpha?turn(mid,142,.75,s.alpha<0?-1:1,s.alpha<0?O:G):'')+T([360,27],'t = '+fmt(t)+' s · '+fmt(s.w/RPM)+' rpm'),s.w===0?'静止':'箭头表示净力矩方向 · t = '+fmt(t)+' s',{angle:s.teta/D,state:s})
},{period:()=>6,time:true});
M(25,'从动轴转速为参考轴的一半，其折算惯量是多少？','Jₑ = Σ[Jᵢ (ωᵢ/ω₀)² + mᵢ (vᵢ/ω₀)²]，Tₑ = ΣP / ω₀','理想定比传动，滑块位移用 r cos θ 折算。',[inertia('J','输入惯量',1),inertia('J2','从动惯量',4),N('ratio','从动 / 输入',.5,.1,3,.05),Q('ref','参考轴','输入轴|从动轴'),mass(),L('r','曲柄长度',60),torque('load','从动力矩',8),speed(30)],(p,u)=>{
 let t=phase(p,u),ratio=p.ratio,z=p.ref?ratio:1,j=p.J2*(ratio/z)**2,Je=p.J/z**2+j+p.mass*(p.r*mm*sin(t)/z)**2;
 return R({'从动折算 kg·m²':j,'总等效 kg·m²':Je,'折算矩 N·m':p.load*ratio/z,'动能 J':Je*(p.rpm*RPM*z)**2/2},()=>line([183,210],[502,210],F,9)+wheel([183,210],96,B,t)+wheel([502,210],86,G,t*ratio)+T([183,49],'输入轴')+T([502,49],'从动轴')+rect([183+69*cos(t),84],41,24,'#ffce94',O),'速度比平方决定折算惯量，轴线示意不按轮径定比')
});
const energyCycle=memo((T,R1,amp,offset,phase,step=720)=>{
 const v=i=>T+amp*sin(TAU*i/step)-R1-offset*cos(2*TAU*i/step+phase*D),a=[0];
 for(let i=1;i<=step;i++)a.push(a.at(-1)+(v(i-1)+v(i))*PI/step);
 const low=min(...a),high=max(...a);return {a,low,high,delta:high-low,drift:a.at(-1),maxAt:a.indexOf(high)*360/step,minAt:a.indexOf(low)*360/step}
});
const torqueFields=()=>[torque('T','平均驱动',22),torque('load','平均阻力',22),torque('amp','驱动正弦幅值',9),torque('amp2','阻力二次幅值',3),deg('shift','阻力相位',0),speed(120,'rpm','名义转速',600),inertia('J','现有惯量',.5)];
for(const id of [26,27])M(id,id===26?'怎样识别一周期中的最大盈亏功？':'薄环和实心盘在同质量下，谁更能抑制速度波动？','ΔE = max W − min W，J需 = ΔE / (δ ω̄²)，E = Jω² / 2','驱动为正弦、负载为二次余弦，积分步长 0.5°。以极值转速均值作为设计转速。',[...torqueFields(),...(id===26?[]:[mass(),L('r','飞轮半径',210,30,550),Q('ring','飞轮类型','实心盘|薄环'),N('delta','允许波动系数',.05,.005,.3,.005)])],(p,u)=>{
 guard(p.rpm>0,'需给出正的名义转速');
 const {a,delta,low,drift,maxAt,minAt}=energyCycle(p.T,p.load,p.amp,p.amp2,p.shift);
 const t=u*TAU,ω=p.rpm*RPM,energy=a[round(u*720)],extra=p.mass?(p.r*mm)**2*p.mass*(p.ring?1:.5):0;
 const J=p.J+extra,steady=abs(drift)<1e-6,need=steady&&p.delta?delta/(p.delta*ω*ω):null;
 function at(j){let v=ω-delta/(2*j*ω);return v<0?null:sqrt(max(0,v*v+2*(energy-low)/j))/RPM}
 const first=at(p.J),second=at(J);
 let data={'累计功 J':energy,'输入 N·m':p.T+p.amp*sin(t),'阻力 N·m':p.load+p.amp2*cos(2*t+p.shift*D),'盈亏功 J':delta,'净功 J':drift,'峰值角 °':maxAt,'谷值角 °':minAt};
 if(id===27)data={'加装后 rpm':steady?second:null,'原转速 rpm':steady?first:null,'总需求 kg·m²':need,'需增加 kg·m²':need!=null?max(0,need-p.J):null,'已加 kg·m²':extra,'现有 kg·m²':p.J,'波动系数':steady&&second!=null?delta/(J*ω**2):null,'能量复核 J':steady&&second!=null?J*((ω+delta/2/J/ω)**2-(ω-delta/2/J/ω)**2)/2:null,...data};
 return R(data,()=>{
 if(id===26){
  const yo=y=>85+225*(y-low)/(delta||1);
  return line([86,yo(0)],[636,yo(0)],F)+poly(a.map((v,i)=>[86+550*i/720,yo(v)]),B,3)+[maxAt,minAt].map(x=>C([86+550*x/360,yo(a[round(2*x)])],6,O,W)+T([86+550*x/360,yo(a[round(2*x)])+22],fmt(x)+'°')).join('')+line([86+550*u,55],[86+550*u,349],E,2)+T([360,29],'累计功 W / J · 0° 至 360°')
 }
 return [first,second].map((v,i)=>{
  const x=188+344*i;
  return wheel([x,210],97,i?G:B,t)+(i?C([x,210],106,'none',O,p.ring?15:6):'')+T([x,60],(i?'加装后  ':'原系统  ')+(steady&&v!=null?fmt(v)+' rpm':'—'))
 }).join('')
 },!steady?'周期净功不为零 · 存在转速漂移，不作周期稳态设计':first==null?'原系统储能不足，无法维持给定平均速度':id===27?'按相同主轴角对照 · '+(second!=null&&J>=need?'达到波动要求':'需要增加惯量'):'橙点表示累计功最高与最低位置')
});

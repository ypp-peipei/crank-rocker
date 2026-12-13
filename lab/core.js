'use strict';
// Registry, plane vector algebra and display-unit adapters. Time in s, angles in rad.
// Drawing and geometric closures use the labelled length scale. Dynamics use SI.
const labs=[
 [1,7,'机构结构与运动简图','结构分析','副与约束、自由度、杆组','Structure'],
 [8,14,'平面机构运动分析','运动分析','瞬心、矢量、多边形','Kinematics'],
 [15,20,'力分析、摩擦与效率','受力分析','平衡、自锁、功率流','Forces'],
 [21,23,'刚性转子平衡','转子平衡','质径积、力偶、双面校正','Balancing'],
 [24,27,'机械系统动力学','动力学','等效惯量、能量、飞轮','Dynamics'],
 [28,35,'平面连杆机构','连杆机构','倒置、急回、逆向设计','Linkages'],
 [36,39,'凸轮机构设计','凸轮设计','运动规律、包络、曲率','Cams'],
 [40,44,'齿轮机构设计','齿轮设计','渐开线、啮合、根切','Gears'],
 [45,48,'齿轮系与减速器','轮系设计','速比、行星、谐波传动','Gear trains'],
 [49,50,'间歇机构与系统设计','系统设计','分度、动作时序、协调','Systems']
];
const refs=[
 ['CMU · 运动副与自由度','https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt4.html'],
 ['Illinois · 刚体运动学','https://mechref.engr.illinois.edu/dyn/rkg.html'],
 ['Engineering Statics · 摩擦与螺纹','https://engineeringstatics.org/Chapter_09-screw-friction.html'],
 ['MIT · 旋转不平衡','https://ocw.mit.edu/courses/2-003sc-engineering-dynamics-fall-2011/resources/lecture-9-rotating-imbalance/'],
 ['RoyMech · 飞轮储能','https://roymech.org/Useful_Tables/Cams_Springs/Flywheels'],
 ['CMU · 平面连杆','https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt5.html'],
 ['CMU · 凸轮运动规律','https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt6.html'],
 ['KHK · 啮合线长度','https://khkgears.net/new/gear_knowledge/gear-nomenclature/length-of-path-of-contact.html'],
 ['tec-science · Willis 方程','https://www.tec-science.com/mechanical-power-transmission/planetary-gear/transmission-ratios-of-planetary-gears-willis-equation/'],
 ['RoyMech · 间歇运动','https://www.roymech.co.uk/Useful_Tables/Cams_Springs/mechanism-selection/']
];
const models={}, PI=Math.PI, TAU=2*PI,D=PI/180, RPM=PI/30, mm=.001, g=9.81;
const {sin,cos,tan,atan,atan2,sqrt,hypot,abs,min,max,round,floor,ceil,pow}=Math;
const acos=x=>Math.acos(clamp(x,-1,1)),clamp=(x,a,b)=>min(b,max(a,x)),mod=(x,d=TAU)=>((x%d)+d)%d;
const num=x=>typeof x==='number'&&Number.isFinite(x),pad=n=>String(n).padStart(2,'0');
function fmt(v,d=2){return num(v)?(abs(v)<1e-9?'0':abs(v)<.001||abs(v)>1e6?v.toExponential(2):String(+v.toFixed(d))):typeof v==='string'?v:'—'}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=(a,b)=>[a[0]+b[0],a[1]+b[1]],S=(a,b)=>[a[0]-b[0],a[1]-b[1]],K=(a,s)=>[a[0]*s,a[1]*s];
const polar=(r,t)=>[r*cos(t),r*sin(t)],ray=(o,r,t)=>A(o,polar(r,t)),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const len=a=>hypot(...a),ang=a=>atan2(a[1],a[0]),normal=a=>[-a[1],a[0]],unit=a=>K(a,1/(len(a)||1)),rot=(a,t)=>polar(len(a),ang(a)+t),mix=(a,b,s=.5)=>A(a,K(S(b,a),s));
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i,i/(n-1||1)));
const degrees=a=>mod(a/D+180,360)-180;
function intersect(a,u,b,v){let d=cross(u,v);return abs(d)<1e-9?null:A(a,K(u,cross(S(b,a),v)/d))}
const N=(k,label,v,min,max,step=1,unit='')=>({k,label,v,min,max,step,unit,type:'number'}),L=(k,title,v,m=5,M=250,d=1)=>N(k,title,v,m,M,d,'mm'),
  deg=(k,title,v,m=0,M=360,d=1)=>N(k,title,v,m,M,d,'°'),speed=(v=12,k='rpm',label='输入转速',range=180)=>N(k,label,v,-range,range,1,'rpm'),
  Q=(k,label,items,v=0)=>({k,label,items:items.split('|'),v,type:'select'}),
  toggle=(k,label,v=0)=>Q(k,label,'关闭|开启',v),
  textField=(k,label,v)=>({k,label,v,type:'text'});
function M(id,question,formula,assume,fields,solve,opts={}){
 const group=labs.findIndex(([a,b])=>id>=a&&id<=b);
 models[id]={id,name:titles[id],group,question,formula,assume,fields,solve,...opts};
}
const defaults=m=>Object.fromEntries(m.fields.map(f=>[f.k,f.v]));
const R=(data,draw,info='',extra={})=>({data,draw,info,...extra});
function guard(test,message){if(!test)throw new RangeError(message)}
function read(m,p,u){
 try{
  const r=m.solve(p,u);
  guard(r&&r.data&&typeof r.draw==='function','未返回有效构型');
  for(const v of Object.values(r.data))guard(typeof v!=='number'||num(v),'数值不收敛，检查输入与奇异点');
  return r;
 }catch(e){if(!(e instanceof RangeError))throw e;return {error:e.message,data:{}}}
}
function duration(m,p){return m.period?m.period(p):p.rpm!=null&&p.rpm!==0?60/abs(p.rpm):6}
const phase=(p,u)=>TAU*u*(p.rpm==null?1:Math.sign(p.rpm));
function memo(fn,limit=6){
 const map=new Map;return (...args)=>{const k=JSON.stringify(args);if(map.has(k))return map.get(k);
 const result=fn(...args);if(map.size>=limit)map.delete(map.keys().next().value);map.set(k,result);return result}
}
function numericList(s,groups=1){
 const arr=s.trim().split(/[;；\n]+/).map(row=>row.trim().split(/[\s,，]+/).map(Number));
 guard(arr.every(a=>a.length===groups&&a.every(n=>num(n)&&abs(n)<1e5))&&s.trim(),'数据格式不符，每组填写 '+groups+' 个数，用分号分组');return arr
}
function validate(m,p){
 guard(p&&typeof p==='object','参数缺失');
 for(const f of m.fields){
  const v=p[f.k];
  if(f.type==='text')guard(typeof v==='string'&&v.length<=2000,'参数文本无效');
  else if(f.type==='select')guard(Number.isInteger(v)&&f.items[v]!=null,'未知选项');
  else guard(num(v)&&v>=f.min&&v<=f.max,f.label+' 超出范围');
 }
 return Object.fromEntries(m.fields.map(f=>[f.k,p[f.k]]));
}

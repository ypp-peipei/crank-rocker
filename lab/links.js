'use strict';
const linkFields=(sizes=[40,140,90,170])=>['a','b','c','d'].map((k,i)=>L(k,'杆 '+(i+1)+' · '+['AB','BC','CD','DA'][i],sizes[i],5,300));
const branch=()=>Q('branch','装配分支','开式 ＋|交叉 −'),frameChoice=()=>Q('base','机架','杆 1|杆 2|杆 3|杆 4',3);
const commonLink=()=>[...linkFields(),branch(),speed()];
const linkMemo=memo((a,b,c,d,base,drive)=>{
 const lengths=[a,b,c,d],order=seq(4,i=>mod(base+(drive?-1:1)*(i+1),4));
 [a,b,c,d]=order.map(i=>lengths[i]);
 const sorted=[a,b,c,d].sort((x,y)=>x-y),[s,h,j,l]=sorted;
 guard(l<s+h+j,'不可装配 · 最长杆须短于其余三杆之和，等长时只能排成直线');
 const margin=h+j-s-l;
 const type=margin===0?'等号临界':margin<0?'双摇杆（非格拉肖夫）':d===s?'双曲柄':b===s?'双摇杆':'曲柄摇杆';
 const fi=r=>acos((d*d+a*a-r*r)/(2*d*a));
 const lo=fi(abs(b-c)),hi=fi(b+c);
 const full=lo<1e-7&&hi>PI-1e-7;
 return {a,b,c,d,order,type,margin,sorted,lo,hi,full}
});
const geom=p=>linkMemo(p.a,p.b,p.c,p.d,p.base??3,p.drive||0);
function closure(q,t,sign=1,w=0,alpha=0){
 const {a,b,c,d}=q,origin=[0,0],end=[d,0],b1=polar(a,t),axis=S(end,b1),r=len(axis);
 if(r<1e-7||r>b+c+1e-7||r<abs(b-c)-1e-7)return null;
 const z=(b*b-c*c+r*r)/(2*r),h=sqrt(max(0,b*b-z*z));
 const c1=A(b1,rot([z,sign*h],ang(axis))),v=S(c1,b1),x=S(c1,end);
 const den=cross(x,v),sing=abs(den)<1e-6*b*c;
 let wb=K(normal(b1),w),ab=A(K(b1,-w*w),K(normal(b1),alpha));
 const out={t,origin,end,b1,c1,v,x,wb,ab,phi:ang(x)/D,gamma:acos(abs(dot(v,x)/(b*c)))/D,sing,err:max(abs(len(v)-b),abs(len(x)-c))};
 if(sing)return out;
 const wd=dot(wb,v)/den,wc=dot(wb,x)/den;
 const vc=K(normal(x),wd),rel=S(vc,wb),force=A(S(ab,K(v,wc*wc)),K(x,wd*wd));
 const ad=dot(force,v)/den,ac=dot(force,x)/den,acc=S(K(normal(x),ad),K(x,wd*wd));
 return {...out,wd,wc,vc,rel,ad,ac,acc}
}
function linkAngle(q,p,u){
 const v=phase(p,u)+(p.start||0)*D;
 if(q.full)return v;
 const range=q.lo<1e-7?[-q.hi,q.hi]:q.hi>=PI-1e-7?[q.lo,TAU-q.lo]:[q.lo,q.hi];
 return range[0]+(range[1]-range[0])*(p.rpm<0?1-u:u)
}
function invertPhase(q,p,t){
 const z=q.full?mod(t)/TAU:q.lo<1e-7?(degrees(t)*D+q.hi)/(2*q.hi):q.hi>=PI-1e-7?(mod(t)-q.lo)/(TAU-2*q.lo):(mod(t)-q.lo)/(q.hi-q.lo);
 return {u:q.full?mod((z-(p.start||0)/360)*(p.rpm<0?-1:1),1):clamp(p.rpm<0?1-z:z,0,1)}
}
const scanLink=memo((q,sign,trace,offset)=>{
 let samples=[],angles=[],minG=91,minT=0,ext=[null,null],path=[];
 for(let i=0;i<=360;i++){
  const t=linkAngle(q,{},i/360),s=closure(q,t,sign);
  if(!s)continue;
  const ph=s.phi+(angles.length?360*round((angles.at(-1)-s.phi)/360):0);
  angles.push(ph);samples.push(s);
  if(s.gamma<minG){minG=s.gamma;minT=t/D}
  if(!ext[0]||ph<ext[0].ph)ext[0]={ph,t,C:s.c1};
  if(!ext[1]||ph>ext[1].ph)ext[1]={ph,t,C:s.c1};
  path.push(A(mix(s.b1,s.c1,trace),K(unit(normal(s.v)),offset)))
 }
 guard(samples.length>1,'无可连续回放的装配区间');
 let swing=max(...angles)-min(...angles);
 if(q.full&&q.a<min(q.b,q.c,q.d)&&q.margin>0){
  const {a,b,c,d}=q;
  ext=[a+b,b-a].map((r,i)=>{
    const ph=sign*acos((r*r-c*c-d*d)/(2*c*d)),C=ray([d,0],c,ph);
    return {ph:ph/D,t:mod(ang(C)+i*PI),C}
  });swing=abs(ext[1].ph-ext[0].ph);
 }
 return {swing,minG,minT,ext,path,points:samples.flatMap(s=>[s.b1,s.c1])}
});
function fourState(p,u){
 const q=geom(p),sign=p.branch?-1:1,t=linkAngle(q,p,u),w=(p.rpm??12)*RPM;
 const s=closure(q,t,sign,w,p.alpha||0);
 guard(s,'奇异位置 · 两铰点重合，无法唯一确定装配分支');
 const scan=scanLink(q,sign,(p.trace??50)/100,p.offset||0);
 return {s,q,scan,w,p}
}
function drawLink(bundle,center=mid,width=530,height=256,drawAux=null,draggable=true){
 const {s,q,scan,p}=bundle;
 const map=fit([[0,0],s.end,...scan.points,...(p.trace!=null?scan.path:[])],center,width,height);
 const [a,b,c,d]=[s.origin,s.b1,s.c1,s.end].map(map),r=clamp(min(q.a,q.b,q.c,q.d)*map.k*.28,5,width>390?16.3:10);
 let out=vis.path?arc(a,q.a*map.k,q.lo,q.hi,B,1.6,'5 6')+arc(a,q.a*map.k,-q.hi,-q.lo,B,1.6,'5 6'):'';
 if(vis.path&&p.trace!=null)out+=poly(scan.path.map(map),G,2,'none','4 5');
 if(vis.limits&&scan.swing<350)out+=scan.ext.map(e=>line(d,map(e.C),O,1.7,'6 6')+C(map(e.C),4,W,O)).join('');
 if(vis.path&&q.full&&q.a*map.k>36&&p.rpm!==0)out+=turn(a,q.a*map.k,2.55+(p.rpm<0?1.22:0),p.rpm<0?-1:1,B);
 if(vis.limits&&scan.swing<172&&q.full)out+=shape([d,...seq(50,(_,i)=>ray(d,q.c*map.k,(scan.ext[0].ph+(scan.ext[1].ph-scan.ext[0].ph)*i)*D))],'none','#ffb1401c',0);
 out+=base(a,r/12)+base(d,r/12)+bar(a,d,F,r*1.1)+bar(a,b,B,r*2)+bar(d,c,O,r*2)+bar(b,c,G,r*1.85);
 [a,b,c,d].forEach((o,i)=>{out+=pin(o,r)+tag(o,'ABCD'[i],[i===0?-32:i===3?32:i===1?-19:19,i===0||i===3?1:24])});
 if(p.trace!=null){let z=map(A(mix(s.b1,s.c1,p.trace/100),K(unit(normal(s.v)),p.offset)));
 out+=line(mix(b,c,p.trace/100),z,G,2)+C(z,5,W,G)+tag(z,'P',[12,18],G);
 if('start' in p)out+=hit(z,pt=>({trace:dot(S(pt,b),S(c,b))/dot(S(c,b),S(c,b))*100,offset:dot(S(pt,b),normal(unit(S(c,b))))/map.k}),17,'拖动 P 点改变轨迹')
 }
 if(drawAux)out+=drawAux({map,a,b,c,d});
 if(draggable&&'d' in p)out+=hit(d,pt=>({d:(pt[0]-a[0])/map.k}),19,'横向拖动 D 调整固定支点');
 if(draggable)out+=hit(b,x=>invertPhase(q,p,ang(S(x,a))),28);
 return out
}
function fourLab(id,p,u){
 const f=fourState(p,u),{s,q,scan,w}=f,{a,b,c,d}=q,angOut=s.phi;
 const range=q.full?'0° – 360°':q.lo<1e-7?'±'+fmt(q.hi/D)+'°':fmt(q.lo/D)+'° – '+fmt((q.hi>=PI-1e-7?TAU-q.lo:q.hi)/D)+'°';
 let data={'输出角 °':angOut,'输入角 °':mod(s.t)/D,'摆角 °':scan.swing>350?'不适用':scan.swing,'传动角 °':s.gamma,'输出 ω rad/s':s.wd,'最小 γ °':scan.minG,'对应输入 °':scan.minT,'闭环误差 mm':s.err};
 let info=q.type+' · 输入杆 '+(q.order[0]+1)+' → 输出杆 '+(q.order[2]+1)+' · 可达 '+range+(q.full?'':'，仅扫描连通区间');
 let extra,draw=()=>drawLink(f,mid,538,[33,34].includes(id)?208:260,extra);
 if(id===28){
  data['摇杆角速度 °/s']=s.sing?null:s.wd/D;
  data['摇杆角加速度 °/s²']=s.sing?null:s.ad/D;
  info+=' · 拖动 B、D 或 P';data['固定点 Dₓ mm']=d;data['Pᵧ mm']=s.b1[1]+s.v[1]*p.trace/100+s.v[0]*p.offset/b;data['Pₓ mm']=s.b1[0]+s.v[0]*p.trace/100-s.v[1]*p.offset/b;
 }
 if(id===30){
  const original=fourState({...p,base:3},u);
  draw=()=>drawLink(original,[177,196],272,206,null,false)+drawLink(f,[540,196],272,206)+T([178,36],'原机构 · '+original.q.type)+T([540,36],'倒置 · '+q.type,G);
  if(p.evolve)draw=()=>drawLink(f,[177,196],265,212)+guideDemo([510,178],s.t)+T([510,38],'转动副改为移动副 · 导杆');
 }
 if(id===31){
  const [i,j,k,l]=q.sorted;data={'构型角 °':angOut,'s + l mm':i+l,'p + q mm':j+k,'余量 mm':q.margin,'类型':q.type,'整转输入':q.full?'可整转':'受限'};
  info='从短到长 '+q.sorted.join(' / ')+' mm · '+info
 }
 if(id===32){
  guard(q.full&&q.margin>0&&q.a<min(q.b,q.c,q.d),'需选用曲柄作输入的严格曲柄摇杆机构');
  const [j,k]=scan.ext,h=mod(k.t-j.t)/D,z=p.work===2?p.spec:p.work===1?min(h,360-h):max(h,360-h);
  data={'输出角 °':angOut,'工作角 °':z,'回程角 °':360-z,'极位夹角 °':abs(z-180),'工作 s':w?z*D/abs(w):null,'回程 s':w?(360-z)*D/abs(w):null,'时间比 K':z/(360-z)};
  info=p.work===2?'给定工作角的独立算例，不改变上方实体杆长':'两极位对应曲柄角 '+[j,k].map(x=>fmt(x.t/D)+'°').join('、');
  extra=({a,map})=>[j,k].map(e=>line(a,map(e.C),V,1.8,'7 5')).join('')
 }
 if(id===33||id===34){
  const reverse=p.reverse===1,axis=reverse?s.b1:s.x,dir=rot(unit(s.v),(p.delta||0)*D);
  const ga=acos(abs(dot(unit(axis),dir)))/D,arm=cross(axis,dir);
  const angles=reverse?scanLink({...q},p.branch?-1:1,.5,0):scan;
  data=id===33?{'传动角 °':ga,'压力角 °':90-ga,'互余和 °':90,'输出速度 mm/s':reverse?abs(w*q.a):s.vc?len(s.vc):null}:
  {'输出力矩 N·m':abs(arm)<1e-8?0:arm*p.load*mm,'力臂 mm':abs(arm),'传力角 °':ga,'共线死点':abs(arm)<.001?'是':'否'};
  if(id===33){
   const z=reverse?minReverse(q,p.branch):[angles.minG,angles.minT];
   data['最小 γ °']=z[0];data['对应输入 °']=z[1];info='扫描基准为杆 1 位置角。零速时采用几何极限。'
  }else info='构型按杆 1 定位 · '+(reverse?'由摇杆传力至曲柄':'由曲柄传力至摇杆')+' · 拖动红色箭头改变外力偏角';
  extra=({a,b,c,d})=>{
   const x=reverse?b:c,o=reverse?a:d,y=A(x,K(dir,60)),pt=A(x,K(dir,dot(S(o,x),dir)));
   return (vis.force?arrow(x,y,E,3,'F')+guide(S(x,K(dir,78)),A(x,K(dir,78)),E)+line(pt,o,V,2,'4 3'):'')+(vis.vel?arrow(x,A(x,K(unit(normal(axis)),60)),B,3,'v'):'')+(id===34?hit(y,Q=>({delta:round(degrees(ang(S(Q,x))-ang(s.v)))})):'')
  }
 }
 if(s.sing)info='奇异位置 · 速度和加速度不唯一，已暂停输出导数';
 return R(data,draw,info,{bundle:f,angle:s.t/D,stop:s.sing,limited:!q.full})
}
const minReverse=memo((q,branch)=>{
 let r=[100,0];for(let i=0;i<721;i++){let t=linkAngle(q,{},i/720),s=closure(q,t,branch?-1:1);if(!s)continue;
 const g=acos(abs(dot(unit(s.b1),unit(s.v))))/D;if(g<r[0])r=[g,t/D]}return r
});
const Four=(i,q,f,h,fields,opts)=>M(i,q,f,h,fields,(p,u)=>fourLab(i,p,u),opts);
Four(28,'改变连杆上 P 点的位置，轨迹会穿过机架吗？','B = A + a e(θ)，|C−B| = b，|C−D| = c','铰点 A 为原点，杆 4 的长度确定 D。不能整转时仅浏览一个连续分支。',[...commonLink(),Q('drive','输入杆','杆 1|杆 3'),deg('start','初始角',0),N('trace','描点位置',48,0,100,1,'%'),L('offset','描点偏距',12,-90,90)]);
Four(30,'保持各杆连接，固定最短杆会得到什么机构？','机架相邻两杆为连架杆，固定杆改变相对运动','左右按各自可达区间的相同比例对照。导杆是运动副替换示例。',[...linkFields([20,40,60,50]),frameChoice(),branch(),toggle('evolve','导杆演化'),speed()]);
Four(31,'先检查能否闭合，再比较最短杆与最长杆之和。','l < s+p+q，s+l ≤ p+q','等号存在共线临界位置，整转需在共线处选择延续分支。',[...linkFields([20,40,50,70]),frameChoice(),branch()]);
Four(32,'工作角增至 210° 时，往返时间比是多少？','K = θ工 / (360°−θ工)','恒速曲柄驱动。给定角算例独立于杆长，须另行设计对应尺寸。',[...commonLink(),Q('work','定义工作段','较长段|较短段|给定角算例'),deg('spec','算例工作角',210,10,350)]);
Four(33,'传动角最小时，压力角有多大？','γ = acos |êBC · ê输出|，α = 90° − γ','理想二力杆，速度箭头表示正切方向。最小值为离散扫描近似。',[...commonLink(),Q('reverse','输出构件','摇杆 CD|曲柄 AB')]);
Four(34,'同一位置交换驱动方向，还会处于死点吗？','M = r × F，h = |r × êF|','力方向以 B 至 C 为零偏角。死点按所选输出轴和传力方向判断。',[...commonLink(),Q('reverse','主动构件','曲柄 AB|摇杆 CD',1),N('load','传力',100,0,500,5,'N'),deg('delta','力偏角',0,-180,180)]);
function guideDemo(o,t){
 const b=ray(o,60,t),d=A(o,[118,0]),e=ang(S(b,d));
 return base(o)+base(d)+bar(o,b,B)+bar(d,ray(d,207,e),G,15)+group(rect([0,0],40,31,'#fece83',O),b,e)+pin(b)+pin(o)+pin(d)
}
function slider(p,u){
 const t=phase(p,u),a=p.a,b=p.b,e=p.offset||0,w=p.rpm*RPM,y=e-a*sin(t);
 guard(abs(y)<=b,'不可达 · 偏距与曲柄高度之差超过连杆长度');
 const z=sqrt(max(0,b*b-y*y)),x=a*cos(t)+z;
 const v=z>1e-6?-a*sin(t)+y*a*cos(t)/z:null;
 const acc=z>1e-6?-a*cos(t)-(a*a*cos(t)**2+y*a*sin(t))/z-(y*a*cos(t))**2/z**3:null;
 const full=b>a+abs(e),lo=full?sqrt((b-a)**2-e*e):null,hi=full?sqrt((b+a)**2-e*e):null;
 const o=[166,185],k=min(390/(a+b),126/max(a,abs(e))),B1=ray(o,a*k,t),C1=A(o,[x*k,e*k]);
 const data={'位置 mm':x,'速度 mm/s':v==null?null:v*w,'加速度 mm/s²':acc==null?null:acc*w*w,'行程 mm':full?hi-lo:null,'内极位 mm':lo,'外极位 mm':hi};
 const draw=()=>base(o)+arc(o,a*k,0,TAU,B,1.5,'5 5')+[-23,23].map(h=>line([90,C1[1]+h],[648,C1[1]+h],F,4)).join('')+rect(C1,68,40,'#ffe2be',O)+bar(o,B1,B)+bar(B1,C1,G)+pin(o)+pin(B1)+pin(C1)+tag(B1,'B')+tag(o,'A',[-25,0])+tag(C1,'C',[0,43])+turnHit(o,B1,0,Math.sign(p.rpm)||1)+(vis.limits&&full?dimension([o[0]+lo*k,34],[o[0]+hi*k,34],fmt(hi-lo)+' mm'):'');
 return R(data,draw,full?'沿导轨向右为正 · 拖动 B 点改变构型':'存在不可达角段，整周行程不定义',{stop:z<1e-6,point:[x,e]})
}
M(29,'把偏距设为 0，行程与曲柄长度有什么关系？','x = a cos θ + √(b² − (e−a sin θ)²)','采用右侧装配分支，导轨水平，不计间隙。',[L('a','曲柄',45,5,105),L('b','连杆',140,10,250),L('offset','导轨偏距',0,-100,100),speed()],slider);
// Inverse design: deterministic multistart search over a,b,c, with d as the fixed scale.
const inverse=memo((mode,points,goal,d)=>{
 const rows=mode===3?[]:numericList(points,mode===1?2:mode===2?3:4);
 guard(mode===3||rows.length>=3,'至少给出三个目标位置');
 guard(rows.length<=120&&rows.every(([t],i)=>t>=0&&t<=360&&(!i||t>rows[i-1][0])),'输入角应按 0 到 360° 递增，最多 120 组');
 const score=(arr,br)=>{
  const [a,b,c]=arr,q={a,b,c,d};if(min(...arr)<5||max(...arr)>350||a+abs(b-c)>=d||a+d>=b+c)return Infinity;
  if(mode===3){
   const t=[a+b,b-a].map((r,i)=>{const z=ray([d,0],c,br*acos((r*r-d*d-c*c)/(2*c*d)));return mod(ang(z)+i*PI)});
   const diff=abs(t[0]-t[1]);return abs(max(diff,TAU-diff)/min(diff,TAU-diff)-goal)
  }
  return sqrt(rows.reduce((sum,[t,x,y,z])=>{
   const s=closure(q,t*D,br);if(!s)return Infinity;
   if(mode===1)return sum+degrees((s.phi-x)*D)**2;
   const a=S(mix(s.b1,s.c1),[x,y]);return sum+dot(a,a)+(mode===0?degrees(ang(s.v)-z*D)**2:0)
  },0)/rows.length)
 };
 const list=[];
 for(const br of [1,-1])for(const seed of [[.24,.82,.52],[.32,.95,.63],[.14,.61,.65],[.18,1.2,.64],[.35,.85,.8]]){
  let dims=seed.map(v=>v*d),err=score(dims,br);
  for(let step=d/8;step>.002;step*=.56)for(let rep=0;rep<12;rep++){
   let prev=err;
   for(let j=0;j<3;j++)for(const sign of [1,-1]){let v=[...dims];v[j]+=step*sign;const e=score(v,br);if(e<err){err=e;dims=v}}
   if(err===prev)break
  }
  if(num(err))list.push({dims,br,err})
 }
 guard(list.length,'未找到整周可装配解，尝试调整机架或目标');return {rows,list:list.sort((x,y)=>x.err-y.err)}
});
M(35,'在机架长度不变时，哪组杆长最接近目标？','最小化目标残差的均方根，约束 |b−c| < d−a 且 d+a < b+c','多起点坐标搜索，只搜整周输入。三位置采用连杆中点和姿态，每度按 1 mm 加权，角度均用 °。未找到解不代表无解。',[
 Q('task','设计条件','连杆三位置|两杆对应角|描点轨迹|急回比',3),L('d','固定机架',170,60,240),
 textField('poses','三位置 θ,x,y,连杆角','30,98,55,30;90,68,61,18;180,26,22,20'),textField('angles','对应角 θ,φ','30,99;90,114;180,150'),textField('track','轨迹 θ,x,y','30,98,55;90,68,61;180,26,22'),N('goal','目标 K',1.25,1,2.5,.01),N('tol','允许残差',.1,.001,50,.001),Q('pick','候选','方案 1|方案 2|方案 3')],(p,u)=>{
 const {list,rows}=inverse(p.task,[p.poses,p.angles,p.track,''][p.task],p.goal,p.d);
 const {dims:[a,b,c],br,err}=list[min(p.pick,list.length-1)],f=fourState({a,b,c,d:p.d,branch:br<0,trace:50,offset:0},u);
 return R({'输出角 °':f.s.phi,'拟合误差':err,'杆 1 mm':a,'杆 2 mm':b,'杆 3 mm':c,'最小 γ °':f.scan.minG,'分支':br>0?'开式':'交叉'},()=>drawLink(f,mid,510,248,({map})=>p.task===1?'':rows.map(([,x,y])=>C(map([x,y]),5,W,E)).join('')),(err<=p.tol?'满足当前误差限':'目标超差，以下为近似解')+' · 前三组残差 '+list.slice(0,3).map(v=>fmt(v.err,4)).join(' / '),{bundle:f})
});
function kinematic(id,p,u){
 if(id===8&&p.test===1){
  let r=slider({...p,offset:0},u);
  return R(r.data,r.draw,'滑块作纯平移 · 相对机架的瞬心位于垂直导轨方向的无穷远处')
 }
 if(id===14&&p.test===1){
  let t=phase(p,u),b=polar(60,t),r=S(b,[118,0]),w=p.rpm*RPM,Vb=K(normal(b),w),ab=K(b,-w*w);
  let rate=cross(r,Vb)/dot(r,r),vel=dot(unit(r),Vb),alpha=(cross(r,ab)-2*len(r)*vel*rate)/dot(r,r);
  return R({'导杆角 °':ang(r)/D,'绝对速度 mm/s':len(Vb),'相对速度 mm/s':vel,'导杆 ω rad/s':rate,'导杆 α rad/s²':alpha,'科氏项 mm/s²':2*vel*rate},()=>guideDemo([295,174],t)+T([360,52],'销与槽的重合点 · 绝对速度 = 牵连速度 + 相对速度'),'水平固定铰距 118 mm，输入曲柄 60 mm')
 }
 const f=fourState(p,u),{s,q,w}=f;
 guard(!s.sing,'奇异位置 · 方向线平行，无法唯一解出速度');
 const {ab,acc,vc,wb,v,x,wc,wd,ac,ad}=s,n=K(v,-wc*wc),nd=K(x,-wd*wd),j=K(normal(v),ac);
 const data={'C 速度 mm/s':len(vc),'C 加速度 mm/s²':len(acc),'连杆 ω rad/s':wc,'摇杆 ω rad/s':wd,'摇杆 α rad/s²':ad};
 let info='输入杆 1 · 绝对量相对于机架',draw=()=>drawLink(f);
 if(id===8){
  const pi=intersect([0,0],s.b1,s.end,s.x),pj=intersect(s.b1,s.v,[0,0],[1,0]);
  const ratio=pi&&len(S(pi,s.b1))>1e-7?len(S(pi,s.c1))/len(S(pi,s.b1)):null;
  data['IC / IB']=ratio;data['图解误差 mm/s']=ratio==null?null:abs(len(vc)-len(wb)*ratio);
  info=pi?'I₂₄ 为连杆对机架瞬心，I₁₃ 为两连架杆相对瞬心。':'纯平移 · 连杆瞬心在无穷远处';
  draw=()=>{
   const pts=[[0,0],s.b1,s.c1,s.end,...[pi,pj].filter(z=>z&&len(z)<5*q.d)];
   const m=fit(pts),[a,b,c,d]=pts.map(m);let z=base(a)+base(d)+bar(a,b,B,15)+bar(b,c,G,15)+bar(d,c,O,15)+[a,b,c,d].map(v=>pin(v,8)).join('');
   for(const [k,pt] of [pi,pj].entries()){
    if(min(p.step,vis.detail)<=k)continue;
    if(!pt||len(pt)>=q.d*5){z+=T([360,40+25*k],(k?'I₁₃':'I₂₄')+(pt?' · 交点在图外':' · ∞'),V);continue}
    let q1=m(pt);z+=(k?guide(a,q1)+guide(b,q1):guide(a,q1)+guide(d,q1))+C(q1,6,W,V)+tag(q1,k?'I₁₃':'I₂₄',[0,18],V)
   }
   return z+hit(b,pt=>invertPhase(q,p,ang(S(pt,a))))
  }
 }
 if(id===9||id===10){
  let rev=p.basePoint,from=rev?vc:wb,to=rev?wb:vc,r=S(to,from);
  let vecs=id===9?[from,r,to]:p.fixed?[K(s.b1,-w*w),K(normal(s.b1),p.alpha),ab]:[rev?acc:ab,K(n,rev?-1:1),K(j,rev?-1:1),rev?ab:acc];
  let k=97/max(1,...vecs.map(len));data[id===9?'相对速度 mm/s':'法向 mm/s²']=len(vecs[id===9?1:p.fixed?0:1]);
  if(id===10)data['切向 mm/s²']=len(vecs[p.fixed?1:2]);
  else data['正交残差']=dot(r,v);
  info=(id===9?'蓝为基点，绿为相对，红为目标':'蓝为已知或法向，绿为分量，红为合量')+' · 1 图元 = '+fmt(1/k)+(id===9?' mm/s':' mm/s²');
  draw=()=>drawLink(f,mid,390,170,({b,c})=>{
   let o=rev?b:c;if(id===10&&p.fixed)o=b;
   if(!(id===9?vis.vel:vis.acc))return '';
   let a=o;return vecs.map((v,i)=>{const start=i===vecs.length-1?o:a;a=A(start,K(v,k));return arrow(start,a,i===vecs.length-1?E:palette[i],3)}).join('')
  })
 }
 if(id===11||id===12){
  let isAcc=id===12,h=isAcc?ab:wb,dest=isAcc?acc:vc;
  let j1=isAcc&&!p.omit?A(h,n):h,j2=isAcc?nd:[0,0],goal=intersect(j1,normal(v),j2,normal(x));
  guard(goal,'方向线平行，无法用交点求解');
  const a=p.scale*100/max(1,...[goal,h,j1,j2,dest].map(len)),o=[494+p.pole,182],pt=x=>A(o,K(x,a)),count=min(vis.detail,p.step);
  const real=S(goal,dest),meas=([p.px,p.py]);
  data['闭合误差']=len(real);data['作图误差']=len(S(meas,dest));data['解 x']=dest[0];data['解 y']=dest[1];
  info=(isAcc&&p.omit?'漏掉了 BC 的法向加速度。':s.gamma<10?'方向线接近平行，误差会放大。':'拖动紫色点作图，比较红色解析点。')+'1 图元 = '+fmt(1/a)+(isAcc?' mm/s²':' mm/s');
  draw=()=>{
   let z=drawLink(f,[169,199],240,178)+pin(o,5)+T(A(o,[-10,-22]),'O');
   if(count>=1)z+=arrow(o,pt(h),B)+arrow(pt(h),pt(j1),O)+arrow(o,pt(j2),O);
   if(count>=2)for(const [j,r] of [[j1,v],[j2,x]]){let t=K(unit(normal(r)),116);z+=guide(S(pt(j),t),A(pt(j),t),G)}
   if(count>=3)z+=arrow(o,pt(dest),E)+arrow(pt(j1),pt(goal),G)+C(pt(goal),5,W,G);
   return z+C(pt(meas),7,V,W)+hit(pt(meas),a1=>{let [x,y]=K(S(a1,o),1/a);return {px:x,py:y}})+T([496,33],'矢量多边形 · '+(isAcc?'mm/s²':'mm/s'))
  }
 }
 if(id===14){
  const err=[.13,.39,.73].map(z=>{
   let v=fourState(p,z).s;let alt=intersect(v.wb,normal(v.v),[0,0],normal(v.x));
   return alt&&v.vc?len(S(alt,v.vc)):null
  });
  err.forEach((e,i)=>data['位置 '+(i+1)+' 误差']=e);
  info='三处比对以可达区间 13%、39%、73% 为准，误差单位 mm/s。'
 }
 return R(data,draw,info,{bundle:f,angle:s.t/D})
}
const step3=()=>N('step','构造步骤',3,0,3),accField=()=>N('alpha','瞬时角加速度',0,-20,20,.5,'rad/s²');
for(const [i,q,f,flds] of [
 [8,'怎样用两条直线找到连杆瞬心？','vC / vB = IC / IB',[Q('test','机构','四杆|滑块'),step3()]],
 [9,'改变转向后，BC 两端相对速度是否仍垂直于 BC？','vC = vB + ωBC × rCB',[Q('basePoint','基点 → 目标','B → C|C → B')]],
 [10,'令角加速度为零，还剩哪一项？','a = a₀ − ω²r + α × r',[accField(),Q('fixed','观察对象','连杆 BC|定轴曲柄 AB',1),Q('basePoint','连杆基点','B|C')]],
 [11,'从两个方向约束能否求出 C 点速度？','vC ⟂ CD，vC − vB ⟂ BC',[]],
 [12,'去掉 BC 的法向项，闭合误差会怎样？','aC − aB = −ω²BC rCB + αBC × rCB',[toggle('omit','省略 BC 法向项'),accField()]],
 [14,'解析法与三处独立图解交点是否一致？','rAB + rBC = rAD + rDC；对时间求一、二阶导数',[Q('test','问题类型','四杆 · 同体两点|导杆 · 重合点')]]
])M(i,q,f,'刚体瞬时分析，角加速度为给定构型的局部条件，回放按设定转速扫描。',[...flds,...([11,12].includes(i)?[step3(),N('scale','绘图倍率',1,.4,1.35,.05),N('pole','极点平移',0,-45,45),N('px','作图横量',10,-20000,20000,.01),N('py','作图纵量',10,-20000,20000,.01)]:[]),...commonLink()],(p,u)=>kinematic(i,p,u));
M(13,'只反转一个输入，科氏加速度方向怎样变化？','aK = 2 ω × vᵣ，a = −ω²r + aK','沿旋转导杆匀速滑动，位置扫描每轮从给定半径重新出发。',[speed(18),N('v','相对速度',25,-60,60,1,'mm/s'),L('r','初始半径',100,20,160)],(p,u)=>{
 let t=phase(p,u),w=p.rpm*RPM,time=u*(w?TAU/abs(w):6),r=p.r+p.v*time,k=2*w*p.v,n=-w*w*r,o=mid,b=ray(o,116*r/(p.r+abs(p.v)*(w?TAU/abs(w):6)),t),sc=90/max(1,abs(k),abs(n));
 return R({'科氏项 mm/s²':k,'法向项 mm/s²':n,'合量 mm/s²':hypot(k,n),'位置 mm':r},()=>bar(ray(o,-155,t),ray(o,155,t),B,16)+pin(o)+group(rect([0,0],46,41,'#ffe4bb',O),b,t)+(vis.acc?arrow(b,ray(b,sc*k,t+PI/2),E,3,'K')+arrow(b,ray(b,sc*n,t),G)+arrow(b,A(b,rot([n*sc,k*sc],t)),V):''),'红色为科氏项 · 紫色为合量 · 1 图元 = '+fmt(1/sc)+' mm/s²')
});

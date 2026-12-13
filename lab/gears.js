'use strict';
const teeth=(k='z',label='齿数',v=20,max=80)=>N(k,label,v,6,max);
const gearFields=()=>[L('m','模数 m',2,.5,6,.1),teeth(),deg('pa','压力角',20,14,30,.5)];
const inv=a=>tan(a)-a;
function gearDims(z,m=2,a=20*D,x=0){
 const r=m*z/2,b=r*cos(a),ra=r+m*(1+x),root=r-m*(1.25-x),psi=PI/(2*z)+2*x*tan(a)/z;
 const half=R=>psi+inv(a)-inv(acos(b/max(R,b)));
 return {r,b,ra,root,half,top:2*ra*half(ra),thick:r*psi*2,zMin:2*(1-x)/sin(a)**2}
}
const rim=memo((z,a,x)=>{
 const {r,b,ra,root,half}=gearDims(z,2,a,x),path=[];
 for(let i=0;i<z;i++){
  let start=i*TAU/z;
  const flank=seq(6,(_,u)=>max(root,b)+(ra-max(root,b))*u);
  path.push(polar(root/r,start-PI/z),polar(root/r,start-half(max(root,b))));
  flank.forEach(R=>path.push(polar(R/r,start-half(R))));
  path.push(polar(ra/r,start));
  flank.slice().reverse().forEach(R=>path.push(polar(R/r,start+half(R))));
  path.push(polar(root/r,start+half(max(root,b))))
 }
 return path.map(x=>x.map(n=>n.toFixed(5)).join(',')).join(' ')
},30);
function gear(o,r,z,t,col=B,pa=20*D,x=0,mark=true){
 const edge=r/max(z,5),hub=min(r*.35,22);
 let out=`<g transform="translate(${xy(o)}) rotate(${t/D})"><polygon transform="scale(${r})" points="${rim(z,pa,x)}" fill="url(#wheel${col.slice(1)})" stroke="${col}" stroke-width="${1.7/r}" stroke-linejoin="round"/>`;
 out+=C([0,0],r*.62,'#ffffffae',col,1.2)+seq(5,i=>line([0,0],polar(.6*r,i*TAU/5),col,max(3,.13*r))).join('')+C([0,0],hub,col,col)+pin([0,0],min(hub*.7,12));
 if(mark)out+=C([r*.77,0],clamp(edge*.85,3,6),W,col,1.8);
 return out+'</g>'
}
function ring(o,r,z,t,col=I){
 const pts=[];for(let i=0;i<z;i++)for(let [d,k] of [[-.5,1.025],[-.25,1.025],[-.14,1-1.7/z],[.14,1-1.7/z],[.25,1.025]])pts.push(ray(o,r*k,t+(i+d)*TAU/z));
 return C(o,r*1.06,col+'27',col,2)+shape(pts,col,'#fafcff',1.7)
}
M(40,'绷紧线段和展开的基圆弧长是否始终相等？','P = rb (cos t + t sin t, sin t − t cos t)','无滑动展成，t 用弧度。拖动端点时以离散最近点定位。',[L('rb','基圆半径',45,10,125),deg('end','最大展角',150,30,250)],(p,u)=>{
 const a=p.end*D,t=u*a,r=p.rb,curve=x=>rot([r,-r*x],x),pts=seq(241,(_,v)=>curve(v*a)),map=fit([...pts,[r,r],[-r,-r]],[340,193],510,280),o=map([0,0]),tip=map(curve(t)),tanPt=map(polar(r,t));
 return R({'展长 mm':r*t,'绳长 mm':len(S(curve(t),polar(r,t))),'展角 °':u*p.end,'点 x mm':curve(t)[0],'点 y mm':curve(t)[1],'正交残差':dot(polar(r,t),S(curve(t),polar(r,t)))},()=>C(o,r*map.k,'#dfeaff',B)+arc(o,r*map.k,0,t,O,5)+line(o,tanPt,I)+poly(pts.slice(0,1+round(u*240)).map(map),G,4)+line(tanPt,tip,O,4)+C(tanPt,6,W,O)+pin(o,8)+C(tip,9,B,W,2)+tag(tip,'P')+tag(tanPt,'T',[-12,-22])+hit(tip,a=>{let vs=pts.map(p=>len(S(a,map(p))));return {u:vs.indexOf(min(...vs))/240}}),'橙色弧与绷紧线等长 · 绿色为渐开线',{angle:u*p.end})
},{sweep:true});
M(41,'模数与压力角一致时，齿数怎样决定转速？','i₁₂ = −z₂/z₁，cos α′ = (rb₁+rb₂)/a，ε = 实际啮合线长 / 基节','标准直齿外啮合，忽略弹性和侧隙。基圆以下齿根用径向线近似。',[...gearFields(),L('m2','轮 2 模数',2,.5,6,.1),teeth('z2','轮 2 齿数',40),deg('pa2','轮 2 压力角',20,14,30,.5),Q('custom','中心距','标准|自定义'),L('dist','安装中心距',60,5,380,.1),speed(100)],(p,u)=>{
 guard(p.m===p.m2&&p.pa===p.pa2,'参数不匹配 · 标准齿轮需模数、压力角分别相等');
 const a=p.pa*D,t=phase(p,u),d=gearDims(p.z,p.m,a),e=gearDims(p.z2,p.m,a),base=d.r+e.r,dist=p.custom?p.dist:base;
 guard(dist>d.b+e.b&&dist<d.ra+e.ra,'中心距超出啮合范围，基圆相交或齿顶分离');
 const w=acos((d.b+e.b)/dist),k=min(532/(dist+d.ra+e.ra),146/max(d.ra,e.ra)),o=[360-(dist+e.ra-d.ra)*k/2,192],q=A(o,[dist*k,0]);
 const r=d.b/cos(w),r2=e.b/cos(w),pt=A(o,[r*k,0]),alpha=PI/2-w,pitch=PI*p.m*cos(a),low=r2*sin(w)-sqrt(e.ra**2-e.b**2),hi=sqrt(d.ra**2-d.b**2)-r*sin(w);
 const x0=mod(d.b*(t+PI/(2*p.z)+inv(a)-inv(w))-low,pitch)+low,contacts=[];
 for(let x=x0;x<=hi;x+=pitch)contacts.push(x);
 const eps=(hi-low)/pitch,rot2=PI+PI/p.z2-t*p.z/p.z2;
 const warn=dist<base?'中心距较小，可能出现干涉':eps<1?'重合度小于 1，不能保证连续传动':'外啮合 · 逆时针为正，红色标示实际接触';
 return R({'从动转速 rpm':-p.rpm*p.z/p.z2,'标准中心距 mm':base,'安装中心距 mm':dist,'工作压力角 °':w/D,'重合度':eps,'接触齿对':contacts.length,'啮合线长 mm':hi-low,'轮 1 转角 °':t/D,'基节 mm':pitch},()=>{
 let z=gear(o,d.r*k,p.z,t,B,a)+gear(q,e.r*k,p.z2,rot2,G,a);
 if(vis.guide)for(let [x,f] of [[o,d],[q,e]])z+=C(x,f.b*k,'none',V,1.5,'6 5')+C(x,f.r*k,'none',I,1,'4 5')+C(x,f.ra*k,'none',F,1);
 if(vis.contact)z+=line(ray(pt,-r*k*sin(w),alpha),ray(pt,r2*k*sin(w),alpha),I,2,'4 5')+line(ray(pt,low*k,alpha),ray(pt,hi*k,alpha),E,3)+C(pt,4,W,I)+tag(pt,'P')+contacts.map(x=>C(ray(pt,x*k,alpha),5,E,W)).join('');
 return z+dimension([o[0],31],[q[0],31],fmt(dist)+' mm')+hit(o,y=>({u:mod(ang(S(y,o))*(Math.sign(p.rpm)||1))/TAU}),d.r*k,'拖动主动轮')
 },warn)
});
M(42,'相同齿条刀具加工 12 齿和 24 齿，哪一种易根切？','s = rθ，zmin = 2(hₐ*−x)/sin² α','直线刃齿条、标准径向进给。切除为离散扫掠示意，未计刀尖圆角；最少齿数按理论值比较。',[Q('mode','演示方式','范成扫掠|成形原理'),...gearFields(),N('h','齿顶高系数',1,.7,1.3,.05),N('shift','变位系数',0,-.5,.8,.05)],(p,u)=>{
 const t=TAU*u,r=p.z*p.m/2,zMin=2*(p.h-p.shift)/sin(p.pa*D)**2,dx=r*t;
 return R({'刀具位移 mm':dx,'滚动弧长 mm':t*r,'理论最少齿数':zMin,'齿数':p.z,'根切风险':p.z<zMin?'有':'低'},()=>{
 const o=[360,162],k=107/r,pitch=PI*p.m*k,Y=o[1]+107+p.shift*p.m*k,H=p.h*p.m*k;
 const rack=(phi,n=5)=>{
 let pts=[];const off=mod(-phi*107,pitch)-pitch;
 for(let j=-n;j<=n;j++)for(let [dir,sign] of [[-1,1],[-1,-1],[1,-1],[1,1]])pts.push([off+j*pitch+dir*(pitch/4+sign*H*tan(p.pa*D)),107+p.shift*p.m*k+sign*H]);
 return pts.concat([[pts.at(-1)[0],180],[pts[0][0],180]])
 };
 const nr=ceil(140/pitch)+1;
 let out=gear(o,107,p.z,t,B,p.pa*D,p.shift);
 if(!p.mode){
  let n=ceil(u*p.z*10);
  const cuts=seq(n+1,(_,v)=>shape(rack(t*v,nr).map(x=>rot(x,t-t*v)),'none','#000',0)).join('');
  out=`<defs><mask id="cutting" maskUnits="userSpaceOnUse" x="-180" y="-180" width="360" height="360"><circle r="${107+p.m*k*(1+p.shift)}" fill="white"/>${cuts}</mask></defs>`+group(`<g mask="url(#cutting)">${C([0,0],166,'#79abfc',B)}</g>`,o)+C(o,107,'none',I,1,'4 4')+pin(o)+line(o,ray(o,88,t),B,4)
 }
 return out+group(shape(rack(t,ceil(222/pitch)),I,'#f9b34f'),o)+line([65,Y],[660,Y],I,1.5,'8 4')+arrow([507,362],[221,362],O)+T([360,21],p.z<zMin?'齿根可能被刀尖再次切入':'通过直线刃根切条件',p.z<zMin?E:G)
 },'上方刀具向左移动 · 分度圆逆时针纯滚动')
},{sweep:true});
M(43,'增大变位系数会改变基圆吗？','s = m(π/2 + 2x tan α)，inv α′ = inv α + 2(x₁+x₂)tan α/(z₁+z₂)','标准全齿高，齿顶厚度按未削顶单轮估算。安装中心距由无侧隙条件反求。',[...gearFields(),N('x','变位系数 x₁',.35,-.9,1.4,.01),teeth('z2','配对齿数',36),N('y','配对变位 x₂',0,-1,1,.01)],(p,u)=>{
 const a=p.pa*D,k=gearDims(p.z,p.m,a,p.x),b=inv(a)+2*(p.x+p.y)*tan(a)/(p.z+p.z2);
 let lo=0,hi=PI*.48;for(let i=0;i<42;i++){let t=(lo+hi)/2;if(inv(t)<b)lo=t;else hi=t}
 return R({'基圆半径 mm':k.b,'分度齿厚 mm':k.thick,'齿顶厚 mm':k.top,'无侧隙中心距 mm':b<0?null:p.m*(p.z+p.z2)*cos(a)/cos(lo)/2,'展角 °':360*u},()=>[-abs(p.x),0,abs(p.x)].map((x,i)=>{
 const o=[136+224*i,195],t=phase(p,u),r=81/(1+2*abs(x)/p.z);
 return gear(o,r,p.z,t,i===1?I:palette[i],a,x)+C(o,r*cos(a),'none',V,1.6,'4 4')+T([o[0],52],'x = '+fmt(x))
 }).join(''),b<0?'无实数工作压力角':k.top<=0?'齿顶变尖 · 减小变位':p.z<k.zMin?'此变位有根切风险':'紫色虚线为基圆 · 三组对比按相同尺寸绘制')
});
M(44,'双头蜗杆带动 40 齿蜗轮时需要转几圈？','|i| = z₂ / z₁，斜齿 d = mₙz / cos β，锥齿 tan δ₁ = sin Σ/(z₂/z₁+cos Σ)','空间几何示意，齿面用分段投影近似；所示比值为大小。蜗杆采用直交轴、直径系数 10。',[Q('kind','传动类型','平行轴斜齿|相交轴锥齿|交错轴蜗杆',2),...gearFields(),L('m2','配对法向模数',2,.5,6,.1),deg('pa2','配对压力角',20,14,30,.5),teeth('z2','从动轮齿数',40),N('starts','蜗杆头数',2,1,6),deg('beta','螺旋角',18,5,45),Q('hand','输入旋向','右旋|左旋'),Q('pair','两轮旋向','相反|相同'),deg('axis','轴交角',90,45,130),speed(60)],(p,u)=>{
 const z=p.kind===2?p.starts:p.z,ratio=p.z2/z,t=phase(p,u),h=p.hand?-1:1,b=p.beta*D;
 const dim=p.kind===2?10*p.m:p.z*p.m/(p.kind?1:cos(b)),delta=atan2(sin(p.axis*D),ratio+cos(p.axis*D));
 const ok=p.m===p.m2&&p.pa===p.pa2&&(p.kind===1||p.kind===2?p.kind===1||p.axis===90:!p.pair);
 return R({'减速比':ok?ratio:null,'输出转速幅值 rpm':ok?abs(p.rpm/ratio):null,'输入分度径 mm':dim,'输出分度径 mm':p.z2*p.m/(p.kind?1:cos(b)),'节锥角 °':p.kind===1?delta/D:null,'输入角 °':t/D},()=>{
 let P=projector(mid,t),s=cam3.spread*1.5,z=triad(),n=ok?-t/ratio:0;
 const drum=(pos,r1,r2,width,c,axis,a,twist,N)=>{
 let Q=xyz=>{
 let [x,y,z]=xyz,k=axis===2?rot([x,y],a):axis===1?rot([x,z],a):rot([y,z],a);
 return P((axis===2?[...k,z]:axis===1?[k[0],y,k[1]]:[x,...k]).map((v,i)=>v+pos[i]))};
 if(axis===0)return solid(Q,[0,0,0],r1,r2,width,c,N,axis,twist);
 const tooth=(R,z,theta)=>{const v=polar(R,theta);return Q(axis===2?[...v,z]:[v[0],z,v[1]])};
 const face=(R,z,t)=>seq(N*4,i=>tooth(R*(i%4===1||i%4===2?1.044:.935),z,t+TAU*(i+.5)/(N*4)));
 const back=face(r1,-width/2,0),front=face(r2,width/2,twist),end=cam3.cut?N*3:N*4;
 let surfaces=shape(back.slice(0,end),c,c+'90',1);
 for(let i=0;i<end;i++){
  const j=(i+1)%(4*N);
  surfaces+=shape([back[i],back[j],front[j],front[i]],c,c+['99','d8','a8','80'][i%4],.5)
 }
 const hole=(r,z)=>seq(40,i=>tooth(r,z,i*TAU/40));
 surfaces+=shape(front.slice(0,end),c,'#d9e9ff',1.3)+shape(front.slice(0,end),c,c+'65',.8)+shape(hole(r2*.42,width/2),c,'#eff6ff',2)+shape(hole(r2*.22,width/2),I,c,2)+line(tooth(r2*.4,width/2,twist),front[0],c,3);
 return '<g opacity="'+(cam3.alpha?.52:1)+'">'+surfaces+'</g>'
 };
 if(!p.kind){
 let R=150/(1+ratio),R2=150-R;
 z+=drum([-R-s,0,0],R,R,90,B,2,t,h*b,p.z)+drum([R2+s,0,0],R2,R2,90,G,2,n,-h*b,p.z2)
 }else if(p.kind===1){
 let S=P,axis=p.axis*D;P=xyz=>{let [x,y,z]=xyz;return S([x*cos(axis)+z*sin(axis),y,-x*sin(axis)+z*cos(axis)])};
 z+=drum([0,0,91+s],46,77,66,B,2,t,0,p.z);P=S;
 z+=drum([0,0,-87-s],106,60,73,G,2,n,0,p.z2)
 }else{
 z+=drum([0,0,-45],98,98,63,G,1,n*h,0,p.z2)+drum([0,0,83+s],30,30,288,B,0,t,0,32);
 for(let i=0;i<p.starts;i++)z+=poly(seq(151,(_,q)=>{let a=q*TAU*4*h+t+TAU*i/p.starts;return P([270*(q-.5),32*cos(a),83+s+32*sin(a)])}),O,4)
 }
 return z+T([360,25],['平行轴 · 外啮合反向','相交轴 · 朝锥顶观察反向','交错轴 · '+(h>0?'右旋':'左旋')][p.kind])
 },ok?'拖动旋转视角 · 装配示意，比例不作加工依据':'参数或旋向不匹配，从动轮不作传动演示')
},{space:()=>true});

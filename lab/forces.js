'use strict';
const friction=(k='mu',label='摩擦系数',v=.25)=>N(k,label,v,0,1,.01);
const mass=(k='mass',label='质量',v=5)=>N(k,label,v,.1,80,.1,'kg');
const force=(k='load',label='外力',v=100,lo=0)=>N(k,label,v,lo,1000,1,'N');
M(15,'载荷沿杆移动，支反力和所需力矩怎样变化？','∑F = 0，∑M = 0，M摩 = −sgn(ω) μ R r','均质自重忽略。BC 为二力杆，D 轴承用给定预紧力和等效半径的库仑阻力偶近似。',[Q('iso','隔离体','全机构|曲柄|连杆|摇杆'),force(),N('pos','加载位置',70,0,100,1,'%'),deg('angle','外力方向',270),toggle('fr','D 轴摩擦'),friction(),force('pre','预紧力'),...commonLink()],(p,u)=>{
 const f=fourState(p,u),{s}=f,h=cross(s.x,unit(s.v));guard(abs(h)>.00001&&!s.sing,'奇异构型 · 力矩方程退化');
 const ext=polar(p.load,p.angle*D),r=K(s.x,p.pos/100),Mf=-p.fr*p.mu*p.pre*5*Math.sign(s.wd);
 const Cforce=K(unit(s.v),-(cross(r,ext)+Mf)/h),Df=K(A(ext,Cforce),-1),Tq=cross(s.b1,Cforce);
 let vec=[Cforce,K(Cforce,-1),Cforce,Df],scale=75/max(1,...vec.map(len),p.load);
 const data={'驱动力矩 N·m':Tq*mm,'Aₓ N':Cforce[0],'Aᵧ N':Cforce[1],'Dₓ N':Df[0],'Dᵧ N':Df[1],'力残差 N':len(A(A(Df,ext),Cforce)),'矩残差 N·m':(cross(r,ext)+cross(s.x,Cforce)+Mf)*mm};
 return R(data,()=>drawLink(f,mid,415,198,({a,b,c,d})=>{
 let z=mix(d,c,p.pos/100);
 let start=[a,b,c,d],show=[[0,3],[0,1],[1,2],[2,3]][p.iso];
 let out=vis.force?show.map(i=>arrow(start[i],A(start[i],K(vec[i],scale*(p.iso===2?-1:1))),B,3,'ABCD'[i])).join(''):'';
 return out+([0,3].includes(p.iso)&&vis.force?C(z,6,E,W)+arrow(z,A(z,K(ext,scale)),E,3,'F')+hit(z,v=>({pos:100*dot(S(v,d),S(c,d))/dot(S(c,d),S(c,d))}),17):'')
 }),'蓝为所选隔离体的反力，红为外力。1 图元 = '+fmt(1/scale)+' N · D 阻力矩 '+fmt(Mf*mm)+' N·m')
});
M(16,'质心静止时，惯性力偶一定为零吗？','Fᵢ = −maG，Mᵢ = −JG α','匀速直线、定心转动、偏心转动为独立瞬时工况。',[Q('mode','运动状态','偏心转动|匀速平移|定心角加速'),mass(),L('r','质心距',60,0,100),N('J','转动惯量',.4,.01,5,.01,'kg·m²'),{...accField(),v:3},speed(30)],(p,u)=>{
 const r=p.mode?0:p.r,t=phase(p,u),w=p.rpm*RPM,alpha=p.mode===1?0:p.alpha,force=rot([w*w*r*p.mass*mm,-alpha*r*p.mass*mm],t),m=-p.J*alpha,scale=70/max(3,len(force));
 const o=p.mode===1?[152+396*u,186]:mid,x=ray(o,r,t);
 return R({'惯性力 N':len(force),'惯性力偶 N·m':m,'质心加速度 m/s²':len(force)/p.mass},()=>bar(ray(o,-92,p.mode===1?0:t),ray(o,114,p.mode===1?0:t),G,42)+pin(o)+C(x,9,O,W)+tag(x,'G')+(m?turn(x,50,.5,Math.sign(m),V):'')+arrow(x,A(x,K(force,scale)),E,3,'Fᵢ'),'红色力矢量 · '+fmt(scale)+' 图元/N，紫色弧箭头仅指示力偶转向')
});
function ramp(p){
 guard(p.kin<=p.mu,'动摩擦系数不能高于给定静摩擦系数');
 const t=(abs(p.angle-atan(p.mu)/D)<.000001?atan(p.mu):p.angle*D),W=p.mass*g,normal=W*cos(t),net=p.push-W*sin(t),limit=p.mu*normal;
 const sliding=abs(net)>limit+1e-8,fr=sliding?-Math.sign(net)*p.kin*normal:-net,a=(net+fr)/p.mass;
 return {normal,net,limit,sliding,fr,a,W,t}
}
M(17,'撤去推力，倾角达到多少才会开始下滑？','N = mg cos θ，|fₛ| ≤ μₛ N，滑动后 |f| = μₖ N','沿斜面向上为正。每次调参从静止释放，按恒加速度历史回放 0.5 s。',[deg('angle','倾角',22,0,75,.000001),friction('mu','静摩擦系数',.4),friction('kin','动摩擦系数',.28),mass(),force('push','沿坡推力',0,-250)],(p,u)=>{
 const {normal,net,limit,sliding,fr,a,W:wt,t}=ramp(p),time=u*.5,k=97/max(wt,abs(p.push),abs(fr)),dist=a*time*time/2;
 const sc=min(100,600/max(1,abs(a))),o=ray(mid,sc*dist,t);
 return R({'位移 m':dist,'速度 m/s':a*time,'静摩擦上限 N':limit,'实际摩擦 N':fr,'支持力 N':normal,'重力沿坡 N':-wt*sin(t),'临界角 °':atan(p.mu)/D,'加速度 m/s²':a},()=>{
 let z=group(rect([0,-45],350,20,'#dce6f4',F)+rect([sc*dist,0],88,69,'#ffdda7',O),mid,t)+pin(o,5);
 if(vis.force)for(const [n,theta,c,name] of [[wt,-PI/2,I,'mg'],[normal,t+PI/2,G,'N'],[fr,t,E,'f'],[p.push,t,B,'F']])z+=arrow(o,ray(o,n*k,theta),c,3,name);
 const tip=ray(mid,165,t);return z+C(tip,7,B,W)+hit(tip,q=>({angle:round(100*ang(S(q,mid))/D)/100}))
 },(sliding?a>0?'上滑':'下滑':abs(abs(net)-limit)<1e-5?'临界静止':'静止 · 静摩擦按平衡取值')+' · '+fmt(1/k)+' N/图元 · '+fmt(1/sc)+' m/图元')
},{period:()=>.5});
M(18,'摩擦系数变为零时，反力线是否过轴心？','ρ ≈ fᵥ r，M = −sgn(ω) Rρ','等效摩擦系数近似，反力方向竖直向上。',[L('r','轴颈半径',38,10,80),friction('mu','当量摩擦系数',.18),force('load','总反力',250),speed()],(p,u)=>{
 const rho=p.r*p.mu,s=Math.sign(p.rpm),x=360-120*p.mu*s;
 return R({'摩擦矩 N·m':-s*p.load*rho*mm,'摩擦圆半径 mm':rho,'轴角 °':phase(p,u)/D},()=>wheel(mid,120,B,phase(p,u))+C(mid,p.mu*120,O+'25',O,3)+line([x,45],[x,350],E,2,'5 5')+(p.load?arrow([x,64],[x,324],E,3,'R'):'')+dimension([360,87],[x,87],fmt(rho)+' mm')+hit([x,324],pt=>({mu:abs(pt[0]-360)/120})),'反力线与摩擦圆相切 · 箭头只示方向')
});
function screwArt(o,t,lead){
 return rect([o[0],191],72,296,'#dae5f6',F)+seq(14,i=>line([o[0]-33,54+i*20],[o[0]+33,54+i*20+min(lead,20)],I,3)).join('')+rect(o,145,53,'#f9ac51',O)+line([o[0]+51*cos(t),o[1]-23],[o[0]+51*cos(t),o[1]+23],W,4)+turn([o[0],327],36,0,1)
}
M(19,'撤掉提升力矩后，螺母会反驱吗？','λ = atan(L/πd)，ρ = atan μ，T升 = Fd tan(λ+ρ)/2','矩形螺纹，忽略端面摩擦。卸载后的回放只表示反驱趋势，不计算真实加速过程。',[L('lead','导程',8,1,60,.1),L('d','螺纹中径',32,10,100),friction('mu','摩擦系数',.14),force('load','轴向载荷',500),toggle('off','撤除驱动力矩')],(p,u)=>{
 const t=atan(p.lead/(PI*p.d)),r=atan(p.mu),dif=t-r,off=p.off,sgn=off?dif>1e-8&&p.load?-1:0:1;
 guard(t+r<PI/2,'升角与摩擦角之和过大，超出提升模型的适用范围');
 return R({'轴向位移 mm':sgn*p.lead*u,'升角 °':t/D,'摩擦角 °':r/D,'提升力矩 N·m':p.load*p.d/2000*tan(t+r),'下降力矩 N·m':p.load*p.d/2000*tan(r-t)},()=>screwArt([225,188+sgn*p.lead*u*1.45],TAU*u*sgn,p.lead)+[t,r].map((q,i)=>arrow([394,129],ray([394,129],i?164:226,q),[B,O][i],3,['λ','ρ'][i])).join('')+line([394,129],[635,129],F),(!off?'提升 · ':'撤力 · ')+(abs(dif)<1e-8?'等号临界':dif<0?'可自锁':'可反驱'))
});
M(20,'两个效率分别为 90% 和 80% 的环节串联，总效率是多少？','P入 = P出 + P损 + dE/dt，η稳 = η₁η₂','效率取功率绝对值之比。功率为零或系统仍在储能时不报告稳态效率。',[N('T','输入转矩',20,0,200,1,'N·m'),speed(90),N('e1','第一级效率',90,0,100,1,'%'),N('e2','第二级效率',80,0,100,1,'%'),N('storage','储能份额',0,0,100,1,'%'),Q('rev','功率流向','正向|反向')],(p,u)=>{
 const P=abs(p.T*p.rpm*RPM),a=P*(1-p.storage/100),b=a*(p.rev?p.e2:p.e1)/100,c=a*p.e1*p.e2/1e4;
 const items=[P,b,c];
 return R({'总效率 %':P&&!p.storage?c/P*100:null,'输入 W':P,'输出 W':c,'损失 W':a-c,'储能率 W':P-a},()=>items.map((v,i)=>{
 let x=p.rev?588-i*228:132+i*228,k=p.rev?-1:1;
 return wheel([x,198],57,palette[i],phase(p,u)*k)+T([x,102],fmt(v)+' W')+T([x,302],['输入功率','级间功率','输出功率'][i],palette[i],20)+(i<2?arrow([x+67*k,198],[x+160*k,198],G,3+9*items[i+1]/(P||1)):'')}).join(''),P?p.storage?'有储能变化 · 暂不计算稳态比值':'稳态串联 · 箭宽示意传递功率':'零输入功率 · 效率未定义')
});

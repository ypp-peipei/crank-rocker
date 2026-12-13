'use strict';
M(45,'在外啮合传动中插入惰轮，速比如何变化？','外啮合 n₂ = −n₁ z₁/z₂，内啮合取正，同轴刚接速度相同','输入格式为齿数列表及等长相邻关系列表。例如 20 30 40 与 外 外。齿轮位于不同轴向层时按展开图表示。',[textField('teeth','各轮齿数','20 40'),textField('pairs','相邻关系 · 外 / 内 / 轴','外'),toggle('idler','首级插入惰轮'),teeth('zi','惰轮齿数',24),N('source','输入轮序号',1,1,8),N('out','输出轮 · 0 为末轮',0,0,8),speed(60)],(p,u)=>{
 let z=p.teeth.trim().split(/[\s,，]+/).map(Number),pair=Array.from(p.pairs.replace(/[\s,，]/g,''));
 guard(z.length>=2&&z.length<=8&&z.every(x=>Number.isInteger(x)&&x>=6&&x<=100)&&pair.length===z.length-1&&pair.every(a=>'内外轴'.includes(a)),'检查齿数与连接数 · 每对相邻轮需要一个连接，允许 2 至 8 个轮');
 if(p.idler){z.splice(1,0,p.zi);pair.splice(0,0,'外')}
 guard(p.source<=z.length&&p.out<=z.length,'选取的轮序号不存在');
 const ratios=[1];pair.forEach((x,i)=>{guard(x!=='内'||z[i]!==z[i+1],'等齿数无法组成平面内啮合');ratios.push(ratios.at(-1)*(x==='轴'?1:(x==='外'?-1:1)*z[i]/z[i+1]))});
 const N=ratios.map(v=>v/ratios[p.source-1]),i=(p.out||z.length)-1;
 const data={'传动比':1/N[i],'输出 rpm':p.rpm*N[i],'输出角 °':phase(p,u)/D*N[i]};
 N.forEach((v,i)=>data['轮 '+(i+1)+' rpm']=p.rpm*v);
 return R(data,()=>{
 let k=min(115/max(...z),535/(2*z.reduce((a,b)=>a+b))),x=360-k*z.reduce((a,b)=>a+b);
 return z.map((a,i)=>{
 let r=k*a;x+=r;const o=[x,207];x+=r;
 const t=phase(p,u)*N[i]+(i%2?PI+PI/a:0);
 return part('轮 '+(i+1)+' · '+fmt(N[i]*p.rpm)+' rpm',gear(o,r,a,t,palette[i%5])+tag(o,'z'+(i+1)+' = '+a,[0,r+28])+T([o[0],64],fmt(N[i]*p.rpm),I,15))+(i?T([o[0]-r,33],pair[i-1],G):'')
 }).join('')
 },'逐级展开 · 读数为 rpm，正值逆时针。内啮合与同轴关系按连接符标识。')
});
const planetFields=()=>[teeth('sun','太阳轮',20),teeth('planet','行星轮',20),teeth('ring','内齿圈',60,180),N('count','行星轮数',4,1,6),speed(120,'rpm','输入转速',480)];
function willis(p){
 const {sun:a,planet:b,ring:c}=p;
 guard(c===a+2*b,'同心条件不满足 · 内齿圈应为 '+(a+2*b)+' 齿');
 guard(p.count===1||(a+b)*sin(PI/p.count)>b+2,'邻接冲突 · 相邻行星轮齿顶相交');
 guard((a+c)%p.count===0,'均布安装条件不满足 · (太阳轮齿数 + 内圈齿数) 应为行星轮数的整数倍');
 const coef=[a,c,-a-c],values=[null,null,null];
 if(p.fix!==3){guard(p.fix!==p.input,'驱动冲突 · 固定件不能同时作为输入');values[p.fix]=0}
 else{guard(p.input!==p.second,'双输入应为不同构件');values[p.second]=p.n2}
 values[p.input]=p.rpm;
 const j=values.indexOf(null);guard(j>=0,'约束冲突');values[j]=-values.reduce((sum,v,i)=>sum+(v||0)*coef[i],0)/coef[j];
 const [s,r,h]=values;
 return {s,r,h,sp:h-(s-h)*a/b,values,err:a*(s-h)+c*(r-h)}
}
function drawPlanet(p,u,sol,o=mid,R=139){
 const {s,r,h,sp}=sol,{sun:a,planet:b,ring:c}=p,t=TAU*u/(abs(p.rpm)||10),ref=p.view?h:0,k=R/c,d=k*(a+b),z=t*(h-ref);
 let out=part('内齿圈 · '+fmt(r)+' rpm',ring(o,R,c,(r-ref)*t+PI/c,I));
 const orbit=seq(p.count,i=>ray(o,d,z+i*TAU/p.count));
 out+=part('行星架 · '+fmt(h)+' rpm',shape(orbit,V,'#c3b4ff44',5)+orbit.map(q=>line(o,q,V,11)).join(''));
 out+=part('太阳轮 · '+fmt(s)+' rpm',gear(o,k*a,a,(s-ref)*t,B));
 return out+orbit.map((v,i)=>part('行星轮 '+(i+1)+' · 自转 '+fmt(sp)+' rpm',gear(v,k*b,b,(sp-ref)*t+PI+PI/b+i*TAU/p.count*(1+a/b),i===0?O:G))).join('')
}
const trainNames='太阳轮|内齿圈|行星架';
M(46,'固定内齿圈时，行星架每分钟转几圈？','zₛ(nₛ−nH) + zᵣ(nᵣ−nH) = 0，zᵣ = zₛ + 2zₚ','同模数、标准单排行星轮系，行星轮等角布置，速度均以机架为基准列出。',[Q('fix','固定件',trainNames+'|双输入',1),Q('input','输入件',trainNames),Q('output','观察件',trainNames,2),Q('view','参照系','机架|行星架'),...planetFields(),Q('second','第二输入件',trainNames,1),speed(-20,'n2','第二输入',480)],(p,u)=>{
 const s=willis(p);
 return R({'观察件 rpm':s.values[p.output],'行星架 rpm':s.h,'太阳轮 rpm':s.s,'内齿圈 rpm':s.r,'行星自转 rpm':s.sp,'相对自转 rpm':s.sp-s.h,'约束残差':s.err,'公转角 °':360*u*s.h/(abs(p.rpm)||10)},()=>drawPlanet(p,u,s)+T([108,260],'太阳轮',B)+T([108,215],'行星轮',O)+T([108,170],'行星架',V)+T([108,125],'内齿圈',I)+T([601,200],p.view?'随架观察':'固定观察'),'同心、均布与邻接检查通过 · 点击齿轮可单独高亮')
});
M(47,'定轴前级的从动轴与行星太阳轮刚接，缺少哪个条件会使方程欠定？','n₂ = −n₁ z₁/z₂，n₂ = nₛ，zₛ nₛ + zᵣ nᵣ = (zₛ+zᵣ)nH','一级外啮合加单排行星，等速刚接。点击识别共轴件和各基本轮系。',[teeth('za','前级主动',18),teeth('zb','前级从动',36),...planetFields(),Q('condition','附加约束','内圈固定|缺少固定条件|锁住内圈和行星架|内圈第二输入'),speed(20,'extra','内圈转速')],(p,u)=>{
 const n=-p.rpm*p.za/p.zb,un=p.condition===1||p.condition===2&&n!==0;
 let sol=willis({...p,rpm:n,fix:p.condition===3?3:1,input:0,second:1,n2:p.extra});
 const o=[128,194],q=[245,194],r=117*p.za/(p.za+p.zb);
 return R({'前级转速 rpm':n,'太阳轮 rpm':n,'行星架 rpm':un?null:sol.h,'共轴差 rpm':0,'啮合残差':un?null:sol.err,'前级转角 °':phase(p,u)/D},()=>part('定轴外啮合',gear(o,r,p.za,phase(p,u))+gear(q,117-r,p.zb,-phase(p,u)*p.za/p.zb+PI+PI/p.zb,G))+part('前级从动与太阳轮刚接',line(q,[500,194],V,4,'8 5')+T([345,149],'刚接',V))+(un?T([519,200],'无唯一输出',E):drawPlanet({...p,view:0},u,sol,[518,194],120)),un?p.condition===1?'缺少第二个独立条件 · 输出欠定':'约束冲突 · 太阳轮非零时无法同时锁定另外两件':'定轴组 → 共轴传递 → 周转组',{stop:un})
});
M(48,'刚轮比柔轮多两齿，波发生器转一圈后柔轮转过多少？','谐波 Δφ柔/Δφ波 = −(z刚−z柔)/z柔。RV 示例 i = 1 + z针·z从/z主','柔轮用椭圆近似，RV 仅适用于针齿壳固定、单齿差、行星式前级的示例。均不分析弹性应力。',[Q('mode','结构','谐波减速器|RV 组合|RV 前级|RV 摆线级'),N('flex','柔轮齿数',200,60,240),N('rigid','刚轮齿数',202,62,244),teeth('pin','针齿数',40),teeth('za','前级主动',12),teeth('zb','前级从动',36),speed(60)],(p,u)=>{
 const t=phase(p,u),diff=p.rigid-p.flex,ratio=p.mode?1+p.pin*p.zb/p.za:-p.flex/diff;
 guard(p.mode||diff===2,'双波示例需要刚轮与柔轮相差 2 齿');
 return R({'输出圈数':t/TAU/ratio,'传动比':ratio,'输出 rpm':p.rpm/ratio,'齿差':p.mode?1:diff},()=>{
 if(!p.mode){
 let curve=seq(401,(_,v)=>ray(mid,121+12*cos(2*TAU*v)+2*cos((TAU*v+t-t/ratio)*p.flex),TAU*v+t));
 return part('刚轮 · 固定',ring(mid,137,p.rigid,0))+part('柔轮 · 椭圆近似',shape(curve,G,'#8ce5dd55',2)+line(mid,ray(mid,104,t/ratio),G,4))+part('波发生器',shape(seq(101,(_,v)=>A(mid,rot([110*cos(v*TAU),81*sin(v*TAU)],t))),B,'#b7d0ff99')+pin(mid)+[t,t+PI].map(a=>C(ray(mid,132,a),8,O,W)).join(''))
 }
 const o=p.mode===1?[518,195]:mid,h=t/ratio,ex=h-(t-h)*p.za/p.zb,q=ray(o,10,ex);
 return (p.mode!==3?part('RV 前级',gear(p.mode===1?[95,195]:[225,195],44,p.za,t)+gear(p.mode===1?[227,195]:[396,195],p.mode===1?88:127,p.zb,ex,G)):'')+(p.mode!==2?part('摆线级 · 偏心输入',seq(p.pin,i=>C(ray(o,131,i*TAU/p.pin),min(7,275/p.pin),I,W)).join('')+shape(seq(451,(_,v)=>ray(q,112+6*cos((p.pin-1)*(v*TAU-h)),v*TAU)),O,'#ffe3c1')+pin(q)+line(q,ray(q,80,h),O,6)):'')
 },'点击构件查看运动层级 · 轮廓为原理近似')
});
M(49,'四槽外槽轮每次分度几度？停歇时输出会不会移动？','槽轮主动角 β = π−2π/z，分度角 2π/z。停歇比 = 1−β/2π','标准单销外槽轮；棘轮按理想分度、不完全齿轮按有效齿段演示。',[Q('kind','间歇形式','外槽轮|棘轮|不完全齿轮'),N('slots','槽数 / 齿数',4,3,16),deg('span','拨动或有齿角',120,10,330),N('step','单次进齿数',1,1,4),speed(12)],(p,u)=>{
 const a=PI/p.slots,span=p.kind?p.span*D:PI-2*a,phi=(u-.5)*TAU,k=clamp(phi/span+.5,0,1),on=k>0&&k<1,sg=p.rpm<0?-1:1;
 let angle=p.kind?TAU*p.step/p.slots*(p.kind===1?(1-cos(k*PI))/2:k):a+atan2(sin(a)*sin(clamp(phi,-span/2,span/2)),1-sin(a)*cos(clamp(phi,-span/2,span/2)));
 const r=165*sin(a),diskR=165*cos(a),o=[244,222],b=[409,222],pinPos=ray(o,r,phi*sg);
 return R({'输出角 °':-sg*angle/D,'单次分度 °':360*(p.kind?p.step:1)/p.slots,'驱动角 °':span/D,'停歇 s':p.rpm?(TAU-span)/abs(p.rpm*RPM):null,'状态':on?'驱动':k?'脱离锁止':'等待啮入'},()=>{
 let z='';
 if(!p.kind)z=C(b,diskR,'#bcd3ff',B,3)+seq(p.slots,i=>{let t=PI+sg*(a-angle)+2*i*a;return line(ray(b,165-r-6,t),ray(b,diskR+1,t),W,15)}).join('')+pin(b)+wheel(o,max(22,r*.43),G,phi)+bar(o,pinPos,O,14)+pin(pinPos,7);
 else if(p.kind===1)z=shape(seq(p.slots*2,i=>ray(b,i%2?75:102,i*a-sg*angle)),B,'#caddff')+pin(b)+bar([161,277],ray(b,100,2.45-sg*angle),G,12)+pin([161,277])+T([164,311],'驱动棘爪');
 else z=gear(b,94,p.slots*3,-sg*angle,B)+shape(seq(101,(_,v)=>ray(o,61+((v*TAU<span&&iParity(v))?10:0),TAU*v+phi*sg-span/2)),G,'#c5f0e9')+pin(o);
 return z+timeline([['驱动段',180-span/2/D,span/D,G]],u,168,32,435,25)+(!p.kind?turnHit(o,pinPos,-PI*sg,sg):'')
 },on?'拨动中 · 输出转动':'停歇区 · 输出位置保持不变')
},{sweep:true});
function iParity(v){return floor(v*32)%2}
const actionNames=['送料','定位夹紧','封合','退回'];
function machineRows(p){return actionNames.map((a,i)=>[a,p['t'+i],p['w'+i],palette[i]])}
function conflicts(rows){
 let parts=[];
 for(let [a,b] of [[0,1],[0,2],[2,3]]){
 let start=null;
 for(let i=0;i<=360;i++){
 const on=i<360&&[a,b].every(j=>mod(i-rows[j][1],360)<rows[j][2]);
 if(on&&start==null)start=i;
 if(!on&&start!=null){parts.push([start,i,a,b]);start=null}
 }
 }
 return parts
}
const conflictCache=memo(conflicts);
M(50,'送料和夹紧能否错开？把动作跨过 0° 再检查一次。','某动作生效的条件为 (θ−起点) mod 360° < 持续角','仅检查送料与夹紧、送料与封合、封合与退回的时序互斥，不能证明实体无碰撞。',[Q('machine','典型机器','自动包装机|自动冲压机'),...actionNames.flatMap((v,i)=>[deg('t'+i,v+'起点',[0,110,155,260][i],0,359),deg('w'+i,'持续角 '+(i+1),[90,140,75,65][i],1,359)]),speed()],(p,u)=>{
 const rows=machineRows(p),bad=conflictCache(rows),t=mod((p.rpm<0?-1:1)*u*360,360),v=rows.map(([,a,b])=>mod(t-a,360)/b),on=v.map(x=>x<1),b=bad.find(([a,b])=>t>=a&&t<b);
 let data={'冲突段数':bad.length,'当前冲突':b?'是':'否'};rows.forEach(([name],i)=>data[name+'状态']=Number(on[i]));
 const out=()=>{let x=136+278*(mod(t-p.t0,360)<mod(p.t3-p.t0,360)?clamp(v[0],0,1):1-clamp(v[3],0,1)),y=338-62*(on[2]?sin(PI*v[2]):0),a=on[1]?0:30;
 let s=bar([80,210],[631,210],I,24)+seq(12,i=>wheel([90+48*i,210],11,F,-TAU*u)).join('')+part('送料 · 将工件送入工位',rect([x,251],94,58,'#ffd294',O))+part('定位 · 夹持工件',[1,-1].map(z=>rect([414+z*(63+a),252],24,62,G,I)).join(''))+part('执行头 · '+(p.machine?'冲压':'热封'),bar([414,373],[414,y],B,21)+rect([414,y],108,24,p.machine?'#9aaac0':'#649afa',B))+T([172,340],p.machine?'自动冲压线':'自动包装线',I,19)+T([171,306],on.some(Boolean)?rows.filter((_,i)=>on[i]).map(x=>x[0]).join(' / '):'等待');
 const list=rows.map(r=>[...r]);if(p.machine)list[2][0]='冲压';
 s+=part('传动轴 · 执行机构同步',wheel([577,331],29,B,TAU*u)+line([577,331],[577,258],F,3,'6 5')+arrow([573,258],[530,258],I,2));
 s+=timeline(list,t/360,166,133,453,30)+bad.map(([a,b])=>rect([166+453*(a+b)/720,88],453*(b-a)/360,116,E+'22',E,0)).join('');
 return s+rows.map((r,i)=>{let x=166+453*r[1]/360,y=133-i*30;return C([x,y],5,W,r[3])+hit([x,y],q=>({['t'+i]:(q[0]-166)*360/453}),14,'拖动调整动作起点')+rect([166+453*mod(r[1]+r[2],360)/360,y],7,13,W,r[3],2)+hit([166+453*mod(r[1]+r[2],360)/360,y],q=>({['w'+i]:mod((q[0]-166)*360/453-r[1],360)}),12,'拖动末端调整持续角')}).join('')
 };
 return R(data,out,bad.length?'时序冲突 · '+bad.map(([a,b,i,j])=>actionNames[i]+'与'+actionNames[j]+' '+a+'–'+b+'°').join('，'):'动作无重叠 · 拖动彩条两端改变时序')
});

'use strict';
M(1,'拖动橙色点，哪个方向被运动副限制？','约束数 = 未约束相对自由度 − 允许运动数','前 3 项在平面内计数，后两项在空间中计数。高副保持接触并允许滑动。',[Q('kind','运动副','转动副|移动副|平面高副|球面副|螺旋副'),deg('tilt','倾角',25,-75,75),L('lead','螺距',30,1,60)],(p,u)=>{
 const k=p.kind,t=TAU*u,x=185*(2*u-1),o=mid,r=[1,1,2,3,1][k],J=ray(o,126,t),pt=A(o,[x,0]);
 return R({'位置参数':k===1?x:k===4?p.lead*u:u*360,'允许自由度':r,'约束数':(k<3?3:6)-r,'运动':['绕轴转动','沿轨平移','切向移动和滚动','三轴转动','转动耦合移动'][k]},()=>{
 if(k===0)return base(o)+arc(o,126,0,TAU,F,2,'4 5')+bar(o,J,B,26)+pin(o)+pin(J,13,O)+turnHit(o,J);
 if(k<3){let a=[pt[0],k===1?195:220];return line([100,165],[620,165],I,6)+(k===1?line([100,225],[620,225],I,6)+rect(a,96,54,'#d6e5ff',B):wheel(a,55,B,-t*1.16))+C(a,10,O,W)+hit(a,q=>({u:(q[0]-175)/370}),50)+arrow([180,99],[540,99],G)}
 let P=projector(o,t),b=P([126*cos(t)*cos(p.tilt*D),126*sin(t)*cos(p.tilt*D),126*sin(p.tilt*D)]);
 if(k===3)return triad()+C(o,90,'#d6eaff',B)+solid(P,[0,0,-55],90,76,35,I)+bar(o,b,G)+pin(b,12,O)+hit(b,q=>({u:mod(ang(S(q,o))-cam3.yaw)/TAU,tilt:clamp(q[1]-190,-75,75)}));
 let a=[350,100+p.lead*u];return screwArt(a,t,p.lead)+hit(a,q=>({u:(q[1]-100)/p.lead}),60)
 },['销轴中心固定','竖直位移被约束','法向间距保持不变','球心固定，允许空间转动','一转前进一个螺距'][k])
},{space:p=>p.kind>=3});
function boardCoords(s,j){
 const pts=[s.origin,s.b1,s.c1,s.end],theta=ang(S(pts[j],pts[(j+1)%4]));
 return pts.map(x=>rot(S(x,pts[j]),-theta))
}
const boardMap=memo(j=>fit(seq(121,(_,u)=>boardCoords(fourState({a:40,b:140,c:90,d:170},u).s,j)).flat(),mid,486,240));
M(2,'更换实体外形后，哪些连接关系不变？','按共同铰点建立构件邻接表，长度按比例映射','选择机架后用相对坐标表达同一时刻。标记可在实验一记录。',[Q('view','示教视图','实体外观|运动简图|输入与输出'),frameChoice(),Q('form','外形','厚板|窄杆|双肋'),Q('demo','示例','四杆机构|滑块机构|凸轮接触')],(p,u)=>{
 if(p.demo===1){let r=slider({a:45,b:140,rpm:12},u);return R(r.data,()=>part('滑块',r.draw()),'A、B、C 为转动副，滑块受水平移动副约束。')}
 if(p.demo===2){let m=models[36],s=m.solve(defaults(m),u);return R(s.data,()=>part('接触副',s.draw()),'滚子与凸轮接触形成高副，推杆随导轨移动。')}
 let f=fourState({a:40,b:140,c:90,d:170},u),{s}=f;
 const v=boardCoords(s,p.base).map(boardMap(p.base));
 const boardDefs=['AB','BC','CD','DA'].map((pair,i)=>{
  const anchor=[p.base,(p.base+1)%4].find(k=>pair.includes('ABCD'[k]));
  return pair+' · 连接 '+pair[0]+'、'+pair[1]+' · '+(i===p.base?'固定机架':anchor==null?'平面一般运动':'绕 '+ 'ABCD'[anchor]+' 转动')
 });
 const route=seq(4,i=>'ABCD'[(i+p.base+1)%4]).join(' → ');
 return R({'输入角 °':u*360,'杆件数':4,'铰链数':4,'活动构件':3},()=>{
  let out='';
  for(const i of [p.base,...[0,1,2,3].filter(j=>j!==p.base)]){
   let a=v[i],b=v[(i+1)%4],c=i===p.base?F:palette[i],w=[34,16,25][p.form];
   let shape=p.view?line(a,b,c,6):bar(a,b,c,w)+(p.form===2?line(a,b,W,5):'');
   out+=part(boardDefs[i],shape+(p.view===2&&i!==p.base?arrow(mix(a,b,.22),mix(a,b,.77),E,3):''));
  }
  v.forEach((o,i)=>{out+=(i===p.base||i===(p.base+1)%4?base(o):'')+part('铰点 '+'ABCD'[i],pin(o)+tag(o,'ABCD'[i]))});
  return out
 },'点击构件辨认运动副 · 固定杆 '+(p.base+1)+' · '+route)
});
function topology(p){
 let edges=p.edges.split(/[\s,，;；]+/).filter(Boolean).map(x=>x.toUpperCase()),fixed=[...new Set(p.ground.toUpperCase().replace(/[\s,，]/g,''))];
 guard(edges.length&&edges.length<=14&&edges.every(x=>/^[A-L]{2}$/.test(x)&&x[0]!==x[1])&&fixed.every(x=>/^[A-L]$/.test(x)),'用两个不同的字母 A–L 表示一根杆，例如 AB BC CD');
 let nodes=[...new Set(edges.join(''))],n=edges.length;
 let count=nodes.map(k=>[k,edges.filter(e=>e.includes(k)).length+(fixed.includes(k)?1:0)-1]);
 let low=count.reduce((a,v)=>a+v[1],0),F=3*n-2*low-p.high;
 return {nodes,n,edges,fixed,count,low,F}
}
function nodeLayout(text){
 const positions={};
 for(const token of text.trim().split(/[;；\n]/).filter(s=>s.trim())){
  const [key,x,y,extra]=token.trim().toUpperCase().split(/[\s,，]+/);
  guard(/^[A-L]$/.test(key)&&num(+x)&&num(+y)&&!extra&&+x>=30&&+x<=690&&+y>=40&&+y<=360,'每点用字母及画布坐标表示，如 A 170 140。横坐标 30–690，纵坐标 40–360');
  positions[key]=[+x,+y]
 }
 return positions
}
function saveLayout(coords){
 return Object.keys(coords).sort().map(k=>k+' '+round(clamp(coords[k][0],30,690))+' '+round(clamp(coords[k][1],40,360))).join('; ')
}
M(3,'删除驱动会改变几何自由度吗？','F = 3n − 2Pₗ − Pₕ，n 为活动杆数','连杆模式点两节点增删杆，选中节点再点空白可延长。固定模式点按切换支点。自定义结构只分析拓扑，按进度高亮构件。冗余约束需单独判别。',[textField('edges','活动杆连接表','AB BC CD'),textField('ground','固定点','AD'),N('high','附加高副',0,0,8),N('drivers','独立驱动',1,0,8),textField('layout','画布坐标 · 留空自动布置','')],(p,u)=>{
 const {nodes,n,edges,fixed,count,low,F:free}=topology(p);
 const example=!p.layout.trim()&&edges.map(x=>[...x].sort().join('')).sort().join(' ')==='AB BC CD'&&[...fixed].sort().join('')==='AD'&&!p.high;
 const state=fourState({a:52,b:146,c:98,d:170},example?u:1/6).s,origin=[173,137];
 const coords={A:origin,B:A(origin,K(state.b1,2.16)),C:A(origin,K(state.c1,2.16)),D:A(origin,K(state.end,2.16)),...nodeLayout(p.layout)};
 [...new Set([...nodes,...fixed])].forEach((k,i)=>coords[k]??=ray(mid,145,i/nodes.length*TAU));
 const conclusion=free<1?'自由度不足或存在虚约束':p.drivers<free?'缺少独立输入':p.drivers>free?'驱动冲突':'计数满足运动确定条件';
 return R({'自由度 F':free,'活动杆 n':n,'低副 Pₗ':low,'高副 Pₕ':p.high,'驱动数':p.drivers,'判定':conclusion},()=>edges.map((e,i)=>part('构件 '+e,bar(coords[e[0]],coords[e[1]],!example&&i>floor(u*n)?F:palette[i%6],18))).join('')+Object.keys(coords).map(k=>'<g style="cursor:pointer" data-node="'+k+'">'+(fixed.includes(k)?base(coords[k]):'')+pin(coords[k])+tag(coords[k],k)+C(coords[k],22,'transparent','transparent')+'</g>').join(''),
 conclusion+' · '+(example?'四杆示例':'拓扑示意')+' · 低副 '+count.map(v=>v.join('×')).join('、'),{coords})
});
M(4,'三根独立杆共用同一销轴，算几个转动副？','Pₗ = k − 1','共轴杆件互不刚接。展开仅表示等效连接。',[N('k','杆件总数',3,2,8),toggle('split','等效展开')],(p,u)=>{
 const k=p.k;return R({'等效转动副':k-1,'平面约束':2*(k-1),'独立杆数':k},()=>{
 if(p.split)return seq(k,i=>{let x=90+540*i/k;return bar([x,195],[x+540/k,195],palette[i%6],20)+(i?pin([x,195],11):'')+tag([x+270/k,195],i+1)}).join('');
 return seq(k,i=>{let b=ray(mid,128,TAU*(i/k+u*(i+1)/k));return bar(mid,b,palette[i%6])+tag(b,i+1)}).join('')+pin(mid,17)
 },'首件作参照，余下每件各增加一个相对转动')
});
M(5,'锁住滚子自转，推杆位移是否改变？','总自由度 = 主运动自由度 + 局部自由度','接触允许切向滑动。自由滚子的示例自转独立给定，不作无滑动假设。',[toggle('lock','锁定滚子自转'),L('h','升程',40,10,60)],(p,u)=>{
 let a=p.h*.5,t=u*TAU,x=a*sin(t),y=-a*cos(t),h=y+sqrt(120**2-x*x),o=[360,127],z=A(o,[0,h]);
 return R({'位移 mm':h-120+a,'总自由度':2-p.lock,'局部自由度':1-p.lock,'主运动':1},()=>C(A(o,[x,y]),88,'#d6e5ff',B,3)+pin(o)+bar(z,[360,365],F,19)+rect([360,325],43,34,'#cad6e8',I)+wheel(z,32,G,p.lock?0:-t*2)+turn(o,51,.2,1,B),'偏心圆盘与滚子外切，同相位可叠加比较')
});
M(6,'平行四边形加中间杆后是否一定锁死？','名义 F = 3×4 − 2×6，实际 F = 名义 F + 冗余约束数','等距连接。中间杆长与边杆不同则该平行装配支路不兼容。',[toggle('add','加入冗余杆',1),L('r','边杆长度',100,60,140),L('z','中杆长度',100,60,140)],(p,u)=>{
 const a=[190,120],b=ray(a,p.r,.5+2.1*u),d=[530,120],c=A(b,[340,0]),x=mix(a,d),y=mix(b,c),e=p.add?abs(p.z-p.r):0;
 return R({'闭环残差 mm':e,'名义自由度':1-p.add,'独立约束':p.add?e?null:11:8,'实际自由度':e?'不可装配':1},()=>bar(a,d,F)+bar(a,b,B)+bar(b,c,G)+bar(c,d,O)+(p.add?bar(x,ray(x,p.z,ang(S(y,x))),e?E:V,14)+pin(x)+C(y,8,W,I):'')+[a,b,c,d].map(x=>pin(x)).join(''),e?'长度不一致 · 红杆无法闭合，保留原机构作对照':'闭环兼容 · '+(p.add?'1 个虚约束':'无冗余杆'),{stop:e>0})
});
M(7,'选择原动件后，哪两杆构成可以拆出的基本杆组？','F组 = 3×2 − 2×3 = 0','II 级 RRR 杆组有 1 个内副、2 个外副。反向拖动进度条可复装。',[Q('drive','原动件','AB|CD'),Q('remove','拆出杆组','BC 与 CD|AB 与 BC|仅 BC')],(p,u)=>{
 let f=fourState({a:40,b:140,c:90,d:170},.2),s=f.s,ok=p.remove===p.drive;
 let pts=[s.origin,s.b1,s.c1,s.end].map(v=>A([175,87],K(v,1.9)));
 if(p.drive)pts.reverse();
 const [a,b,c,d]=pts,q=v=>A(v,[ok?u*(p.drive?-99:99):0,ok?u*77:0]);
 return R({'分离进度 %':100*u,'正确组自由度':0,'内副':1,'外副':2},()=>base(a)+base(d)+bar(a,b,B)+bar(q(b),q(c),G)+bar(q(c),q(d),O)+[a,b,d,q(b),q(c),q(d)].map(v=>pin(v,10)).join(''),ok?'外副 '+(p.drive?'C、A，内副 B':'B、D，内副 C')+' · 可按相反顺序复装':'拆法错误 · 不能移除原动件或漏掉外副约束')
});

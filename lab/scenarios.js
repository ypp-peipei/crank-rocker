'use strict';
// Each demonstration starts from the model's own defaults; no notebook data are needed.
const pairs=[
 null,
 [['沿导轨平移',{kind:1}],['绕销轴转动',{kind:0}],['螺旋运动',{kind:4}]],
 [['实体厚板',{view:0}],['等效简图',{view:1}],['动力传递',{view:2}]],
 [['缺少驱动',{drivers:0}],['一个独立输入',{drivers:1}],['双驱动冲突',{drivers:2}]],
 [['三杆共销',{k:3}],['拆成两个转动副',{k:3,split:1}]],
 [['滚子可自转',{lock:0}],['限制滚子自转',{lock:1}]],
 [['去除中杆',{add:0}],['精确冗余',{add:1}],['错长 12 mm',{z:112}]],
 [['错误拆法',{remove:2}],['分离杆组',{remove:0},.85],['反向驱动',{drive:1,remove:1},.6]],
 [['四杆瞬心',{step:2}],['平移瞬心在无穷远',{test:1}]],
 [['正向输入',{rpm:24},.25],['反转同一构型',{rpm:-24},.75]],
 [['纯法向分量',{alpha:0}],['叠加切向分量',{alpha:6}]],
 [['已知速度',{step:1}],['构造方向线',{step:2}],['闭合多边形',{step:3}]],
 [['漏掉法向项',{omit:1}],['补齐法向项',{omit:0}]],
 [['正向相对滑动',{v:25}],['反向滑动',{v:-25}],['相对速度为零',{v:0}]],
 [['刚杆上的两点',{test:0}],['导杆重合点',{test:1}]],
 [['隔离摇杆',{iso:3}],['考虑轴承摩擦',{iso:3,fr:1,mu:.42,pre:600}]],
 [['匀速平移',{mode:1}],['定心角加速',{mode:2,alpha:4}],['偏心转动',{mode:0}]],
 [['斜面静止',{angle:15},.8],['摩擦临界',{angle:45,mu:1},.8],['沿坡下滑',{angle:36},.8]],
 [['无摩擦',{mu:0}],['顺转阻力矩',{rpm:12,mu:.35}],['反转阻力矩',{rpm:-12,mu:.35}]],
 [['撤力自锁',{lead:6,off:1},.72],['恰好临界',{lead:PI*32*.14,off:1},.72],['载荷反驱',{lead:28,off:1},.72]],
 [['两级效率 72%',{}],['输入为零',{T:0}],['一部分功率储能',{storage:30}]],
 [['偏心失衡',{t2:116}],['相差 180°',{t2:195}],['失衡时转速翻倍',{t2:116,rpm:240}]],
 [['同平面相消',{z1:0,z2:0}],['异面形成力偶',{}],['端视图',{view:0}]],
 [['待校正',{}],['双面校正',{m3:1.1916666667,m4:1.1916666667,t3:195,t4:15}]],
 [['恒速稳态',{load:14}],['负载突增',{mode:1},.67],['自由停车',{mode:2,initial:150},.7]],
 [['输入轴参考',{ref:0}],['从动轴参考',{ref:1}]],
 [['周期稳态',{load:22}],['平均负载过大',{load:25}]],
 [['原飞轮过小',{mass:1,r:100}],['加实心盘',{mass:15,r:400}],['改用薄环',{mass:15,r:400,ring:1}]],
 [['开式装配',{branch:0}],['交叉装配',{branch:1}],['描点偏置',{trace:70,offset:52}]],
 [['对心运动',{offset:0}],['偏置导轨',{offset:47}],['外极位',{offset:0},0]],
 [['双曲柄',{base:0}],['曲柄摇杆',{base:3}],['双摇杆',{base:2}]],
 [['严格满足',{d:63}],['临界等号',{d:70}],['不满足整转条件',{d:78}]],
 [['对称算例 K = 1',{work:2,spec:180}],['工作段 210°',{work:2,spec:210}],['按实际杆长',{work:0,a:58,b:155,c:80,d:170}]],
 [['以摇杆为输出',{reverse:0}],['以曲柄为输出',{reverse:1}]],
 [['共线死点',{reverse:1},29.62480042825289/360],['交换驱动件',{reverse:0},29.62480042825289/360]],
 [['急回比拟合',{task:3}],['对应角拟合',{task:1}],['连杆轨迹拟合',{task:2}]],
 [['尖顶推杆',{type:0}],['滚子推杆',{type:1}],['平底推杆',{type:2}]],
 [['等速',{law:0}],['摆线',{law:3}],['五次多项式',{law:4}]],
 [['稀疏采样',{steps:12}],['密集包络',{steps:120}]],
 [['常规轮廓',{}],['曲率失真风险',{h:75,roller:50,r:10,rise:45}]],
 [['短展线',{},.25],['长展线',{},.9]],
 [['20 齿驱动 40 齿',{z:20,z2:40}],['等速反转',{z:30,z2:30}],['改变中心距',{custom:1,dist:60.5}]],
 [['12 齿根切',{z:12},.82],['24 齿对照',{z:24},.82]],
 [['零变位',{x:0}],['正变位',{x:.55}],['负变位',{x:-.44}]],
 [['平行轴斜齿',{kind:0}],['相交轴锥齿',{kind:1}],['双头蜗杆',{kind:2}]],
 [['外啮合',{}],['加一个惰轮',{idler:1}],['同轴复合',{teeth:'18 36 20 60',pairs:'外轴外'}]],
 [['齿圈固定',{fix:1}],['随架观察',{fix:1,view:1}],['双输入差动',{fix:3,n2:-20}]],
 [['欠定状态',{condition:1}],['固定内圈求解',{condition:0}],['约束冲突',{condition:2}]],
 [['柔轮反向微动',{mode:0},.8],['RV 组合',{mode:1}]],
 [['槽轮分度',{kind:0},.46],['棘轮进给',{kind:1},.55],['不完全齿轮',{kind:2},.54]],
 [['动作协调',{},.54],['跨周期冲突',{t1:330,w1:90},.08],['换成冲压头',{machine:1},.54]]
];
function scenarios(c){
 c.play(false);
 const {m,id}=c,oldZones=zone,oldPart=hoverPart;
 hoverPart='';
 const list=pairs[id].map(([name,patch,u])=>({name,p:{...defaults(m),...patch},u:u??1/6}));
 const html=list.map(({name,p,u},i)=>{
  const r=read(m,p,u);
  const svg=inlineDrawing(r.draw());
  const display=Object.entries(r.data).filter(([k,v])=>v!=null).slice(0,2).map(([k,v])=>k+' '+fmt(v)).join('　');
  return `<button type="button" class="scenario" data-act="applyExample:${i}"><strong>${name}</strong><div class="preview dots">${svg}</div><small>${esc(display)}</small></button>`
 }).join('');
 zone=oldZones;hoverPart=oldPart;
 modal('典型工况 · '+m.name,`<p>点击图形载入。保留当前曲线作为比较基准，随时可以撤销。</p><div class="${list.length===3?'triple':'pair'}">${html}</div><label class="check"><input type="checkbox" id="addBase" checked>叠加当前方案</label>`,true);
 action.applyExample=i=>{
  if($('addBase').checked){c.compare=snapshot(c);save('compare'+id,c.compare)}
  else{c.compare=null;save('compare'+id,null)}
  c.setState(list[i],true);action.close()
 }
}

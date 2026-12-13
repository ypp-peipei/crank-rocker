'use strict';
const questions=[
 [3,'参数计算','活动构件 3 个，低副 4 个，无高副。自由度是多少？','只统计活动件。','9 − 2 × 4 = 1。',1,''],
 [4,'错误诊断','为什么三杆共轴不能只算一个铰链？','先固定其中一件。','另外两件均可独立转动，因此等效为两副。'],
 [5,'机构识别','允许滑动接触时，滚子的自转属于哪类自由度？','观察推杆位移是否变化。','不改变主运动，属于局部自由度。'],
 [8,'作图','四杆连杆对机架的瞬心如何确定？','过两端点作绝对速度垂线。','延长 AB 与 DC，交点即瞬心。平行且纯平移时在无穷远。'],
 [9,'参数计算','转速 60 rpm，曲柄长 50 mm，端点速率是多少？','先把转速换为 rad/s。','ω = 2π rad/s，v = ωr。',PI*100,'mm/s'],
 [12,'错误诊断','加速度多边形未闭合，应先排查哪一项？','相对加速度是否只有切向项？','先检查是否漏画各杆指向另一端的法向项，再核对极点与比例。'],
 [13,'参数计算','导杆 ω = 2 rad/s，相对速度 30 mm/s，科氏项大小？','取两向量叉积。','平面中相互垂直，2 × 2 × 30。',120,'mm/s'],
 [17,'参数计算','无外推力、静摩擦系数 0.5，临界倾角？','列沿斜面平衡方程。','tan θ = 0.5，θ ≈ 26.565°。',atan(.5)/D,'°'],
 [19,'简答','升角正好等于摩擦角时应如何判断？','计算下降力矩。','等号是临界情形，不能作为带裕量的自锁设计。'],
 [20,'参数计算','两级效率分别为 90% 和 80%，总效率为多少？','把第一级输出作为第二级输入。','0.9 × 0.8 = 0.72。',72,'%'],
 [21,'参数计算','转速增加到原来的 2 倍，离心力增至多少倍？','假设质径积不变。','离心力正比于角速度的平方。',4,''],
 [22,'简答','两个相反的等大不平衡量在不同平面能否直接抵消？','区分合力与力偶。','合力为零，力偶不为零，还需要校正轴向一阶矩。'],
 [25,'参数计算','从动惯量 4 kg·m²、速比 n₂/n₁ = 0.5，折算惯量？','使折算前后动能相同。','4 × 0.5² = 1。',1,'kg·m²'],
 [27,'参数计算','最大盈亏功 20 J，平均角速度 20 rad/s，允许波动 0.05，所需总惯量？','用极值平均速度。','20 / (0.05 × 20²) = 1。',1,'kg·m²'],
 [29,'参数计算','对心滑块的曲柄长 45 mm，连杆足够长，行程是多少？','比较伸直与折叠两处。','行程是 2 倍曲柄长度。',90,'mm'],
 [30,'机构识别','严格满足杆长条件时，固定最短杆得到什么机构？','观察相邻两杆能否整转。','两连架杆均能整转，是双曲柄机构。'],
 [31,'错误诊断','四根杆长为 20、30、40、110 mm，为什么不能判断它是普通双摇杆？','先判装配。','110 大于其余三杆之和 90，无法闭合。'],
 [32,'参数计算','工作段为 210°，求急回时间比。','回程角为 150°。','210 / 150 = 1.4。',1.4,''],
 [33,'参数计算','传动角 67°，求压力角。','理想二力杆且采用锐角约定。','90° − 67°。',23,'°'],
 [35,'反向设计','在模型中找一组最小传动角不小于 30° 的整转曲柄摇杆尺寸。','从模型 28 开始调参。','检查最短杆、闭环和整周扫描的最小传动角。'],
 [36,'作图','画出滚子从动件的理论轮廓与实际轮廓。','从反转后的滚子中心轨迹出发。','沿理论轮廓内法向偏移滚子半径，并检查曲率和尖点。'],
 [37,'参数计算','保持运动规律，凸轮转速加倍，峰值加速度变为多少倍？','对相位函数作两次时间求导。','加速度正比于角速度平方。',4,''],
 [39,'反向设计','设计升程 30 mm、最大压力角不超过 30° 且无尖点风险的凸轮。','增大基圆或延长推程。','须同时检查升程、压力角、曲率和分段连续性。'],
 [40,'参数计算','基圆半径 40 mm，展开 1.5 rad，绳长？','展开长度即基圆弧长。','40 × 1.5 = 60。',60,'mm'],
 [41,'参数计算','模数 2 mm、齿数 20 与 40，标准中心距？','分度圆半径相加。','2 × (20 + 40) / 2。',60,'mm'],
 [42,'简答','正变位为什么能减小小齿轮的根切风险？','想象齿条刀具远离毛坯中心。','刀具切入深度减小，齿根附近被再次切除的材料减少。'],
 [44,'参数计算','双头蜗杆驱动 40 齿蜗轮，速比绝对值？','蜗杆每转一圈走两个齿。','40 / 2 = 20。',20,''],
 [45,'错误诊断','加惰轮后速比大小为何没有改变？','写出两对外啮合比。','惰轮齿数在连乘中约去，只改变转向。'],
 [46,'参数计算','太阳轮 20 齿、内圈 60 齿固定，太阳轮转速 120 rpm，求架速。','各轮减去行星架速度。','20(120 − nH) − 60 nH = 0。',30,'rpm'],
 [48,'参数计算','刚轮 202 齿固定，柔轮 200 齿，波发生器正转一圈，柔轮转几圈？','注意少齿侧的方向。','−2 / 200 = −0.01。',-.01,'圈'],
 [49,'参数计算','四槽外槽轮每次分度多少？','一周均分成四段。','360° ÷ 4。',90,'°'],
 [50,'反向设计','布置执行件相位，消除送料与夹紧的重叠且保持每段至少 45°。','检查跨周期边界。','确认所有互斥动作均不重叠，再单独验证实体碰撞。']
].map(([model,type,title,hint,answer,value,unit])=>({model,type,title,hint,answer,value,unit}));
const conversion={'mm':{mm:1,cm:10,m:1000},'mm/s':{'mm/s':1,'cm/s':10,'m/s':1000},'rpm':{rpm:1,'rad/s':30/PI},'°':{'°':1,rad:1/D},'%':{'%':1,'小数':100}};
function quizPage(start){
 let i=clamp(floor(start),0,questions.length-1),phase='全部',group=0,kind=0;
 const types=['全部题型',...new Set(questions.map(v=>v.type))];
 page.innerHTML=`<div class="stack"><div class="between wrap"><h1>练习中心</h1>${btn('grades','课程成绩试算','ClipboardList')}</div>
 <div class="wrap"><select id="quizGroup" aria-label="按章节">${opts(['全部章节',...labAbbr])}</select><select id="quizKind" aria-label="题型">${opts(types)}</select><select id="exam" aria-label="训练范围">${opts(['全部','阶段练习','期末复习'])}</select><span id="count"></span></div>
 <div class="pair"><div id="items" class="box" style="max-height:68vh;overflow:auto"></div><section class="box" id="question"></section></div></div>`;
 function render(){
 const ids=questions.map((q,j)=>j).filter(j=>{
 const e=questions[j],g=models[e.model].group;
 return (!group||g===group-1)&&(!kind||e.type===types[kind])&&(phase!=='阶段练习'||[0,1,5,6].includes(g))
 });
 $('count').textContent=ids.length+' 道题';
 if(!ids.includes(i))i=ids[0];
 $('items').innerHTML=ids.map(j=>btn('chooseQ:'+j,pad(j+1)+'　'+questions[j].title,'',j===i?'active':'quiet','style="white-space:normal;text-align:left;justify-content:flex-start;padding:12px;flex:none"')).join('');
 if(!ids.length){$('question').innerHTML='<p>没有符合当前筛选条件的题目。</p>';return}
 const q=questions[i],auto=num(q.value),units=Object.keys(conversion[q.unit]||{[q.unit]:1}),d=load('answer'+i,{});
 $('question').innerHTML=`<div class="between"><span class="pill">${q.type}</span>${navlink('m'+q.model,'模型 '+pad(q.model)+' · '+titles[q.model],'ArrowUpRight')}</div>
 <h2>${q.title}</h2><div class="preview dots">${mini(q.model)}</div>
 ${auto?`<div class="row"><input id="response" type="number" placeholder="输入数值"><select id="quantity" aria-label="单位">${opts(units)}</select></div><small>容差 ±1% 或 0.0001，取较大值</small>`:'<textarea id="response" placeholder="写下推导、思路与判断，作图可在联动模型中操作。"></textarea>'}
 <div class="wrap">${btn('judgeQ',auto?'判断答案':q.type==='反向设计'?'核对最近方案':'保存作答','Check','primary')}${btn('hintQ','提示','Lightbulb')}${prefs.hide?'':btn('showQ','参考解','Eye')}</div><div id="feedback"></div>`;
 $('response').value=d.input??'';if(auto)$('quantity').value=d.unit||0;
 action.hintQ=()=>$('feedback').textContent=q.hint;
 action.showQ=()=>{if(!prefs.hide)$('feedback').innerHTML='<div class="answer">'+q.hint+' '+q.answer+'</div>'};
 action.judgeQ=()=>{
 const a=$('response').value;let ok=null,msg='已保存，开放题需教师复核。';
 if(auto){
 if(!a.trim())return notify('请输入数值');let actual=+a*(conversion[q.unit]?.[units[$('quantity').value]]??1);ok=abs(actual-q.value)<=max(.0001,abs(q.value)*.01);msg=ok?'正确 · 在允许误差内':'请核对单位与方向，再试一次。'
 }else if(q.type==='反向设计'){
 const id=q.model===35?28:q.model,v=load('saved'+id);
 if(!v)return notify('请先在模型 '+pad(id)+' 中完成一次设计');
 const r=read(models[id],v.p,v.u);ok=id===28?r.bundle.q.full&&r.bundle.q.type==='曲柄摇杆'&&r.bundle.scan.minG>=30:id===39?v.p.h===30&&r.profile.maxA<=30&&!r.profile.bad.length&&v.p.law!==0:r.data['冲突段数']===0&&machineRows(v.p).every(a=>a[2]>=45);
 msg=ok?'方案满足所列数值约束，设计说明由教师复核。':'最近的模型 '+pad(id)+' 方案还未满足全部约束。'
 }
 save('answer'+i,{input:a,unit:$('quantity')?.value,ok});$('feedback').textContent=msg
 }
 }
 action.chooseQ=j=>{i=+j;render();if(innerWidth<680)$('question').scrollIntoView()};
 $('quizGroup').onchange=e=>{group=+e.target.value;render()};$('quizKind').onchange=e=>{kind=+e.target.value;render()};$('exam').onchange=e=>{phase=e.target.selectedOptions[0].textContent;render()};
 action.grades=()=>{
 let v=load('grades',{});modal('课程成绩试算',`<p>手填百分制成绩，权重总和需为 100%。只保存在当前浏览器。</p>${['作业','阶段考试','实验','专题研究','期末'].map((k,j)=>`<div class="pair">${inputBox('w'+j,k+'权重 %',[10,20,10,10,50][j],'number')+inputBox('v'+j,'成绩','','number')}</div>`).join('')}<div id="grade"></div>${btn('calcGrade','计算加权成绩','Check','primary')}`);
 persistForm(v,()=>save('grades',v),$('modal'));
 action.calcGrade=()=>{let w=seq(5,j=>+v['w'+j]),a=seq(5,j=>v['v'+j]);$('grade').textContent=abs(w.reduce((a,b)=>a+b)-100)>1e-6||w.some(x=>x<0)||a.some(x=>x===''||+x>100||+x<0)?'请核对权重与成绩，未评分项不能按零分处理。':'总评 '+fmt(w.reduce((n,b,i)=>n+b*a[i]/100,0))}
 };render()
}

'use strict';
const experiments=['平面机构运动简图测绘','机械动力参数测定','平面连杆机构设计与特性分析'];
function expCards(q=''){return experiments.map((n,i)=>n.includes(q)?navlink('exp'+(i+1),'<span class="blue">实验 '+(i+1)+' · 2 学时</span><h3>'+n+' '+ic('ArrowRight')+'</h3>','','box'):'').join('')}
function labHome(){page.innerHTML='<div class="stack"><div class="between wrap"><h1>课程实验</h1>'+navlink('lab11','实验室 11 · 3D 机械结构','Boxes','btn')+'</div><p>按实验记录预测、仿真和实测，最终导出报告。仿真数据不能替代实物测量。</p><div class="triple">'+expCards()+'</div></div>'}


// Course notebooks are local to this origin. Only an explicit download includes student work.
function inputBox(k,title,d='',type='text',long=false){
 return `<label>${title}${long?`<textarea data-field="${k}" rows="3" placeholder="${esc(d)}"></textarea>`:`<input data-field="${k}" type="${type}" value="${esc(d)}" ${type==='number'?'step="any"':''}>`}</label>`
}
function formSelect(k,title,options){return `<label>${title}<select data-field="${k}">${opts(options)}</select></label>`}
function persistForm(state,store,el=page){
 all('[data-field]',el).forEach(x=>{
  const k=x.dataset.field;
  if(k in state)x.value=state[k];else state[k]=x.value;
  x.oninput=()=>{state[k]=x.value;store()}
 })
}
function seriesPlot(series,label,units='',height=222){
 const sets=series.flatMap(s=>s.points).filter(a=>a.every(num));if(!sets.length)return '<p>等待有效数据</p>';
 const x=sets.map(v=>v[0]),y=sets.map(v=>v[1]),L=min(...x),H=max(...x),lo=min(...y),hi=max(...y);
 const X=v=>74+(v-L)*574/(H-L||1),Y=v=>46+(v-lo)*(height-100)/(hi-lo||1);
 let graph=seq(4,(_,u)=>{let y=lo+u*(hi-lo);return line([74,Y(y)],[648,Y(y)],'#dce5f1',1)+T([66,Y(y)],fmt(y),I,14,'end')}).join('');
 graph+=seq(5,(_,u)=>T([74+574*u,23],fmt(L+u*(H-L)),I,14)).join('');
 series.forEach(({points,name},j)=>{
 let pts=[];const flush=()=>{if(pts.length>1)graph+=poly(pts,palette[j%6],2.6);if(pts.length===1)graph+=C(pts[0],4,palette[j%6]);pts=[]};
 points.forEach(([x,y])=>{if(num(x)&&num(y))pts.push([X(x),Y(y)]);else flush()});flush()
 });
 return `<div><div class="wrap fine"><b>${esc(label)}</b>${series.map(({name},j)=>`<span style="color:${palette[j%6]}">● ${esc(name)}</span>`).join('')}<small>${esc(units)}</small></div><svg class="figure" viewBox="0 0 700 ${height}" role="img" aria-label="${esc(label)}"><g transform="translate(0 ${height}) scale(1 -1)">${graph}</g></svg></div>`
}
function inlineDrawing(s){return `<svg class="figure dots" role="img" aria-label="实验简图" viewBox="0 0 720 400">${frame(s)}</svg>`}
function parseCSV(str,size){
 const lines=str.trim().replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());
 guard(lines.length>1&&lines.length<=10001,'数据应包含至少两条记录，最多 10000 条');
 const rows=lines.map(l=>l.split(/[,，\t]/).map(x=>x.trim().replace(/^"|"$/g,'')));
 if(!num(Number(rows[0][0])))rows.shift();
 guard(rows.length>=2&&rows.every(r=>r.length>=size&&r.slice(0,size).every(x=>x!==''&&num(+x))),'列数、缺失值或数据类型有误');
 const a=rows.map(r=>r.slice(0,size).map(Number));guard(a.every((r,i)=>i===0||r[0]>a[i-1][0]),'首列须严格递增');return a
}
function experiment(i){
 const key='exp'+i,s=load(key,{}),store=()=>save(key,s);
 const ids=[[2,7],[24,27],[28,35]][i-1];
 page.innerHTML=`<div class="stack"><div class="wrap between"><div><div class="crumb">${navlink('labs','课程实验')}　/　实验 ${i}　·　2 学时</div><h1>${experiments[i-1]}</h1></div>
 <div class="wrap">${btn('blank','空白表','FileText')}${btn('loadReport','恢复记录','Upload')}${btn('report','导出报告','Download','primary')}</div></div>
 <section class="box"><div class="wrap"><b>关联模型</b>${seq(ids[1]-ids[0]+1,j=>navlink('m'+(ids[0]+j),pad(ids[0]+j)+' '+titles[ids[0]+j],'','btn sm')).join('')}</div>
 <details id="studentDetails"><summary>实验准备与预测　<span class="muted">展开填写姓名、日期、预测与计划</span></summary><div class="pair" style="margin-top:12px">${inputBox('student','姓名与小组')+inputBox('date','实验日期','','date')+inputBox('forecast','研究问题与预测','','text',true)+inputBox('plan','固定条件与自变量','','text',true)}</div></details></section>
 <div id="experiment" class="stack"></div>
 <section class="box">${head('NotebookPen','分析与结论')}<div class="pair">${['理论与计算过程','实测值、仪器与数据来源','误差原因与修正','结论、适用范围与改进'].map((x,j)=>inputBox('note'+j,x,'未测量时留空','text',true)).join('')}</div>
 <div class="between"><small>自动保存在本机。提交前请核对数据来源与单位，报告由教师复核。</small>${btn('report','导出报告','Download','primary')}</div></section></div>`;
 if(i===1)survey(s,store);if(i===2)measure(s,store);if(i===3)linkExperiment(s,store);
 persistForm(s,store);store();if($('studentDetails'))$('studentDetails').open=window.innerWidth>850;
 action.report=()=>reportDialog(key,experiments[i-1],s);
 action.loadReport=()=>restoreDoc(key);
 action.blank=()=>{
 const labels=['问题与预测','固定条件与变量','版本、单位、来源','理论结果','仿真结果','实测结果','误差与原因','结论与适用范围'];
 const rows=[['记录项','基准组','修改组','观察与解释'],...labels.map(x=>[x,'','',''])];
 modal('空白记录表',table(rows[0],rows.slice(1))+btn('blankFile','下载空白 CSV','Download')+btn('blankPrint','打印空白表','Printer'),true);
 action.blankFile=()=>download('空白表.csv',csvText(rows),'text/csv');
 action.blankPrint=()=>{document.body.classList.add('printblank');window.print();document.body.classList.remove('printblank')}
 }
}
function reportDialog(key,title,s){
 modal('导出 · '+title,`<p>本次包含本页填写的身份信息、笔记、实验数据和结论。仅下载到本机，由你选择是否分享。</p><div class="wrap">${btn('reportPrint','打印或存为 PDF','Printer','primary')}${btn('reportFile','可恢复 JSON','FileJson')}</div>`);
 action.reportPrint=()=>{action.close();printDoc()};
 action.reportFile=()=>download(title+'.json',JSON.stringify({version:1,type:key,title,data:s},null,2),'application/json')
}
function restoreDoc(k){
 filePick(v=>{
  guard(v?.type===k&&v.version===1&&v.data&&typeof v.data==='object'&&!Array.isArray(v.data),'文件与当前工作区不匹配');
  const old=load(k,{}),data=v.data;guard(!Object.hasOwn(data,'__proto__')&&!Object.hasOwn(data,'constructor'),'文件内容无效');
  for(const f in data)if(f in old&&old[f]!=null)guard(typeof data[f]===typeof old[f],'字段类型错误');
  if(k==='project'){
    guard(Array.isArray(data.plans)&&data.plans.length<=50&&Array.isArray(data.files)&&data.files.every(x=>typeof x.name==='string'&&typeof x.text==='string'),'项目格式无效');
    if(data.external)guard(Array.isArray(data.external.data)&&data.external.data.length>=2&&data.external.data.every((row,i,rows)=>Array.isArray(row)&&row.length===2&&row.every(num)&&(!i||row[0]>rows[i-1][0])),'对比曲线格式无效')
  }
  if(k==='exp1')guard(Number.isInteger(data.seed)&&Array.isArray(data.edges)&&data.edges.every(e=>typeof e==='string'&&/^[1234]{2}$/.test(e)),'测绘数据无效');
  if(k==='exp2'&&data.runs)guard(Array.isArray(data.runs)&&data.runs.every(run=>Array.isArray(run)&&run.length>=2&&run.every((v,i)=>v.length===4&&v.every(num)&&(!i||v[0]>run[i-1][0]))),'采样数据无效');
  if(k==='exp3')guard(Array.isArray(data.rows)&&data.rows.every(a=>Array.isArray(a)&&a.length===13),'记录表格式无效');
  if(k==='project')for(const draft of data.plans||[]){let m=models[draft.model_id];guard(m&&Number.isInteger(draft.model_id)&&num(draft.u)&&draft.u>=0&&draft.u<=1,'方案无效');validate(m,draft.p);guard(!read(m,draft.p,draft.u).error,'方案不可解')}
  try{save(k,data);go(false);notify('已恢复本地工作区')}catch(e){save(k,old);go(false);throw e}
 })
}
function survey(s,store){
 const el=$('experiment');s.seed??=floor(Math.random()*100);s.edges??=[];s.answer??=false;s.fixed??=3;
 el.innerHTML=`<section class="box"><div class="between">${head('Ruler','从实体测绘简图')}<div class="wrap">${btn('random','换一个样本','RefreshCw')}${btn('answer','显示 / 隐藏示范','Eye')}</div></div>
 <div class="pair"><div class="stack"><div id="map"></div><p id="measureText">依次点选两个销轴，测量长度、方向角并添加简图线段。再次连线可撤销该段。</p><div class="wrap">${btn('style','更换外形')}${btn('clearSketch','重绘','Undo2')}${btn('verifySketch','检查简图','Check','primary')}</div><div id="result" role="status"></div></div>
 <div class="stack"><div class="pair">${inputBox('frame','机架两端编号')+inputBox('driver','原动件两端编号')+inputBox('links','活动构件数','','number')+inputBox('low','低副数','','number')+inputBox('f','自由度','','number')+inputBox('driveCount','输入数','','number')}</div>
 ${inputBox('path','运动传递路径与约束','','text',true)+inputBox('sketch','编号、连接、运动副与尺寸记录','','text',true)}</div></div></section>`;
 let first=null,pts,physical;
 function render(){
  const angle=(38+s.seed%79)*D,f=fourState({a:36+s.seed%10,b:132+s.seed%15,c:88,d:166},angle/TAU);
  physical=[f.s.origin,f.s.b1,f.s.c1,f.s.end];
  const i=s.fixed,j=(i+1)%4,alpha=ang(S(physical[i],physical[j]));
  physical=physical.map(z=>rot(S(z,physical[j]),-alpha));
  let map=fit(physical,mid,435,222),v=physical.map(map);pts=v;
  let graph=base(v[i])+base(v[j])+v.map((x,i)=>bar(x,v[(i+1)%4],s.alt?palette[i]:F,s.alt?17:33)).join('');
  if(!prefs.hide&&s.answer)graph+=shape(v,G,'none',4);
  graph+=s.edges.map(k=>line(v[k[0]-1],v[k[1]-1],B,5,'7 4')).join('');
  graph+=v.map((x,i)=>`<g style="cursor:pointer" data-act="pickNode:${i}">${pin(x,16)+C(x,30,'transparent','transparent')+(!prefs.hide&&s.answer?tag(x,'ABCD'[i]+' · '+(i+1),[0,38]):T(A(x,[0,35]),i+1))+ (first===i?C(x,23,'none',O,4):'')}</g>`).join('');
  graph+=dimension([140,29],[140+map.k*50,29],'50 mm');
  $('map').innerHTML=inlineDrawing(graph)+(s.answer&&!prefs.hide?'<p>固定 '+(i+1)+(j+1)+'，共 3 个活动件、4 个转动副，F = 9 − 8 = 1。</p>':'');
  store()
 }
 action.pickNode=n=>{let j=+n;if(first===null)first=j;else if(first!==j){
   let k=[first+1,j+1].sort().join(''),d=S(physical[j],physical[first]);
   s.edges=s.edges.includes(k)?s.edges.filter(x=>x!==k):[...s.edges,k];
   $('measureText').textContent=(first+1)+' → '+(j+1)+'　'+fmt(len(d))+' mm　'+fmt(ang(d)/D)+'°　终点 ('+physical[j].map(x=>fmt(x)).join(', ')+') mm';first=null
  }else first=null;render()};
 action.style=()=>{s.alt=!s.alt;render()};action.swapFrame=()=>{s.fixed=(s.fixed+1)%4;first=null;s.edges=[];$('result').textContent='机架已更换，请重新绘制并判断。';render()};action.clearSketch=()=>{first=null;s.edges=[];render()};action.random=()=>{s.seed=mod(s.seed+37,100);s.answer=false;action.clearSketch()};
 action.answer=()=>{if(prefs.hide)return notify('课堂已隐藏答案');s.answer=!s.answer;render()};
 action.verifySketch=()=>{
  const endpoints=i=>[mod(i,4)+1,mod(i+1,4)+1].sort().join('');
  let pass=s.edges.slice().sort().join()==='12,14,23,34'&&Array.from(s.frame).sort().join('')===endpoints(s.fixed)&&[endpoints(s.fixed+1),endpoints(s.fixed-1)].includes(Array.from(s.driver).sort().join(''))&&+s.links===3&&+s.low===4&&+s.f===1&&+s.driveCount===1;
  $('result').textContent=pass?'拓扑与计数一致。指定原动件需在可达范围内输入。':'请检查四条连接、机架、原动件、低副和独立输入计数。';s.verdict=$('result').textContent;store()
 };
 render()
}
function measure(s,store){
 const el=$('experiment');
 el.innerHTML=`<section class="box">${head('Gauge','转速采样与惯量反算')}
 <div class="triple">${[['subject','被测对象','转轴与飞轮'],['device','仪器','转矩与转速传感器'],['limit','量程 rpm',500],['interval','采样间隔 s',.1],['repeat','重复次数',3],['seed','噪声种子',37],['noise','噪声幅值 rpm',0],['torque','驱动力矩 N·m',10],['resist','阻力矩 N·m',4],['inertia','参考惯量 kg·m²',2],['initial','初始转速 rpm',30],['assume','假设','等效惯量恒定']].map(([k,l,v])=>inputBox(k,l,v,num(v)?'number':'text')).join('')}</div>
 <div class="wrap">${btn('simMeasure','生成仿真采样','Activity','primary')}${btn('rawImport','仪器 CSV','Upload')}${btn('handMeasure','使用手工记录','Pencil')}${btn('saveData','导出采样','Download')}</div>
 <details><summary>手工测量与导入格式</summary>${inputBox('hand','每行依次填写 t(s), n(rpm), T驱(N·m), T阻(N·m)，可带表头','0,30,10,4\\n0.2,35.73,10,4','text',true)}</details>
 <div class="stack" id="measurements"></div></section>`;
 const headRow=['组别','来源','t (s)','原始 rpm','平滑 rpm','驱动 N·m','阻力 N·m','α rad/s²','估计 kg·m²','参考 kg·m²','绝对误差'];
 function display(){
  if(!s.runs?.length)return;
  const result=[],estimates=[];
  s.runs.forEach((a,j)=>{
   const avg=a.map(([t,n],i)=>!i||i===a.length-1?n:(a[i-1][1]+n+a[i+1][1])/3);
   let sum=0,n=0;
   a.forEach(([t,v,td,tr],i)=>{
    let l=max(0,i-1),r=min(a.length-1,i+1);
    let alpha=(avg[r]-avg[l])*RPM/(a[r][0]-a[l][0]),J=abs(alpha)<.01?null:(td-tr)/alpha;
    if(num(J)&&J>0){sum+=J;n++}
    result.push([j+1,s.source,t,v,avg[i],td,tr,alpha,J,s.ref??'',num(J)&&s.ref!=null?abs(J-s.ref):null])
   });if(n)estimates.push(sum/n)
  });
  const m=estimates.reduce((a,b)=>a+b,0)/(estimates.length||1),sd=sqrt(estimates.reduce((a,b)=>a+(b-m)**2,0)/max(1,estimates.length-1));
  const text=estimates.length?'各组有效估计均值 '+fmt(m,4)+' kg·m²，组间样本标准差 '+(estimates.length>1?fmt(sd,4):'需重复采样'):'角加速度过小或无正惯量解，无法可靠反推';
  $('measurements').innerHTML=`<div class="formula">J = (T驱 − T阻) / α　·　${text}</div><p>${esc(s.source)} · 首组信号采用三点平滑和中心差分，端点单侧差分。|α| 小于 0.01 时留空，非正估计不纳入统计。阻力估计会改变分子，微分会放大噪声。</p>${seriesPlot(['原始','平滑'].map((name,i)=>({name,points:result.filter(v=>v[0]===1).map(r=>[r[2],r[3+i]])})),'转速 / rpm','时间 s')}${table(headRow,result)}`;
  action.saveData=()=>download('动力学采样.csv',csvText([headRow,...result]),'text/csv');store()
 }
 action.simMeasure=()=>{
  const dt=+s.interval,k=+s.repeat,J=+s.inertia;
  if(!(dt>=.01&&dt<=1&&J>0&&k>=1&&k<=12&&Number.isInteger(k)&&+s.limit>0))return notify('请检查间隔 0.01–1 s、正惯量、量程及 1–12 组重复测量');
  let seed=+s.seed>>>0;const noise=()=>{seed=(1664525*seed+1013904223)>>>0;return (seed/2147483648-1)*Number(s.noise)};
  const rows=seq(k,()=>seq(floor(4/dt)+1,i=>[i*dt,+s.initial+(s.torque-s.resist)*i*dt/J/RPM+noise(),+s.torque,+s.resist]));
  if(rows.some(a=>a.some(v=>abs(v[1])>+s.limit)))return notify('信号超量程，请调整实验条件或量程');
  s.source='仿真';s.runs=rows;s.ref=J;display()
 };
 function use(data,src){let a=parseCSV(data,4);s.runs=[a];s.ref=+s.inertia>0?+s.inertia:null;s.source=src;display()}
 action.rawImport=()=>filePick(data=>use(data,'仪器导入'),'.csv');action.handMeasure=()=>{try{use(s.hand,'手工测量')}catch(e){notify(e.message)}};action.saveData=()=>notify('请先采样');display()
}
function linkExperiment(s,store){
 const el=$('experiment');
 el.innerHTML=`<section class="box">${head('Orbit','固定不同杆件，比较运动特性')}
 <div class="four">${[20,40,60,50].map((v,i)=>inputBox('abcd'[i],'杆 '+(i+1)+' / mm',v,'number')).join('')}</div>
 <div class="triple">${formSelect('base','固定杆',['1 · AB','2 · BC','3 · CD','4 · DA'])+formSelect('branch','装配',['开式','交叉'])+formSelect('drive','原动件',['顺序相邻杆','反向相邻杆'])+inputBox('rpm','转速 rpm',12,'number')+inputBox('prediction','本组预测')+inputBox('observed','本组实测与单位')}</div>
 <div class="wrap">${btn('trial','搭建并验证','Play','primary')+btn('trialSave','保存本组','Save')+btn('trialCsv','导出对照','Download')+navlink('m34','观察死点与力臂','ArrowUpRight','btn')}</div>
 <div id="linkAnalysis"></div><div id="trialRows"></div></section>`;
 const header=['固定杆','主动杆','装配','类型','整转','摆角 °','最小 γ °','输入角 °','极位角 °','往返 s','预测','实测','杆长 mm'];
 s.rows??=[];
 const showRows=()=>{$('trialRows').innerHTML=table(header,s.rows);store()};
 function trial(){
  try{
   let p={a:+s.a,b:+s.b,c:+s.c,d:+s.d,base:+s.base,drive:+s.drive,branch:+s.branch,rpm:+s.rpm};
   guard([p.a,p.b,p.c,p.d,p.rpm].every(n=>n>0&&n<=500),'尺寸与转速应在 0–500 之间');
   const f=fourState(p,.18),{q,scan}=f,crank=q.type==='曲柄摇杆'&&q.full,
    [j,k]=scan.ext,time=mod(k.t-j.t)/TAU*60/p.rpm;
   let row=[p.base+1,q.order[0]+1,p.branch?'交叉':'开式',q.type,q.full?'是':'否',scan.swing>350?'不适用':scan.swing,scan.minG,scan.minT,crank?[j,k].map(v=>fmt(v.t/D)).join(' / '):'—',crank?fmt(time,4)+' / '+fmt(60/p.rpm-time,4):'—',s.prediction,s.observed,[p.a,p.b,p.c,p.d].join('/')];
   $('linkAnalysis').innerHTML=table(header,[row])+'<div class="pair"><div>'+inlineDrawing(drawLink(f))+'</div>'+seriesPlot([{name:'仿真',points:seq(181,(_,u)=>{let r=read(models[28],p,u);return [u*360,r.data['输出角 °']]})}],'输出角 / °','区间相位 °')+'</div>';return row
  }catch(e){$('linkAnalysis').textContent=e.message}
 }
 action.trial=trial;action.trialSave=()=>{let row=trial();if(row){s.rows.push(row);showRows()}};
 action.trialCsv=()=>download('连杆对照.csv',csvText([header,...s.rows]),'text/csv');showRows();
 if(s.a)trial()
}

const researchTopics=[['指定摆角的雨刷',28],['带停歇的分度装置',49],['规定升程的凸轮',36],['指定转速的减速器',46],['包装机动作协调',50]];
function projectPage(){
 const key='project',s=load(key,{plans:[],files:[]}),store=()=>save(key,s);
 const last=load('last',28);
 page.innerHTML=`<div class="stack">
 <div class="between wrap"><div><div class="crumb">单元 16　/　机械系统运动方案设计</div><h1>专题研究工作区</h1></div><div class="wrap">${btn('restoreProject','导入项目','Upload')+btn('report','导出报告与项目','Download','primary')}</div></div>
 <section class="box">${head('Target','需求与约束')}<div class="wrap">${researchTopics.map(([t,id],i)=>btn('topic:'+i,t,'','sm')).join('')}</div>
 <div class="triple">${['课题','输入条件','输出目标','工作周期','尺寸与精度','约束和评价指标'].map((v,i)=>inputBox('req'+i,v)).join('')}</div>
 <div class="pair">${['功能分解与机构组合','运动简图与自由度说明','坐标系、符号与假设','数学模型与失效条件'].map((v,i)=>inputBox('theory'+i,v,'','text',true)).join('')}</div>
 </section>
 <section class="box">${head('Split','方案与曲线对照')}<div class="wrap"><select id="planModel" aria-label="采集模型">${opts(titles.slice(1).map((n,i)=>pad(i+1)+' '+n),last-1)}</select>${btn('openPlan','打开调参','ArrowUpRight')}${btn('collect','收录最近一次构型','Plus','primary')}${btn('addPlan','导入参数','Upload')}</div>
 <p>在模型页调参后返回，收录当前构型。再次改参、收录，即可比较两组。数据保存在本机，可导出完整项目。</p>
 <div id="plans" class="pair"></div>
 <div id="comparison" class="stack"></div></section>
 <section class="box">${head('FileText','独立计算与验证')}
 <p>以方案 A 的相位为横轴，导入两列 CSV。第一列为递增周期相位 0–360°，第二列与选中量单位一致。只在重合区间线性插值，零参考值按绝对误差判断。</p>
 <div class="wrap">${btn('example','下载 Python 示例','Download')+btn('sample','下载测试数值','Download')+btn('importResults','导入程序结果','Upload')+btn('code','保留源程序','FileText')}</div>
 <div id="fileNote"></div>
 <div class="pair">${['手算与参考值','程序与仿真偏差','模型简化、计算与测量误差','版本、人员与分工','报告摘要与结论','答辩提纲与后续改进'].map((t,i)=>inputBox('paper'+i,t,'','text',true)).join('')}</div>
 <small>教师复核建议　数学模型、程序正确性、结果表达、报告规范、协作分工。答辩依次说明需求、方案取舍、运动验证和适用边界。</small></section>
 </div>`;
 persistForm(s,store);
 const model=$('planModel');model.value=last-1;
 function refresh(){
  $('plans').innerHTML=s.plans.map((v,i)=>{
   const m=models[v.model_id],r=read(m,v.p,v.u);guard(!r.error,'构型不可用');
   return `<div><div class="between"><strong>${String.fromCharCode(65+i)}　${m.name}</strong><div class="row tight">${btn('primaryPlan:'+i,'移至 A','','sm')}${tool('dropPlan:'+i,'移除此方案','Trash2')}</div></div>${inlineDrawing(r.draw())}<small>${m.fields.map(f=>esc(f.label+' '+(f.items?.[v.p[f.k]]??v.p[f.k])+(f.unit||''))).join('　')}</small></div>`
  }).join('')||'<div class="formula">选择模型并收录你的第一份方案。</div>';
  const a=s.plans[0],b=s.plans[1];$('comparison').innerHTML='';
  if(a){
   const m=models[a.model_id],r=read(m,a.p,a.u),channels=Object.keys(r.data).filter(k=>num(r.data[k]));
   if(!channels.includes(s.metric))s.metric=channels[0];
   const wrap=$('comparison');wrap.innerHTML='<div class="wrap"><label>纵轴　<select id="compKey">'+opts(channels,channels.indexOf(s.metric))+'</select></label><small>同模型、相同周期相位比较 · 横轴 °</small></div><div id="plotOut"></div>';
   $('compKey').onchange=e=>{s.metric=channels[+e.target.value];refresh()};
   const sets=s.plans.filter(x=>x.model_id===a.model_id).map((x,i)=>({name:'仿真 '+String.fromCharCode(65+i),points:seq(181,(_,u)=>[u*360,read(m,x.p,u).data[s.metric]])}));
   const raw=s.external;
   let msg=b&&b.model_id!==a.model_id?'异类机构只展示方案，曲线仅叠加同一模型。':'';
   if(raw&&raw.metric===s.metric&&raw.id===a.model_id){
    let err=[],j=1;
    for(let [x,y] of sets[0].points){
     if(!num(y)||x<raw.data[0][0]||x>raw.data.at(-1)[0])continue;
     while(raw.data[j][0]<x)j++;
     const [p,q]=raw.data[j-1],[i,k]=raw.data[j];err.push(abs(q+(x-p)/(i-p)*(k-q)-y))
    }
    if(err.length)msg+=' 程序与 A 有效对齐 '+err.length+' 点，最大绝对误差 '+fmt(max(...err),6)+'，均方根 '+fmt(sqrt(err.reduce((a,b)=>a+b*b,0)/err.length),6);
    sets.push({name:'独立程序',points:raw.data})
   }
   $('plotOut').innerHTML=seriesPlot(sets,s.metric,'周期相位 °',258)+'<p>'+esc(msg)+'</p>'
  }
  $('fileNote').textContent=(s.files||[]).map(v=>v.name+' · '+v.text.length+' 字符').join(' / ');
  store()
 }
 const add=v=>{const m=models[v.model_id];guard(m&&Number.isInteger(v.model_id)&&v.model_version==='1.0'&&num(v.u)&&v.u>=0&&v.u<=1,'版本或位置不符');const p=validate(m,v.p);guard(!read(m,p,v.u).error,'无效方案');s.plans.push({p,u:v.u,model_id:m.id,model_version:'1.0',source:'simulation'});refresh()};
 Object.assign(action,{
  topic:i=>{let [name,id]=researchTopics[i];s.req0=name;page.querySelector('[data-field=req0]').value=name;model.value=id-1;store()},
  dropPlan:i=>{s.plans.splice(+i,1);refresh()},primaryPlan:i=>{s.plans.unshift(s.plans.splice(+i,1)[0]);refresh()},
  openPlan:()=>location.hash='m'+(+model.value+1),
  collect:()=>{let i=+model.value+1;add({model_id:i,model_version:'1.0',...load('saved'+i,{p:defaults(models[i]),u:.18})})},
  addPlan:()=>filePick(add),restoreProject:()=>restoreDoc(key),report:()=>reportDialog(key,'专题研究',s),
  code:()=>filePick((text,name)=>{s.files.push({name,text});refresh()},'.py,.m,.txt'),
  example:()=>download('verify.py',`# Python 3 · python verify.py sample.csv
# 输入两列：相位 (deg)，输出量（与方案相同的单位）
import csv, sys, math
with open(sys.argv[1], encoding='utf-8-sig') as f:
    data = list(csv.reader(f))[1:]
# 示例：对心曲柄滑块，a=45 mm, b=140 mm。独立编写本课题的方程。
def solve(angle):
    t = math.radians(angle)
    return 45 * math.cos(t) + math.sqrt(140**2 - (45 * math.sin(t))**2)
with open('result.csv', 'w', newline='') as out:
    writer = csv.writer(out)
    writer.writerow(['phase_deg','position_mm'])
    for deg, measured in data:
        estimate = solve(float(deg))
        print(deg, abs(estimate-float(measured)))
        writer.writerow([deg, estimate])
`),
  sample:()=>download('sample.csv',csvText([['phase_deg','position_mm'],...seq(181,(_,u)=>[u*360,slider(defaults(models[29]),u).data['位置 mm']])]),'text/csv'),
  importResults:()=>{if(!s.plans.length)return notify('先收录基准方案 A');filePick(text=>{const data=parseCSV(text,2);guard(data[0][0]>=0&&data.at(-1)[0]<=360,'角度范围应为 0–360°');s.external={metric:s.metric,id:s.plans[0].model_id,data};refresh()},'.csv')}
 });
 refresh()
}
function resourcePage(){
 const words=[['机架','Frame','固定参照','—'],['曲柄','Crank','θ 输入角','°'],['摇杆','Rocker','φ 输出角','°'],['瞬心','Instantaneous center','I','mm'],['转动副','Revolute pair','R','—'],['移动副','Prismatic pair','P','—'],['连杆','Coupler','l 长度','mm'],['自由度','Mobility','F','—'],['角速度','Angular velocity','ω = nπ/30','rad/s'],['角加速度','Angular acceleration','α','rad/s²'],['力矩','Torque','T','N·m'],['转动惯量','Moment of inertia','J','kg·m²'],['压力角','Pressure angle','α','°'],['传动角','Transmission angle','γ','°'],['模数','Module','m','mm'],['基圆','Base circle','rb','mm'],['重合度','Contact ratio','ε','—'],['行星架','Carrier','H','rpm'],['效率','Efficiency','η','%']];
 page.innerHTML=`<div class="stack"><h1>课程资源</h1>
 <section class="box">${head('History','从简单机械到自动化系统')}<div class="four">${[['古代','杠杆与轮轴','借助力臂改变所需输入力。',15],['工业化时期','蒸汽机与连杆','活塞往复运动与转轴转动相互转换。',29],['自动化生产','凸轮与分度','同一主轴协调推送、定位和停歇。',49],['现代制造','机器人与精密传动','将高速电机输出变成关节所需运动。',48]].map(([s,t,l,i])=>`<a href="#m${i}"><b class="blue">${s}</b>${mini(i)}<h3>${t}</h3><p>${l}</p></a>`).join('')}</div></section>
 <section class="box">${head('Boxes','机器人认知')}<div class="pair">
 <div class="preview dots" id="robot"></div>
 <div class="stack">${seg(['串联关节型','并联五杆','直角坐标型'],'robot')}<label>关节 / 横向位置<input type="range" id="joint" min="0" max="100" value="60"></label><label>肘角 / 纵向位置<input type="range" id="elbow" min="0" max="100" value="42"></label>
 <p id="robotData"></p><small>蓝色和绿色为机械本体，电机驱动关节，编码器反馈位置，控制器计算下一步指令。阴影表示几何可达区域，忽略关节限位和碰撞。</small></div>
 </div><p>工作空间描述末端能到达的位置。负载指允许携带的质量。定位精度看实际位置与目标的差异，重复定位精度看多次到达同一点的离散程度。</p></section>
 <div class="pair"><section class="box">${head('Orbit','典型机器与示教板')}${navlink('m2','点击构件，切换实体与简图','Boxes','btn')}${navlink('m50','包装机和冲压线的动作对照','ArrowRight','btn')}<p>送料把工件移入工位，夹紧后才可封合或冲压。对比不同执行头，调整退回和下一次送料之间的间隔。</p></section>
 <section class="box">${head('BookMarked','选讲专题')}${[16,21,25,46,48].map(i=>navlink('m'+i,pad(i)+'　'+titles[i]+' '+ic('ChevronRight'))).join('')}<p>平面惯性力平衡同时要求各质心惯性力的向量和、对参考点的总惯性矩得到控制。添加配重也会增加转动惯量。</p></section></div>
 <div class="pair"><section class="box">${head('BookOpen','中英文术语、符号与单位')}${table(['中文','English','符号','单位'],words)}<p>平面逆时针为正，内部角度用 rad。长度几何按 mm 计算，进入动力与功率公式前换算为 m。α 在加速度和齿轮章节中的含义不同。</p></section>
 <section class="box">${head('BookMarked','理论参考与计算边界')}${refs.map((v,i)=>refHTML(i)).join('')}<a href="https://www.harmonicdrive.net/_hd/content/documents/SHD-2UH-2SH_GearUnits.pdf" target="_blank" rel="noopener">Harmonic Drive · 谐波传动原理 ↗</a>
 <p>平台按理想刚体与教材简化模型说明运动。剖切、爆炸、切削和柔轮变形均为教学示意，不提供可制造性或安全校核。模型结论、设计报告与答辩由教师复核。</p></section></div></div>`;
 let mode=0;
 function plot(){
 const a=+$('joint').value/100,b=+$('elbow').value/100,o=[225,137];let z='',end;
 if(!mode){
 let l=ray(o,116,PI*(a-.15));end=ray(l,75,PI*(a+b-.75));
 z=C(o,191,B+'0f',F,1,'5 5')+C(o,47,W,F)+base(o)+bar(o,l,B)+bar(l,end,G)+pin(o)+pin(l)
 }else if(mode===1){
 const l=[205,90],r=[515,90];end=[315+90*a,176+108*b];
 z=C(l,302,B+'0b',F,1,'5 5')+C(r,302,G+'0b',F,1,'5 5');
 for(let [q,d] of [[l,1],[r,-1]]){let h=S(end,q),n=A(mix(q,end),K(unit(normal(h)),d*sqrt(151**2-dot(h,h)/4)));
 z+=base(q)+bar(q,n,B)+bar(n,end,G)+pin(q)+pin(n)}
 }else{
 end=[190+340*a,92+210*b];z=rect([360,197],340,210,'#e5f0ff',F)+bar([190,92],[530,92],B)+bar([end[0],92],[end[0],302],G)+rect(end,56,28,'#ffbc70',O)
 }
 $('robot').innerHTML=inlineDrawing(z+C(end,10,O,W)+tag(end,'P'));
 $('robotData').textContent=['开链 · 两转动副串联','闭链 · 两支链共同定位','两移动副沿正交轴定位'][mode]+' · P = ('+end.map(v=>fmt(v)).join(', ')+') mm'
 }
 action.robot=i=>{mode=+i;all('[data-act^="robot:"]').forEach((x,j)=>x.classList.toggle('active',mode===j));plot()};
 $('joint').oninput=$('elbow').oninput=plot;plot()
}

'use strict';
const refHTML=g=>`<a href="${refs[g][1]}" target="_blank" rel="noopener">参考 · ${refs[g][0]} ↗</a>`;
function snapshot(c){
 const {m,state:{p,u}}=c;
 return {version:1,model_id:m.id,model_version:'1.0',source:'simulation',p:{...p},units:Object.fromEntries(m.fields.map(v=>[v.k,v.unit||v.type])),u,initial_phase_deg:u*360,drive_rpm:p.rpm??null,branch:p.branch??null,solver:{samples:c.run.length,angles:'CCW',duration_s:duration(m,p)},seed:2026}
}
function exportImage(c,chart=false){
 const svg=$(chart?'chart':'drawing'),r=svg.getBoundingClientRect(),w=chart?r.width:720,h=chart?r.height:400,s=max(1,900/w),p=c.state.p;
 const items=c.m.fields.map(f=>f.label+' '+(f.items?f.items[p[f.k]]:p[f.k])+(f.unit||''));
 let lines=[],a='';
 for(let label of items){if(a&&a.length+String(label).length>55){lines.push(a);a=''}a+=label+'　';while(a.length>55){lines.push(a.slice(0,55));a=a.slice(55)}}if(a)lines.push(a);
 const v=c.metric,z=fmt(c.result.data[v]);
 let x=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*s+60}" height="${h*s+139+lines.length*24}" style="font-family:system-ui"><rect width="100%" height="100%" fill="white"/><text x="30" y="39" font-size="24" fill="#163254">${c.id} · ${c.m.name} · ${chart?'运动曲线':'机构简图'}</text>
 <text x="30" y="74" font-size="17" fill="#314e80">${esc(v)}　${z}　|　相位 ${fmt(c.state.u*360)}°　|　采样 ${fmt(c.state.u*duration(c.m,p),4)} s　|　${esc(legendFor(c.id).join(' / '))}</text>
 <defs>${metalDefs}</defs><g transform="translate(30 91) scale(${s})">${svg.innerHTML}</g>${lines.map((a,i)=>`<text font-size="15" x="30" y="${h*s+114+i*24}" fill="#3c5677">${esc(a)}</text>`).join('')}</svg>`;
 download('模型'+pad(c.id)+(chart?'曲线':'机构')+'.svg',x,'image/svg+xml')
}
function rowsFor(c){
 let names=[...new Set(c.run.flatMap(r=>Object.keys(r.data)))],runId='M'+pad(c.id)+'-'+Date.now();
 return [['run_id','model_id','source','time_s','input_angle_deg','status','phase_deg',...names],...c.run.map(r=>[runId,pad(c.id),'simulation',+((duration(c.m,c.state.p)*r.u).toFixed(8)),r.angle??(c.m.time||[3,4,6,7,17,19,20].includes(c.id)?'':phase(c.state.p,r.u)/D),r.error||r.stop&&r.info||names.some(k=>r.data[k]==null)&&'部分量在此条件下未定义'||'ok',360*r.u,...names.map(k=>r.data[k]??'')])]
}
const explainSteps=[
 '先标记机架和独立活动件，在共享铰点处展开二元副，再比较约束数与输入数。',
 '先画位置闭环，过已知点作速度垂线。加速度分为切向与指向转轴的法向分量。',
 '隔离研究对象，列出外力和力矩。先按静止平衡试算，再与摩擦极限比较。',
 '将每块质量写成两个正交分量。先求合向量，再对每个分量乘轴向坐标后求和。',
 '先求净力矩，用时间积分求转速，用角位移积分求功。对照周期始末动能。',
 '用给定输入确定 B，分别以 B、D 为圆心作圆，选择交点 C。检查共线位置和有效运动域。',
 '按推程、远休止、回程、近休止分段。相对凸轮反转从动件，再沿法向构造实际轮廓。',
 '先定分度圆与基圆，由公切线建立啮合方向。用基圆滚动关系检查对应速度。',
 '先给每个轴规定正向。若有行星架，把各轮角速度都减去架速，再列啮合式。',
 '按输入转角统一周期，分别求驱动段与停歇段，再检查相邻阶段边界。'
];
function modePanel(c,n){
 const panel=$('modeBox'),r=c.result;c.mode=n;c.play(false);
 all('button',$('modes')).forEach((el,i)=>el.classList.toggle('active',i===n));
 panel.hidden=!n;vis.detail=n===1?1:3;
 if(n===1){
  const steps=[c.m.question,explainSteps[c.m.group],c.m.formula+'。'+c.m.assume];
  function step(i){vis.detail=i+1;vis.guide=i>=1;vis.limits=i===2;vis.path=i>=1;vis.vel=vis.acc=vis.force=i===2;
   panel.innerHTML=`<div class="box" style="padding-block:13px"><div class="between"><b>${i+1} / 3　${['确定问题','建立几何关系','公式与边界'][i]}</b><div class="row">${btn('exstep:'+max(0,i-1),'上一步','','sm')}${btn(i===2?'mode:0':'exstep:'+(i+1),i===2?'开始探索':'下一步','ArrowRight','primary sm')}</div></div><p>${steps[i]}</p><span id="guideNow" class="blue"></span></div>`;c.paint()
  }
  action.exstep=v=>step(+v);step(0)
 }else{
 vis={...vis,names:1,guide:1,path:1,vel:1,acc:1,force:1,limits:1,...load('layers',{}),detail:3};c.paint()
 }
 if(n===2)panel.innerHTML=`<div class="box" style="padding-block:13px"><div class="between"><strong>已记录 ${c.records.length} 个状态 · 来源为仿真</strong><div class="wrap">${btn('record','记录当前值','Plus','primary')}${btn('showLog','查看记录','ClipboardList')}</div></div></div>`;
 if(n===3){
  if(!c.goal){
   let p=defaults(c.m),u=.37,example=read(c.m,p,u),candidate=null;
   for(let f of c.m.fields){
    if(f.type!=='number')continue;
    const next={...p,[f.k]:sliderRound(f,f.min+.7*(f.max-f.min))};
    let test=read(c.m,next,u);if(test.error)continue;
    let key=Object.keys(test.data).find(k=>num(test.data[k])&&num(example.data[k])&&abs(test.data[k]-example.data[k])>.01);
    if(key){candidate={key,v:test.data[key],p:next,u};break}
   }
   if(!candidate){let key=Object.keys(example.data).find(k=>num(example.data[k]));candidate={key,v:example.data[key],u,p}}
   c.goal=candidate;
  }
  const {key,v,u}=c.goal,tol=max(.01,abs(v)*.015);
  panel.innerHTML=`<div class="box"><div class="between"><div><strong>设计目标　${key} = ${fmt(v,4)} ± ${fmt(tol,4)}</strong><p>在 37% 周期处校验，可调整尺寸和输入。</p></div><div class="wrap">${btn('goalSeek','定位')}${btn('judge','提交方案','Check','primary')}</div></div><p id="verdict" hidden></p></div>`;
  action.goalSeek=()=>c.seek(u);
  action.judge=()=>{const s=read(c.m,c.state.p,u),d=s.data[key],err=abs(v-d);$('verdict').hidden=false;$('verdict').textContent=num(d)?(err<=tol?'达到目标':'仍需调整')+' · 当前 '+fmt(d,4)+'，偏差 '+fmt(err,5):'该方案不能给出目标量，请检查参数。'}
 }
}
function recordActions(c){
 const {id,m}=c;
 const presets='library'+id,comp='compare'+id;
 const extra=$('special');
 if([28,32,33,34].includes(id)){
 extra.innerHTML=btn('ext:0','第一极位','Target')+btn('ext:1','第二极位','Target')+btn('ext:2','最小传动角');
 action.ext=i=>{const {p,q,scan}=c.result.bundle;
 const t=i==='2'?(id===33&&p.reverse?minReverse(q,p.branch)[1]:scan.minT)*D:scan.ext[+i].t;
 c.seek(invertPhase(q,p,t).u);$('stage').scrollIntoView({block:'center'})}
 }
 if(id===17){
 extra.innerHTML=btn('balanceSlope','定位临界倾角','Target');action.balanceSlope=()=>c.update({angle:atan(c.state.p.mu)/D,push:0},true)}
 if(id===21){extra.innerHTML=btn('bal','调至相消','Target');action.bal=()=>c.update({m2:c.state.p.m1,r2:c.state.p.r1,t2:mod(c.state.p.t1+180,360)},true)}
 if(id===41){extra.innerHTML=btn('match','同步模数和压力角','Split');action.match=()=>c.update({m2:+$('input-m').value,pa2:+$('input-pa').value},true)}
 if(id===46){extra.innerHTML=btn('match','按同心条件配齿','Target');action.match=()=>c.update({ring:+$('input-sun').value+2*+$('input-planet').value},true)}
 if(id===23){extra.innerHTML=btn('fixMass','求解双面配重','Target','primary');action.fixMass=()=>{c.update(c.result.correction,true);$('stage').scrollIntoView({block:'center'})}}
 if(id===3){
 extra.innerHTML='<input id="newLink" placeholder="新杆如 CE" maxlength="2" size="8">'+btn('appendLink','接入新杆','Plus')+btn('popLink','移除末杆','Minus');
 action.appendLink=()=>c.update({edges:c.state.p.edges+' '+$('newLink').value},true);action.popLink=()=>c.update({edges:c.state.p.edges.trim().split(/[\s,，]+/).slice(0,-1).join(' ')},true)
 }
 if(id===38)extra.innerHTML=btn('profile','下载轮廓坐标','Download');
 if([3,17,21,23,28,32,33,34,38,41,46].includes(id))document.querySelector('.paramfoot').before(extra);
 if(!extra.innerHTML)extra.hidden=true;
 Object.assign(action,{
  export:()=>{c.play(false);modal('导出与复现',`<p>默认导出机构参数，不包含个人笔记或成绩。</p><div class="pair">${btn('json','参数 JSON','FileJson','primary')+btn('csv','整周期 CSV','Download')+btn('capture','机构图 SVG','Camera')+btn('chartExport','曲线 SVG','ChartSpline')+btn('import','导入方案','Upload')+btn('print','打印当前页','Printer')+(id===38?btn('profile','实际轮廓 CSV','Download'):'')}</div><small>CSV 按周期相位排列。时间按设定转速或演示时长换算，受限机构以实际输入角列为准。</small>`)},
  csv:()=>download('模型'+pad(id)+'采样.csv',csvText(rowsFor(c)),'text/csv;charset=utf-8'),
  json:()=>download('模型'+pad(id)+'方案.json',JSON.stringify(snapshot(c),null,2),'application/json'),
  import:()=>filePick(v=>{guard(v.version===1&&v.model_id===id&&v.model_version==='1.0','模型编号或版本不符');c.setState(v,true);action.close();notify('已载入方案，可撤销')}),
  capture:()=>exportImage(c),chartExport:()=>exportImage(c,true),
  profile:()=>{let pts=c.result.profile.pts;download('凸轮轮廓.csv',csvText([['angle_deg','pitch_x_mm','pitch_y_mm','x_mm','y_mm'],...pts.concat(pts[0]).map((v,i)=>[i/2,...v.theory,...v.actual])]),'text/csv')},
  preset:()=>{c.play(false);let list=load(presets,[]);modal('课堂预设与个人方案',`<div class="wrap"><input id="presetName" maxlength="32" placeholder="方案名"><button class="primary" data-act="savePreset">另存当前方案</button></div>${list.map((x,i)=>`<div class="between"><b>${esc(x.name)}</b><div class="wrap">${btn('use:'+i,'载入')+btn('useBase:'+i,'作基准')+tool('del:'+i,'删除预设','Trash2')}</div></div>`).join('')}<hr><div class="wrap">${btn('json','保存 JSON','FileJson')+btn('import','本地导入','Upload')+btn('resetCopy','重置练习副本','RefreshCw')}</div><small>重置保留已存预设与实验记录。个人方案仅保存在当前浏览器。</small>`);
   action.savePreset=()=>{list.push({name:$('presetName').value||'方案 '+(list.length+1),...snapshot(c)});save(presets,list);action.preset()};
   action.use=i=>{c.setState(list[i],true);action.close()};action.useBase=i=>{c.compare=list[i];save(comp,c.compare);c.resample();action.close()};action.del=i=>{list.splice(i,1);save(presets,list);action.preset()};action.resetCopy=()=>{action.reset();action.close()}
  },
  compare:()=>{c.play(false);modal('叠加两组实验',`<p>${c.compare?'橙色虚线为已存基准。':'先保存当前状态，再改变参数。'} 两组使用同一观察量和单位，可按周期相位或物理时间对齐。</p>${seg(['同相位','同时间'],'align',c.align==='time'?1:0)}<div class="wrap">${btn('take','当前设为基准','Split','primary')+btn('clearRef','移除基准')+btn('preset','选择方案')}</div>`)},
  align:i=>{c.align=+i?'time':'phase';c.resample();action.compare()},
  take:()=>{c.compare=snapshot(c);save(comp,c.compare);action.close();c.resample();notify('已保存基准，调整参数即可对比')},
  clearRef:()=>{c.compare=null;save(comp,null);c.resample();action.close()},
  record:()=>{c.play(false);c.records.push({...snapshot(c),data:c.result.data,when:new Date().toLocaleString('zh-CN')});save('log'+id,c.records);if(c.mode===2)modePanel(c,2);notify('已记录 '+c.records.length+' 个状态')},
  showLog:()=>{
   const ks=[...new Set(c.records.flatMap(v=>Object.keys(v.data)))],heads=['序号','来源','相位 °',...ks],rows=c.records.map((v,i)=>[i+1,'仿真',v.u*360,...ks.map(k=>v.data[k])]);
   modal('实验记录 · '+m.name,table(heads,rows)+'<div class="wrap">'+btn('logCSV','导出记录 CSV','Download')+btn('popLog','撤回末条','Undo2')+'</div>',true);
   action.logCSV=()=>download(m.name+'记录.csv',csvText([heads,...rows]),'text/csv');action.popLog=()=>{c.records.pop();save('log'+id,c.records);modePanel(c,2);action.showLog()}
  }
 })
}

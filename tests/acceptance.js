'use strict';
function calc(id,patch={},u=.25){
 const m=models[id],p={...defaults(m),...patch},r=read(m,p,u);
 if(r.error)throw Error(id+': '+r.error);
 return r
}
function value(id,k,patch={},u=.25){return calc(id,patch,u).data[k]}
function check(id,k,expected,patch={},u=.25,tol=1e-6,why=''){
 const result=value(id,k,patch,u),error=num(result)&&num(expected)?abs(expected-result):null;
 results.push({id,k,patch,u,why,expected,result,error,tol});
 assert(error==null?result===expected:error<=tol,JSON.stringify(results.at(-1)))
}
function blocked(id,patch,pattern,u=.25){
 const m=models[id],r=read(m,{...defaults(m),...patch},u);
 assert.match(r.error||'',pattern);results.push({id,patch,u,expected:pattern.source,result:r.error})
}
check(1,'约束数',2,{kind:1});check(1,'约束数',3,{kind:3});
check(2,'铰链数',4,{form:2});check(2,'铰链数',4,{form:0});
check(3,'自由度 F',1,{drivers:0});assert(calc(3,{drivers:0}).info.includes('缺少'));blocked(3,{edges:'AA'},/两个不同/);
check(4,'等效转动副',2,{k:3});check(4,'等效转动副',7,{k:8});
check(5,'位移 mm',value(5,'位移 mm'),{lock:1});check(5,'局部自由度',0,{lock:1});
check(6,'实际自由度',1);check(6,'实际自由度','不可装配',{z:101});check(6,'闭环残差 mm',1,{z:99});
check(7,'正确组自由度',0);assert(calc(7,{remove:2}).info.includes('错误'));
check(8,'图解误差 mm/s',0);assert(calc(8,{test:1}).info.includes('无穷远'));
check(9,'正交残差',0);check(9,'C 速度 mm/s',value(9,'C 速度 mm/s'),{rpm:-12},.75);
check(10,'切向 mm/s²',0);check(10,'法向 mm/s²',40*(12*RPM)**2);
check(11,'闭合误差',0);check(12,'闭合误差',0);assert(value(12,'闭合误差',{omit:1})>0);
check(13,'科氏项 mm/s²',0,{rpm:0});check(13,'科氏项 mm/s²',0,{v:0});check(13,'科氏项 mm/s²',-value(13,'科氏项 mm/s²'),{v:-25});
for(const i of [1,2,3])check(14,'位置 '+i+' 误差',0);
check(15,'力残差 N',0,{fr:1});check(15,'矩残差 N·m',0,{fr:1});
check(16,'惯性力 N',0,{mode:1});check(16,'惯性力偶 N·m',0,{mode:1});check(16,'惯性力偶 N·m',-1.2,{mode:2});
check(17,'加速度 m/s²',0,{angle:atan(.4)/D});check(17,'实际摩擦 N',0,{angle:0});blocked(17,{mu:.2},/动摩擦/);
check(18,'摩擦矩 N·m',0,{mu:0});check(18,'摩擦矩 N·m',-value(18,'摩擦矩 N·m'),{rpm:-12},.75);
check(19,'下降力矩 N·m',0,{lead:PI*32*.14});check(19,'轴向位移 mm',0,{off:1});
check(20,'总效率 %',72);check(20,'总效率 %',null,{T:0});
check(21,'离心力 N',0,{t2:195});check(21,'离心力 N',4*value(21,'离心力 N'),{rpm:240});
check(22,'离心力 N',0);check(22,'力偶 N·m',.13*.11*(120*RPM)**2);
const corr=calc(23).correction;check(23,'合向量 kg·mm',0,corr);check(23,'一阶矩 kg·mm²',0,corr);blocked(23,{za:100},/校正面重合/);
check(24,'转速 rpm',30,{T:8});check(24,'净功 J',6*(PI*1.5+3*1.5**2/2));
check(25,'从动折算 kg·m²',1);
check(26,'净功 J',TAU,{T:23});check(26,'盈亏功 J',18,{amp2:0},.25,.0002);
check(27,'总需求 kg·m²',null,{load:21});check(27,'需增加 kg·m²',0,{J:24});check(27,'能量复核 J',value(27,'盈亏功 J'));
for(let br of [0,1])for(let u of [0,.1,.33,.5,.75,1])check(28,'闭环误差 mm',0,{branch:br},u);
blocked(28,{d:295},/不可装配/);check(29,'行程 mm',90);check(29,'速度 mm/s',0,{},0);check(29,'速度 mm/s',0,{},.5);
blocked(29,{b:15},/不可达/);
for(const [base,type] of ['双曲柄','曲柄摇杆','双摇杆','曲柄摇杆'].entries()){
 const actual=calc(30,{base}).bundle.q.type;assert.equal(actual,type);results.push({id:30,patch:{base},expected:type,result:actual})
}
check(31,'类型','等号临界');blocked(31,{d:120},/不可装配/);
check(32,'时间比 K',1,{work:2,spec:180});check(32,'时间比 K',1.4,{work:2,spec:210});
for(let u of [.2,.6,.75])check(33,'压力角 °',90-value(33,'传动角 °',{},u),{},u);
check(34,'力臂 mm',0,{},calc(34).bundle.scan.ext[0].t/TAU);
check(35,'拟合误差',0,{task:3,goal:1.25},.25,.001);blocked(35,{task:0,poses:'x'},/数据/);
check(36,'位移 mm',30,{roller:33},.4);check(36,'位移 mm',30,{roller:3},.4);
check(37,'速度 mm/s',2*value(37,'速度 mm/s'),{rpm:60});check(37,'加速度 mm/s²',4*value(37,'加速度 mm/s²'),{rpm:60});
check(38,'位移 mm',0,{},1);check(38,'近休止 °',60);blocked(38,{rise:230},/超出/);
assert(calc(39,{r:10,h:75,roller:50,rise:45}).profile.bad.length>0);check(39,'位移 mm',0,{},0);
check(40,'展长 mm',value(40,'绳长 mm'));check(40,'正交残差',0);
check(41,'标准中心距 mm',60);check(41,'从动转速 rpm',-50);blocked(41,{m2:3},/不匹配/);
check(42,'根切风险','有',{z:12});check(42,'根切风险','低',{z:24});check(42,'刀具位移 mm',value(42,'滚动弧长 mm'));
check(43,'基圆半径 mm',value(43,'基圆半径 mm'),{x:0});check(43,'无侧隙中心距 mm',56,{x:0});
check(44,'减速比',20);check(44,'减速比',null,{kind:0,pair:1});
check(45,'传动比',-2);check(45,'传动比',2,{idler:1});
check(46,'行星架 rpm',30);check(46,'约束残差',0,{fix:3});blocked(46,{input:1},/冲突/);
check(47,'共轴差 rpm',0);check(47,'行星架 rpm',null,{condition:1});check(47,'行星架 rpm',null,{condition:2});
check(48,'输出圈数',-.01,{},1);
check(49,'输出角 °',-90,{},1);check(49,'输出角 °',value(49,'输出角 °',{},.88),{},.94);
check(50,'冲突段数',0);check(50,'冲突段数',1,{t1:80});check(50,'冲突段数',1,{t1:340,w1:45});
for(const n of [360,720,1440]){
 const a=energyCycle(10,10,9,0,0,n);results.push({id:26,patch:{integrationSteps:n},expected:18,result:a.delta,error:abs(18-a.delta),tol:.0005});assert(abs(18-a.delta)<.0005)
}
for(const u of [.12,.4,.88]){
 const h=1e-5,x=calc(14,{},u).bundle.s,l=calc(14,{},u-h).bundle.s,r=calc(14,{},u+h).bundle.s;
 assert(len(S(K(S(r.vc,l.vc),1/(2*h*5)),x.acc))<1e-4)
}
for(const m of Object.values(models)){
 const f=m.fields[0],base=defaults(m),bad={...base,[f.k]:f.type==='text'?null:1e10};
 assert.throws(()=>validate(m,bad));
 const standard=read(m,base,1/6),edge=read(m,base,1);
 assert(!standard.error);
 results.push({id:m.id,patch:base,case:'default',result:standard.data,expected:'finite supported values'});
 results.push({id:m.id,patch:base,case:'cycle boundary',result:edge.error||edge.data,expected:'valid pose or documented singularity'});
 results.push({id:m.id,patch:bad,case:'invalid import',result:'rejected',expected:'rejected'})
}
assert.equal(new Set(results.filter(x=>!x.case).map(x=>x.id)).size,50);console.log('Passed',results.length,'checks across 50 models');
for(let id=1;id<=50;id++){
 for(let [name,patch,u=1/6] of pairs[id]){
  let m=models[id],r=read(m,validate(m,{...defaults(m),...patch}),u);
  assert(!r.error,id+' '+name+' '+r.error);
  assert(!/NaN|Infinity|undefined/.test(r.draw()),id+' '+name+' unexpected rendering output');
 }
}
console.log(pairs.flat().length-1,'teaching scenarios loaded');

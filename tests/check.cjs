const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source='catalog core draw links structure forces dynamics cams gears systems scenarios'.split(' ').map(n=>fs.readFileSync(__dirname+'/../lab/'+n+'.js','utf8')).join('\n');
const results=[],ctx=vm.createContext({console,assert,results});
vm.runInContext(source+`
for(let i=1;i<=50;i++){
 let m=models[i],p=defaults(m),r=read(m,p,.18),start=Date.now();
 assert(!r.error,i+' '+r.error);
 for(let u of [0,.125,.25,.5,.75,1]){
   let v=read(m,p,u);
   if(v.error)continue;
   let art=v.draw();
   if(/NaN|undefined|Infinity/.test(art))console.log(i,u,art.match(/.{0,36}(NaN|undefined|Infinity).{0,40}/)?.[0]);
 }
 for(let f of m.fields.filter(q=>q.type==='select'))for(let j=0;j<f.items.length;j++){
   let v=read(m,{...p,[f.k]:j},.22);
   if(!v.error){let art=v.draw();assert(!art.includes('NaN'),i+' '+f.k+' '+j)}
 }
 for(let j=0;j<=180;j++)read(m,p,j/180);
 console.log(i,m.name,Date.now()-start,Object.values(r.data).slice(0,3).map(v=>fmt(v)).join(' '));
}
`,ctx);
if(fs.existsSync(__dirname+'/acceptance.js'))vm.runInContext(fs.readFileSync(__dirname+'/acceptance.js','utf8'),ctx);
fs.writeFileSync(__dirname+'/cases.json',JSON.stringify(results,null,2));

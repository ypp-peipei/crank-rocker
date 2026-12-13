// Run with Playwright and chromium headless shell. Set LAB_URL for the deployed website.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.LAB_URL||pathToFileURL(path.resolve(__dirname,'../lab/index.html')).toString();
const dir=process.env.SHOTS||path.join(__dirname,'shots');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  fs.mkdirSync(dir,{recursive:true});const findings=[],errors=[];
  p.on('pageerror',e=>errors.push(e.stack?.slice(0,450)||e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
  p.setDefaultTimeout(3500);
  await p.goto(base,{waitUntil:'networkidle'});
  assert.equal(await p.locator('.lablist a').count(),50);
  for(let [w,h] of [[1440,900],[390,844]]){
   await p.setViewportSize({width:w,height:h});
   for(let i=1;i<=50;i++){
    await p.evaluate(n=>location.hash='m'+n,i);await p.waitForFunction(n=>typeof session!=='undefined'&&session?.id===n&&document.querySelector('#drawing g'),i);
    const result=await p.evaluate(i=>{
     const el=document.querySelector('#drawing'),current=el.innerHTML,views=[];
     const shape=()=>{const r=el.firstElementChild.getBoundingClientRect(),s=document.querySelector('#stage').getBoundingClientRect();return Math.round(Math.max(s.left-r.left,s.top-r.top,r.right-s.right,r.bottom-s.bottom,0))};
     const first=session.state.u;
     for(let u of [0,.25,.5,.75,1]){session.seek(u);views.push(shape())}
     const changed=current!==el.innerHTML;
     session.seek(first);const over=document.documentElement.scrollWidth-innerWidth;
     const axes=document.querySelectorAll('#chart polyline').length;
     return {i,over,changed,axes,clip:Math.max(...views),nan:/NaN|Infinity|undefined/.test(el.innerHTML),valueCount:document.querySelectorAll('.metric').length};
    },i);
    if(result.over||result.nan||!result.axes||result.clip>6||!result.changed||!result.valueCount)findings.push({w,...result});
    await p.locator('.stageCard').screenshot({path:path.join(dir,'m'+i+'-'+w+'.png')});
    if(w===1440){
      const modes=await p.evaluate(()=>{
        const list=[];action.cases();if(document.querySelectorAll('.scenario').length<2)throw Error('案例缺失');action.applyExample(1);action.reset();action.clearRef();
        for(let i=1;i<=3;i++){action.mode(i);list.push(document.getElementById('modeBox').textContent.length);if(i===3)action.judge()}
        action.mode(0);action.layers();action.close();action.preset();action.close();action.compare();action.take();action.clearRef();action.reset();action.undo();action.redo();return list
      });
      assert(modes.every(n=>n>5))
    }
   }
   for(const name of ['home','labs','exp1','exp2','exp3','project','learn','quiz']){
    await p.evaluate(n=>location.hash=n,name);
    await p.waitForTimeout(90);
    const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    if(overflow)findings.push({w,name,overflow});
    await p.screenshot({path:path.join(dir,name+'-'+w+'.png')});
   }
  }
  console.log('Findings',JSON.stringify(findings));console.log('Errors',errors.slice(0,6));
  fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify({findings,errors},null,2));assert(!errors.length&&!findings.length)
 }finally{await b.close()}
})();

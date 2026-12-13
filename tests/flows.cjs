const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.LAB_URL||pathToFileURL(path.resolve(__dirname,'../lab/index.html')).toString();
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
 const errors=[],p=await b.newPage({viewport:{width:1340,height:820}});
 p.setDefaultTimeout(4000);p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.goto(base,{waitUntil:'networkidle'});
 const goto=async route=>{await p.evaluate(v=>location.hash=v,route);await p.waitForFunction(v=>current===v,route);await p.waitForTimeout(75)};
 const click=async key=>(await p.locator('#modal[open]').count()?p.locator('#modal'):p).locator('[data-act="'+key+'"]').first().click();
 const fill=async(sel,v)=>{await p.locator(sel).fill(''+v);await p.locator(sel).press('Enter')};
 const field=async(k,v)=>p.locator('[data-field="'+k+'"]').fill(''+v);
 const download=async k=>{const [d]=await Promise.all([p.waitForEvent('download'),click(k)]);return fs.readFileSync(await d.path(),'utf8')};
 const upload=async (key,text,name='test.json')=>{
   const [sel]=await Promise.all([p.waitForEvent('filechooser'),click(key)]);await sel.setFiles({name,mimeType:name.endsWith('csv')?'text/csv':'application/json',buffer:Buffer.from(text)});await p.waitForTimeout(100)
 };
 const get=()=>p.evaluate(()=>JSON.parse(JSON.stringify(session.state)));
 await p.fill('#search','轮系');assert(await p.locator('.lablist a').count()>=4);
 await goto('m3');
 const node=k=>p.locator('[data-node="'+k+'"] circle:last-child');
 await node('B').click();await node('D').click();assert((await get()).p.edges.includes('BD'));
 await node('D').click();await node('B').click();assert.equal((await get()).p.edges,'AB BC CD');
 await click('nodeTool:1');await node('C').click();assert((await get()).p.ground.includes('C'));
 await click('nodeTool:2');let pos=await node('B').boundingBox(),orig=(await get()).p.layout;
 await p.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);await p.mouse.down();await p.mouse.move(pos.x+60,pos.y+12,{steps:4});await p.mouse.up();assert.notEqual((await get()).p.layout,orig);
 await click('undo');assert.equal((await get()).p.layout,orig);await click('reset');
 console.log('OK node connections, ground, drag, undo');
 await goto('m28');
 await click('play');await p.waitForTimeout(260);await click('play');assert((await get()).u>.17);
 await click('reset');await fill('#input-a',52);assert.equal((await get()).p.a,52);await click('undo');assert.equal((await get()).p.a,40);await click('redo');assert.equal((await get()).p.a,52);
 await click('lock:a');assert(await p.locator('#slider-a').isDisabled());await click('lock:a');
 await click('compare');await click('take');await fill('#input-b',150);
 assert(await p.locator('#chart polyline').count()>=2);
 await click('preset');await p.fill('#presetName','课堂');await click('savePreset');await click('use:0');
 await click('export');const snap=JSON.parse(await download('json'));assert.equal(snap.p.a,52);
 await upload('import',JSON.stringify({...snap,p:{...snap.p,a:90000}}));assert.equal((await get()).p.a,52);
 await click('close');await click('reset');await click('export');await upload('import',JSON.stringify(snap));assert.equal((await get()).p.a,52);
 await click('export');assert((await download('csv')).split('\n').length>=182);
 for(const key of ['capture','chartExport']){
  const src=await download(key);assert(src.includes('svg')&&!src.includes('NaN'));
  assert(await p.evaluate(src=>!new DOMParser().parseFromString(src,'image/svg+xml').querySelector('parsererror'),src))
 }
 await click('close');await click('mode:2');await click('record');await click('showLog');assert((await download('logCSV')).includes('仿真'));await click('close');
 await click('focus');assert(await p.locator('body.projector').count());await p.keyboard.press('Escape');assert(!await p.locator('body.projector').count());
 await p.reload();assert.equal((await get()).p.a,52);
 await goto('m41');await fill('#input-m',3);assert.equal((await get()).p.m,2);await fill('#input-m2',3);assert.equal((await get()).p.m,3);
 await goto('m23');await click('fixMass');assert.equal(await p.evaluate(()=>session.result.data['校核']),'达标');
 await goto('m38');await click('export');assert.equal((await download('profile')).split('\n').length,722);await click('close');
 await goto('m44');await click('view3');await p.locator('[data-space="cut"]').check();await click('reassemble');
 console.log('OK playback, settings history, lock, compare, JSON round trip, invalid import, CSV, SVG, projection, gear edit, correction and cam export');
 for(let n of [1,2,3]){
  await goto('exp'+n);await field('student','Test');await field('forecast','sample');
  if(n===1){
   for(let i of [0,1,1,2,2,3,3,0])await click('pickNode:'+i);
   for(let [key,v] of Object.entries({frame:'14',driver:'12',links:3,low:4,f:1,driveCount:1}))await field(key,v);
   await click('verifySketch');assert((await p.textContent('#result')).includes('一致'))
  }
  if(n===2){await click('simMeasure');const data=await download('saveData');assert(data.includes('仿真'));assert((await p.textContent('#measurements')).includes('均值 2 '));
    await upload('rawImport','time,n,t,r\n0,3,2,2\n1,3,2,2\n2,3,2,2','sample.csv');
    assert((await p.textContent('#measurements')).includes('无法可靠反推'))
  }
  if(n===3){await click('trialSave');assert((await p.textContent('#trialRows')).includes('双曲柄'));await p.selectOption('[data-field=base]','3');await click('trialSave');assert((await p.textContent('#trialRows')).includes('曲柄摇杆'))}
  await click('report');const src=await download('reportFile');assert.equal(JSON.parse(src).data.student,'Test');await click('close');
  await field('student','x');await upload('loadReport',src);assert.equal(await p.inputValue('[data-field=student]'),'Test');
  const pdf=await p.pdf({format:'A4',printBackground:true});assert(pdf.length>5000);
  console.log('OK experiment',n,'JSON, restore, PDF',pdf.length)
 }
 await goto('project');await p.selectOption('#planModel','28');await click('collect');await click('collect');const file=await download('sample');await upload('importResults',file,'sample.csv');
 assert((await p.textContent('#comparison')).includes('最大绝对误差 0'));await click('report');const pr=await download('reportFile');assert.equal(JSON.parse(pr).data.plans.length,2);await click('close');await click('dropPlan:0');await upload('restoreProject',pr);assert.equal(await p.locator('#plans>div').count(),2);
 await goto('quiz');await click('chooseQ:4');await p.selectOption('#quantity','2');await p.fill('#response','0.314159');await click('judgeQ');assert((await p.textContent('#feedback')).includes('正确'));
 console.log('OK project overlay, program result matching, restore, unit conversion');
 const mobile=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.goto(base+'#m28');await mobile.waitForTimeout(250);
 const points=await mobile.evaluate(()=>{let [a,b]=[session.result.bundle.s.origin,session.result.bundle.s.b1],s=session.result.bundle;
 const map=fit([[0,0],s.s.end,...s.scan.points,...s.scan.path],mid,538,260);
 const fn=point=>{const q=map(point),z=new DOMPoint(q[0],q[1]).matrixTransform(document.querySelector('#drawing>g>g').getScreenCTM());return [z.x,z.y]};
 return [fn(a),fn(b)]});
 const [[x,y],[xx,yy]]=points,r=Math.hypot(xx-x,yy-y),dev=await mobile.context().newCDPSession(mobile);
 for(let t=60;t<=175;t+=5)await dev.send('Input.dispatchTouchEvent',{type:t===60?'touchStart':'touchMove',touchPoints:[{x:x+r*Math.cos(t*Math.PI/180),y:y-r*Math.sin(t*Math.PI/180)}]});
 await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const deg=await mobile.evaluate(()=>session.state.u*360);console.log('Touch joint',deg);assert(Math.abs(deg-175)<.6);
 const zoom=()=>mobile.evaluate(()=>document.querySelector('#drawing>g>g').getScreenCTM().a),before=await zoom();
 for(let a=35;a<=55;a+=5)await dev.send('Input.dispatchTouchEvent',{type:a===35?'touchStart':'touchMove',touchPoints:[{id:0,x:195-a,y},{id:1,x:195+a,y}]});
 await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert((await zoom())>before*1.2);console.log('OK pinch zoom');
 await mobile.locator('#chart').tap({position:{x:100,y:60}});assert((await mobile.evaluate(()=>session.state.u))<.4);
 await mobile.locator('#play').tap();await mobile.waitForTimeout(420);await mobile.locator('#play').tap();await mobile.locator('[data-act=toggleParams]').tap();
 await mobile.setViewportSize({width:820,height:1180});await mobile.waitForTimeout(200);assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=820));
 assert.deepEqual(errors,[]);console.log('OK touch, chart, tablet and all browser checks');
 }finally{await b.close()}
})();

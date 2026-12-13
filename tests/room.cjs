// Run with Playwright's Chromium installed, with WebGL 2 available.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.goto(process.env.LAB_URL||pathToFileURL(path.resolve(__dirname,'../lab/3d/index.html')).toString(),{waitUntil:'load'});
  const run=f=>p.evaluate(f);
  assert(await run(()=>!!renderer&&renderer.info.render.triangles>5000));
  assert.equal(await p.locator('#rail button').count(),9);
  assert(await run(()=>[...document.images].filter(x=>x.id!=='still').every(im=>im.naturalWidth>10)));
  const values=await run(()=>{
   if(new Set(machines.map(m=>m.name)).size!==9)throw Error('duplicate');
   const result=[];
   for(const v of machines)for(const a of [0,1]){
    const k=kit(),pose=v.build(k,a);
    const at=f=>pose(f*TAU);
    for(let i=-8;i<=80;i++){
     const reading=at(i/72);k.root.updateMatrixWorld();
     if(!reading||/NaN|undefined|Infinity/.test(reading))throw Error(v.key+' readout '+reading);
     k.root.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(v.key+' transform')});
    }
    let reading=at(1);
    if(['vise','valve'].includes(v.key))reading=at(.5);
    if(v.key==='rack')reading=at(.25);
    if(v.key==='robot')reading=at(.22);
    result.push(reading);
   }
   return result
  });
  assert.deepEqual(values,['134.1°','134.1°','8 mm','16 mm','180°','240°','6 mm','12 mm','15.9 mm','21.2 mm','90° · 4 ∶ 1','110.8° · 3.25 ∶ 1','90° · 停歇','60° · 停歇','1.035','1.179','搬运','搬运']);
  console.log('OK 18 reference values and 1602 sampled poses');
  for(const w of [320,390,768,1024,1440]){
   await p.setViewportSize({width:w,height:w===768?1024:844});await p.waitForTimeout(130);
   const bounds=await run(()=>{
    const a=document.querySelector('.tools').children[0].getBoundingClientRect(),b=document.querySelector('.tools').children[1].getBoundingClientRect();
    return [document.documentElement.scrollWidth-innerWidth,a.right-b.left]
   });
   assert(bounds.every(x=>x<=0),w+' '+bounds)
  }
  console.log('OK toolbar and layout, 320–1440');
  await p.setViewportSize({width:390,height:844});
  const dev=await p.context().newCDPSession(p);
  async function gesture(points){
   for(let i=0;i<points.length;i++)await dev.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:points[i].map(([x,y],id)=>({id,x,y}))});
   await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(100)
  }
  const tap=async id=>p.locator('#'+id).tap();
  const stage=await p.locator('#stage').boundingBox(),y=round(stage.y+stage.height/2);
  function round(v){return Math.round(v)}
  await gesture([[[115,y]],[[152,y]],[[201,y]]]);assert(await run(()=>yaw<0));
  await gesture([[[150,y],[240,y]],[[126,y],[263,y]],[[104,y],[281,y]]]);assert(await run(()=>zoom>1.3));
  await tap('home');await tap('manualDrive');const before=await run(()=>u);
  await gesture([[[112,y]],[[181,y]],[[230,y]]]);assert((await run(()=>u))>before+.25);
  await tap('manualDrive');await tap('explode');await p.waitForFunction(()=>open===1);
  await p.locator('#roles button').nth(1).tap();assert(await run(()=>focus===1));
  await tap('all');await tap('explode');await p.waitForFunction(()=>open===0);
  await p.locator('#steps button').last().tap();assert.equal(await p.textContent('#value'),'90° · 4 ∶ 1');
  await p.locator('#choose button').last().tap();assert.equal(await p.textContent('#value'),'110.8° · 3.25 ∶ 1');
  await tap('big');assert(await run(()=>document.body.classList.contains('project')));await tap('big');
  await tap('reverse');await tap('play');await p.waitForFunction(()=>u<.99);await tap('play');
  console.log('OK touch orbit, pinch, manual motion, assembly, focus, lesson stops, alternate design, presentation and reverse playback');
  for(let i=0;i<9;i++){
   await tap('next');await p.waitForFunction(i=>course===(i+6)%9,i);
   const key=await run(()=>{jumpTo(1);variant(1);jumpTo(2);selectRole(0);setOpen(true);open=1;fitCamera();render();
    if(!renderer.info.render.triangles||!Number.isFinite(camera.position.x)||document.documentElement.scrollWidth>innerWidth)throw Error('invalid view '+m.key);
    return m.key
   });
   console.log(key,'OK')
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})()

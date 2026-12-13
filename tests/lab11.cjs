// Exercise the shared catalogue, two-way links, and 3D lesson controls inside the host page.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const base=process.env.LAB_URL||pathToFileURL(path.resolve(__dirname,'../lab/index.html')).toString();
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const errors=[];
  for(const width of [1440,390]){
   const mobile=width<440;
   const p=await b.newPage({viewport:{width,height:mobile?844:900},reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile});
   p.on('pageerror',e=>{errors.push(e.message);console.log('page',e.message)});
   p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,190))});
   p.setDefaultTimeout(12000);
   const snap=async(name,selector)=>{
    if(!process.env.SHOTS)return;
    const dir=path.join(process.env.SHOTS,'lab11');fs.mkdirSync(dir,{recursive:true});
    await (selector?p.locator(selector):p).screenshot({path:path.join(dir,name+'-'+width+'.png')})
   };
   const room=p.frameLocator('#lab11Room');
   const visit=async(key)=>{
    // Wait for the host to acknowledge this lesson before inspecting the embedded view.
    await p.waitForFunction(k=>location.hash==='#lab11/'+k&&localStorage.getItem('kinlab.v1.last3d')===JSON.stringify(k),key);
    await room.locator('#rail button[aria-current] img[src]').waitFor();
    await room.locator('#screen').evaluate(c=>{if(c.clientWidth<240||c.clientHeight<240||!renderer?.info.render.triangles)throw Error('Missing 3D mesh')});
    assert.equal(await room.locator('#name').textContent(),await p.evaluate(k=>roomLesson(k).name,key))
   };
   await p.goto(base);await p.waitForSelector('#lab11Card');
   assert.equal(await p.locator('#catalogue .labcard').count(),11);
   assert.equal(await p.locator('.lablist a').count(),50);
   assert.equal(await p.locator('#lab11Card .room-links a').count(),9);
   await snap('home');await snap('card','#lab11Card');
   await p.fill('#search','实验室 11');assert.equal(await p.locator('#lab11Card .room-links a').count(),9);
   await p.fill('#search','机械臂');assert.equal(await p.locator('#lab11Card .room-links a').count(),1);
   await p.locator('#lab11Card .room-links a').click();await visit('robot');
   await snap('room');
   await room.locator('#explode').click();await room.locator('#explode[aria-pressed=true]').waitFor();
   await room.locator('#roles button').first().click();await room.locator('#roles button[aria-pressed=true]').waitFor();
   await room.locator('#next').click();await visit('bearing');
   await room.locator('#big').click();await p.waitForSelector('body.room-project');
   await snap('project');await room.locator('#big').click();
   await room.locator('#returnLab').click();await p.waitForSelector('#lab11Card');
   assert.equal(await p.locator('#lab11Room').count(),0);
   await p.locator('.hero a[href="#lab11/bearing"]').click();await visit('bearing');
   await p.locator('[data-act="index"]').click();await p.fill('#quick','行星减速器');
   await p.locator('#found a[href="#lab11/planet"]').click();await visit('planet');
   await room.locator('#steps button').last().click();
   assert.equal(await room.locator('#value').textContent(),'90° · 4 ∶ 1');
   await room.locator('#related2d').click();await p.waitForSelector('#drawing');
   assert.equal(await p.evaluate(()=>session.id),46);
   await p.locator('#page a[href="#lab11/planet"]').click();await visit('planet');
   await p.reload();await visit('planet');
   if(mobile)await p.locator('[data-act="menu"]').click();
   await p.locator(mobile?'#modal a[href="#home"]':'.nav a[href="#home"]').click();
   await p.waitForSelector('#lab11Card');
   if(!mobile){
    for(const w of [320,375,768,805,881,960,1152,1240,1440]){
     await p.setViewportSize({width:w,height:850});
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home width '+w)
    }
   }
   console.log(width,'OK 11 labs, 50 original models, nine lessons, search, assembly, projection, navigation and resuming');
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()

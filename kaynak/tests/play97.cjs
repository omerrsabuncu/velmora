const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-gpu','--no-first-run']})
 try{
  const p=await b.newPage({viewport:{width:1366,height:768},offline:true})
  const err=[]
  p.on('pageerror',e=>{if(err.length<3)console.warn(e.stack);err.push(e.message)})
  const ev=fn=>p.evaluate(fn),sleep=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k),snap=async n=>{await p.screenshot({path:'results/'+n+'.png'})}
  const click=(s,r)=>p.locator(s).first().click(r?{button:'right'}:{}),act=(s,r)=>click('[data-act="'+s+'"]',r)
  p.setDefaultTimeout(5700)
  let prior
  if(process.env.LEGACY){
    await p.goto(pathToFileURL(path.resolve(process.env.LEGACY)).href)
    await p.waitForSelector('#loader',{state:'hidden'})
    prior=await ev(()=>{G.zone=10;G.x=18180;G.y=4490;G.gold=243651;put('branch');G.bank.push({id:'hp',n:89});return JSON.stringify(G)})
  }
  await p.goto(pathToFileURL(path.resolve('Velmora_0_9_7.html')).href)
  await p.waitForSelector('#loader',{state:'hidden'})
  if(prior){
    await p.setInputFiles('#loadfile',{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(prior)})
    await act('accept')
    assert(await ev(()=>valid(G)&&G.zone===10&&G.x===areas[10].x&&G.gold===243651&&count('branch')===1&&G.bank[0].n===89))
    console.log('PASS legacy upload')
    await ev(()=>resetState(fresh()))
  }
  assert(await ev(()=>valid(G)&&G.view===2.15&&G.elevation===40&&G.zone===0))
  await key('End');assert(await ev(()=>G.view===1.45&&G.elevation===0))
  await key('Home');assert(await ev(()=>G.view===2.15&&G.elevation===40))
  await key('i')
  await act('worn:0',1)
  assert(await ev(()=>G.worn[0]===null&&G.bag[2].id==='oak'))
  await act('bagSlot:2',1);assert(await ev(()=>G.worn[0]==='oak'&&G.bag.length===2))
  await key('Escape');await key('u');await act('stat:4');assert(await ev(()=>G.base[4]===50&&G.points===10));await act('statApply');assert(await ev(()=>G.base[4]===51&&G.points===9))
  assert.equal(await p.locator('[data-act="resetStats"]').count(),0)
  await key('Escape');await key('k')
  assert.equal(await p.locator('[data-act="resetStats"]').count(),0)
  await key('Escape')
  console.log('PASS right-click and stats')
  const npc=async name=>{
    const pt=await p.evaluate(name=>{const n=citizens.find(v=>v.action===name),a=screenPoint(n);return [a.x,a.y-camera.k*n.w*.41]},name)
    await p.mouse.click(...pt);await p.waitForFunction(n=>panel===(n==='skills'?'master':n),name,{timeout:10000})
  }
  await npc('skills')
  assert.equal(await p.locator('#panels .masterDesk button').count(),2)
  await act('resetStats');await act('confirmStats');assert(await ev(()=>G.points===10&&G.base[4]===50))
  await ev(()=>{G.level=7;G.points=statBudget(7);G.talents=2;G.branches[1]=7;G.main=1;G.gold=13000;updateStats();masterWindow()})
  await snap('mentor')
  await act('askPath:3');await act('learnPath')
  assert(await ev(()=>!G.branches.some(Boolean)&&G.talents===talentBudget(7)&&valid(G)))
  await key('Escape');await ev(()=>resetState(fresh()))
  console.log('PASS NPC fees, stat & skill reset')
  for(const [width,height] of [[1280,720],[1920,1080]]){
    await p.setViewportSize({width,height});await sleep(160)
    for(const k of ['u','i','k','m']){
      await key(k);await sleep(100)
      const box=await p.locator('#panels').boundingBox()
      assert(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,k+JSON.stringify(box))
      if(k==='m'){
       const nodes=await ev(()=>mapPlaces.map(([x,y])=>[x,y]))
       const bb=await p.locator('#mapcanvas').boundingBox()
       for(const [i,[x,y]] of nodes.entries()){
         await p.mouse.click(bb.x+x/1536*bb.width,bb.y+y/1024*bb.height)
         assert.equal(await ev(()=>areas.indexOf(landmark)),i)
         if(i){
           assert(await ev(()=>{const j=$('journal');return !j.innerText.includes('%')&&j.querySelectorAll('[data-j="1"]').length===0&&j.querySelector('.drops96').children.length>=2&&j.scrollHeight<=j.offsetHeight+1}))
         }
       }
       if(width===1280){
         const tables=await ev(()=>{
           let n=0,peak=0
           function check(id,elite){
             const cards=[...document.querySelectorAll('#journal .drops96 button')]
             const need=regionLoot(artIndex[id].zone).length
             peak=Math.max(peak,need)
             if(cards.length!==need)throw Error('loot count '+id+' '+cards.length+' != '+need)
             const b=$('panels').getBoundingClientRect()
             for(const el of [document.querySelector('.march96'),...cards]){
               const bb=el.getBoundingClientRect()
               if(bb.bottom>b.bottom+1||bb.right>b.right+1||bb.y<b.y||bb.x<b.x||bb.width<20)throw Error('clipped '+id)
             }
             n++
           }
           const c=$('mapcanvas'),r=c.getBoundingClientRect()
           for(let z=1;z<=10;z++){
             const [x,y]=mapPlaces[z]
             c.onclick({clientX:r.left+x*r.width/1536,clientY:r.top+y*r.height/1024})
             for(const [id] of habitats[z]){
               document.querySelector('[data-foe="'+id+'"]').click();check(id,false)
               let el=document.querySelector('[data-j="elite"]')
               if(el){el.click();check(id,true)}
             }
           }
           return {n,peak}
         })
         console.log('PASS all loot tables',tables)
       }
       await p.locator('.drops96 button[data-pin]').first().click()
       assert(await ev(()=>!!G.pin))
       await act('march');assert(await ev(()=>path.length>0&&!panel));await ev(()=>{stopPath();G.pin=G.pinHunt=null;enter(0,HOME.x,HOME.y,true)})
      }else await key('Escape')
    }
  }
  console.log('PASS 22 region clicks, journal, routes and screen bounds')
  await ev(()=>{G.bag.push({id:'oak~3',n:1},{id:'lowScroll',n:2});G.gold=20000})
  await npc('forge')
  await act('forgePick:2');await act('forgePick:3')
  assert(!await ev(()=>$('panels').innerText.includes('%')))
  await ev(()=>{refine(()=>.99);actionDo('refine')})
  await key('Escape');await sleep(950)
  assert(await ev(()=>forging&&G.bag[2].id==='oak~3'&&count('lowScroll')===2&&panel==='forge'&&!panData.result))
  await p.waitForFunction(()=>!forging)
  assert(await ev(()=>!count('oak~3')&&count('lowScroll')===1&&panData.win===false&&valid(G)))
  await sleep(460);await snap('burn')
  await key('Escape')
  await p.reload();await p.waitForSelector('#loader',{state:'hidden'})
  assert(await ev(()=>!count('oak~3')&&count('lowScroll')===1&&valid(G)))
  console.log('PASS timed loss, single debit, save reload')
  assert.deepEqual(err,[])
 }catch(e){console.error(e);process.exitCode=1}
 finally{await b.close()}
})()

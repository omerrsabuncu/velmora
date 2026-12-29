const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-gpu','--no-first-run']})
 try{
  const p=await b.newPage({viewport:{width:1672,height:941},deviceScaleFactor:process.env.FULL?1:.62})
  const err=[]
  p.on('pageerror',e=>{if(err.length<3)console.warn(e.stack);err.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'&&err.length<2)console.log(m.text().slice(0,180))})
  const ev=fn=>p.evaluate(fn),sleep=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k),snap=async name=>{await sleep(220);await p.screenshot({path:'results/'+name+'.png'})}
  p.setDefaultTimeout(5000)
  await p.goto(pathToFileURL(path.resolve('Velmora_0_9_7.html')).href)
  await p.waitForSelector('#loader',{state:'hidden'})
  await ev(()=>{noticeTime=0;G.clock=2140})
  await snap("town")
  for(const [k,n] of [['m','map'],['u','stats'],['i','bag'],['k','book']]){
    await key(k)
    if(k==='k')await p.locator('[data-act="leaf:1"]').click()
    await snap(n);await key("Escape")
  }
  await ev(()=>{enter(3,areas[3].x,areas[3].y,true);noticeTime=0})
  await snap('grove')
  await ev(()=>{enter(0,HOME.x,HOME.y,true);G.gold=5030000;G.bag.push({id:'oak~3',n:1},{id:'lowScroll',n:8},{id:'trina',n:2});openPanel('scrolls',citizens[5])})
  await snap('merchant')
  await ev(()=>{openPanel('forge',citizens[4]);actionDo('forgePick:2');actionDo('preview')})
  await snap('forge')
  await ev(()=>{refine(()=>0)})
  await sleep(780);await snap('ritual')
  await sleep(1720);await snap('success')
  console.log(await ev(()=>[panel,G.bag,forging,panData.result]))
  if(process.env.ALL){
  for(let i=1;i<=10;i++){
    await p.evaluate(i=>{enter(i,areas[i].x,areas[i].y,true);noticeTime=0;G.clock=2000},i)
    await snap('land'+i)
  }}
  assert.deepEqual(err,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// Automated session on the map. No free refills during a trial. Prices and elapsed
// shopping time are charged for replacements after the trip back to the merchant.
let fseed=896
Math.random=()=>((fseed=(Math.imul(1664525,fseed)+1013904223)>>>0)/4294967296)
const zero=Date.now()
Date.now=()=>zero+round(now*1000)
save=record=effect=burst=toast=floating=impactFeedback=tone=creatureFX=deathFx=footsteps=()=>{}
const saleValue=()=>G.bag.reduce((n,o)=>n+(isMatter(o.id)?o.n*priceFor(o.id):0),0)
const fieldReports=[]
const avgDate=now
for(const branch of [1,2,3])for(const group of [1,3,5]){
  console.log('field',branch,group)
  resetState(fresh())
  G.level=35;G.points=0;G.base[3]+=45;G.base[4]+=67;G.branches[branch]=35;G.main=branch;G.talents=30
  G.worn[0]='lens~3'
  for(const id of ['gear22','gear23','gear24','gear25','gear26'])G.worn[items[id].slot]=id+'~3'
  G.done=G.finalBoss=true
  const initialGold=G.gold=20000000
  G.bag=[{id:'hp3',n:450},{id:'mp3',n:450}]
  updateStats();G.hp=st.hp;G.mp=st.mp
  let start=now,walked=0,death=0,kills=0,full=0,coins=0,gear=0,bus=0,exp=0,respawn=0
  let used=[0,0],dropped=[0,0],taken=[0,0]
  const tick=(dt=.05)=>{
    if(panel==='won')closePanel()
    if(paused&&!gameOver)throw Error(panel)
    simulate(dt)
  }
  const goTo=p=>{
    path=route(G,p,true)
    const before=now
    for(let k=0;k<1900&&path.length&&!gameOver;k++)tick()
    walked+=now-before
    stopPath()
  }
  const originalKill=kill
  kill=m=>{
    kills++;exp+=levelYield(m,34)
    originalKill(m)
    for(const o of G.boxes.at(-1).goods){
      if(o.id==='hp3')dropped[0]++
      if(o.id==='mp3')dropped[1]++
    }
  }
  const attacks=[...chapters[branch],0,1,2].filter(i=>learnable(i)&&spells[i].f&&i!==37).sort((a,b)=>spells[b].f-spells[a].f)
  attacks.push(5)
  goTo(areas[10])
  const pack=group===3?1:group===5?2:0
  const locals=monsters.filter(m=>m.zone===10&&!m.elite&&m.kind!==3&&(m.pack||0)===pack)
  assert(locals.length>=group)
  let t=0
  while(now-start<900 && ++t<400){
    if(gameOver){death++;revive();goTo(areas[10]);continue}
    const live=locals.filter(m=>!m.dead).sort((a,b)=>dst(G,a)-dst(G,b))
    if(!live.length){tick();respawn+=.05;t--;continue}
    const fight=live.slice(0,group)
    if(dst(G,fight[0])>415){
      const p=stepAt(fight[0],ang(fight[0],G),342)
      goTo(onFloor(null,p.x,p.y)?p:fight[0])
    }
    const end=now+49
    while(!gameOver&&now<end&&(fight.some(m=>!m.dead)||monsters.some(m=>m.active&&!m.dead))){
      target=monsters.filter(m=>m.active&&!m.dead).sort((a,b)=>a.hp-b.hp)[0]||fight.find(m=>!m.dead)
      if(!cast&&!voltage&&now>=locks){
        const order=group>1?[...attacks.filter(i=>spells[i].rad||i===23),...attacks]:attacks
        if(G.hp<st.hp*.78&&guardEnd<now)order.unshift(3)
        const id=order.find(i=>cd[i]<=now&&G.mp>=spells[i].mp&&(spells[i].range||spells[i].rad)>=dst(G,target))
        if(id!=null){stopPath();skill(id,target)}
        else if(!path.length&&dst(G,target)>410)walkTo(target)
      }
      if(target&&dst(G,target)<225&&!path.length&&dst(G,fight[0].home)<950)move(G,ang(target,G),300*movementRate()*(cast?.42:1),.05)
      if(now>=cd[6]){
        const k=G.hp<st.hp*.52?0:G.mp<st.mp*.29?1:-1
        if(k>=0){potion(k?'mp3':'hp3');if(cd[6]>now)used[k]++}
      }
      tick()
    }
    if(gameOver)continue
    for(const b of G.boxes.slice().sort((a,b)=>dst(G,a)-dst(G,b))){
      if(dst(G,b)>800)continue
      if(dst(G,b)>95)goTo(b)
      if(!G.boxes.includes(b)||dst(G,b)>108||gameOver)continue
      for(const o of b.goods){
        if(!lootStack(o)){full++;continue}
        if(o.id==='gold')coins+=o.n
        if(o.id==='bus')bus++
        if(o.id==='hp3')taken[0]++
        if(o.id==='mp3')taken[1]++
        if(items[o.id].slot>=0)gear++
      }
      G.boxes=G.boxes.filter(v=>v!==b)
      for(let j=0;j<8;j++)tick()
    }
    for(let j=0;j<10;j++)tick()
  }
  kill=originalKill
  if(gameOver){revive();death++}
  goTo(citizens[0])
  const sales=saleValue()
  const bought=used.map((n,k)=>max(0,n-taken[k]))
  const potCost=(bought[0]+bought[1])*20000
  if(dst(G,citizens[0])<=207){
    openPanel('shop',citizens[0])
    for(let k=0;k<2;k++)if(bought[k]){
      const id=k?'mp3':'hp3'
      mode=id;panData={qty:bought[k],confirmed:true}
      shopAction('buy',id,0)
    }
    closePanel()
    assert.equal(G.gold,initialGold+coins-potCost)
  }
  const elapsed=round(now-start)+8
  fieldReports.push({branch,group,elapsed,walked:round(walked),respawn:round(respawn),kills,death,coins,sales,gear,bus,used,dropped,taken,bought,potCost,full,
    xpHour34:round(exp*3600/elapsed),netHour:round((coins+sales-potCost)*3600/elapsed)})
}
console.log(JSON.stringify(fieldReports))

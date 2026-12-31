assert(valid(G))
assert.equal(G.level,1)
assert.equal(G.points,10)
assert.deepEqual(G.base,[50,50,70,70,50])
assert.equal(localStorage.getItem('Velmora:slot:87'),'old87')
assert(!valid({...fresh(),version:9}))
assert(!valid({...fresh(),worn:[...fresh().worn,null]}))
assert(!valid({...fresh(),bar:[27,...Array(22).fill(null)]}))
assert(!valid({...fresh(),points:11}))
assert.equal(new Set(monsters.map(q=>q.species)).size,35)
assert(monsters.every(m=>!m.active))
const nextLevel=()=>{xp(need());assert(valid(G))}
for(let z=0;z<=10;z++){
 enter(z,areas[z].x,areas[z].y)
 for(let i=0;i<2;i++)frame((z*2+i+1)*20)
 assert(monsters.every(m=>!m.active))
}
console.log('World rendered: city + 10 areas. Old save isolated. Passive monsters ok.')
resetState(fresh())
openPanel('character')
actionDo('pickStat:4')
quickAction(true)
assert.equal(G.base[4],50) // onaylanana kadar taslak
actionDo('statApply')
assert.equal(G.base[4],60)
assert.equal(G.points,0)
closePanel()
assert(meets(items.branch)&&!meets(items.soul))
for(let n=1;n<=5;n++){
 if(n>1)nextLevel()
 assert.deepEqual(groupSkills(0),Array.from({length:n},(_,i)=>i))
 assert.deepEqual(G.bar,[0,...Array(22).fill(null)]) // bara kendiliğinden konmaz
}
assert(!learnable(14)&&!learnable(7)&&G.main===0)
assert(!chooseBranch(4))
openPanel('branch')
actionDo('branchPick:2')
actionDo('branchYes')
assert(G.main===2&&learnable(14)&&learnable(15)&&!learnable(16)&&!learnable(7)&&!learnable(8))
for(let l=6;l<=TOPLEVEL;l++){
 nextLevel()
 for(const i of chapters[2])assert.equal(learnable(i),spells[i].lvl<=l)
 assert(chapters[1].concat(chapters[3]).every(i=>!learnable(i)))
}
assert.equal(G.points,57)
assert(G.level===20&&G.xp===0)
xp(99999);assert(G.level===20&&G.xp===0)
assert(G.bar.every((v,k)=>v===(k?null:0)))
openPanel('skills')
actionDo('leaf:2')
bindKey(21,20)
assert(valid(G))
save()
assert.equal(loadSave().bar[21],20)
assert.equal(G.bar.filter(i=>i===20).length,1)
G.gold=9999
closePanel()
openPanel('branch')
actionDo('branchPick:1')
actionDo('branchYes')
assert(G.main===2&&G.gold===9999)
closePanel()
enter(0,citizens[1].x,citizens[1].y+88,true)
openPanel('skills',citizens[1])
actionDo('askPath:1')
actionDo('branchPick:1')
actionDo('branchYes')
assert.equal(G.gold,9999-fee())
assert(G.main===1&&learnable(13)&&!learnable(20)&&G.bar.every(i=>i===null))
assert(valid(G))
console.log('Level 1–20, single branch, spells by level, paid change, 23 slots ok')
closePanel()
assert.equal(catalog.length,52)
assert.equal(retired.length,38)
assert.equal(new Set(catalog.map(a=>relic(a[0]))).size,52)
for(const [id,name,slot,g,species,art,req,bonus] of [...catalog,...retired]){
 const v=items[id],src=fieldDrops[species]
 if(g>=2)assert(![...Object.values(fieldDrops),...Object.values(eliteDrops)].some(p=>p[id]>0),id+' haritada düşmemeli')
 else if(!retired.some(r=>r[0]===id))assert(Object.values(fieldDrops).some(pool=>pool[id]>0)||Object.values(eliteDrops).some(pool=>pool[id]>0),id)
 assert(gearTip(id).includes(name))
 assert(!gearTip(id).includes('undefined'))
 const tmp=fresh()
 tmp.level=TOPLEVEL
 tmp.points=statBudget(TOPLEVEL)
 if(g>2)continue // kaldırılmış eski kademeler: düşmez, satılmaz, sıfırlamadan sonra kimsede yok
 if(req.length){
   const [a,b]=req[0]
   tmp.base[3]=a;tmp.base[4]=b
   tmp.points-=a+b-120
   assert(tmp.points>=0)
   assert(!meets(v,{...tmp,base:[50,50,70,a-1,b]}))
   if(req[1])assert(meets(v,{...tmp,base:[50,50,70,...req[1]]}))
 }
 if(v.level)assert(!meets(v,{...tmp,level:v.level-1}))
 tmp.worn[slot]=id
 assert(valid(tmp),id)
}
resetState(fresh())
openPanel('bag')
put('dragon')
equip(2)
assert.equal(G.worn[0],'oak')
put('branch')
G.points=0;G.base[4]=60
equip(3)
assert.equal(G.worn[0],'branch')
assert(valid(G))
put('mat_1',2)
assert(count('mat_1')===2&&G.bag.length===5)
for(const p of ['bag','skills','character','map','menu','options','guide','shop','bank','help']){
  openPanel(p);closePanel()
}
console.log('52 active + 38 retired items, wear gates, tooltips, 12 slots, 10 panel builders ok')
const z=3
enter(z,areas[z].x,areas[z].y)
const testMob=monsters.find(m=>m.species==='spider'&&!m.elite)
Object.assign(G,{x:testMob.x+100,y:testMob.y})
hurt(testMob,4,'#fff')
const h=testMob.hp
G.x=testMob.x+1800
think(testMob,.3)
assert(testMob.active&&testMob.hp===h)
think(testMob,4.2)
assert(!testMob.active&&testMob.hp===h)
now+=4
think(testMob,.05)
assert(testMob.hp>h&&testMob.hp<testMob.maxhp)
G.x=testMob.x+100
kill(testMob)
assert(G.boxes.length===1&&G.boxes[0].goods[0].id==='gold')
assert(valid(G))
expireLoot(Date.now()+61000)
assert(!G.boxes.length)
console.log('Leash grace, disengage, gradual regeneration, timed loot ok')
let seed09=9
const random09=()=> (seed09=(Math.imul(1664525,seed09)+1013904223)>>>0)/4294967296
let draws=0
for(const table of [fieldDrops,eliteDrops])for(const [species,weights] of Object.entries(table)){
 const expected=chances(tierOf(species),table===eliteDrops,species)
 for(let g=0;g<5;g++){
  const sum=Object.entries(weights).reduce((t,[id,v])=>items[id].grade===g?t+v:t,0)
  assert(Math.abs(sum-(expected[g]||0))<1e-7)
 }
 const m=monsters.find(q=>q.species===species)
 const sim={...m,elite:table===eliteDrops}
 let gearCount=0
 for(let n=0;n<5000;n++){
  const goods=lootFor(sim,random09)
  assert(goods[0].id==='gold'&&goods[0].n>0)
  const lot=goods.filter(o=>items[o.id].slot>=0)
  assert(lot.length<=1)
  if(lot.length){assert(weights[lot[0].id]);gearCount++}
  draws++
 }
 assert(Math.abs(gearCount/50-expected.reduce((a,b)=>a+b))<3)
}
assert.equal(fieldDrops.emperor.gear68,undefined)
assert.equal(fieldDrops.alpha.gear65,6)
assert.deepEqual(fieldDrops.moth,fieldDrops.spider)
console.log(draws,'draws. Gold, odds and native drops ok')
assert.equal(localStorage.getItem('Velmora:slot:87'),'old87')
// Check inventory pressure, consecutive looting and NPC currencies.
resetState(fresh())
for(let n=0;n<25;n++)put('branch')
put('mat_1',1)
assert.equal(G.bag.length,28)
const sample={id:++G.dropId,zone:G.zone,x:G.x,y:G.y,kind:'box',until:Date.now()+60000,goods:[{id:'gold',n:9},{id:'gear64',n:1},{id:'mat_1',n:2},{id:'hp',n:1}]}
G.boxes.push(sample)
openPanel('loot',sample)
quickAction()
assert.equal(G.gold,5009)
assert.equal(count('hp'),9)
assert.equal(count('mat_1'),3)
assert.deepEqual(sample.goods,[{id:'gear64',n:1}])
quickAction()
assert.equal(G.gold,5009)
removeAt(3)
quickAction()
assert(!G.boxes.length && G.bag.length===28)
openPanel('shop',citizens[0])
actionDo('buy:hp')
assert.equal(G.gold,5009)
actionDo('pickPotion:hp');actionDo('buyCancel');actionDo('buy:hp')
assert.equal(G.gold,5009)
actionDo('pickPotion:hp');actionDo('buy:hp')
assert.equal(G.gold,4009)
assert.equal(count('hp'),10)
assert(valid(G))
closePanel()
resetState(fresh())
G.base[3]=80
G.points=0
G.worn[9]='gear63'
assert(!meets(items.lens))
assert(valid(G))
const saved={...fresh(),level:20,points:67,pin:'lens'}
assert(valid(saved))
resetState(saved)
openPanel('map')
assert(!paused)
closePanel()
assert(loadSave().pin==='lens')
assert.equal(localStorage.getItem('Velmora:slot:87'),'old87')
console.log('Full inventory, repeat F, stacking, NPC confirmation and persistent map pin ok')

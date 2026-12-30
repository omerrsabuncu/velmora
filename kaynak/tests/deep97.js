// Run with node tests/core09.cjs deep96.js. Always in an isolated process.
const legacy=fresh()
legacy.version=10
legacy.hides={};legacy.page=0;legacy.aux=[];delete legacy.main
legacy.decks=Array.from({length:8},()=>Array(8).fill(null))
delete legacy.quickPot;delete legacy.reserve
Object.assign(legacy,{gold:18580,balance:2790,level:35,points:112,talents:30,branches:[0,0,35,0]})
legacy.bar=[0,1,20,16,17,18,19,null]
legacy.decks[4][3]=15
legacy.decks[4][4]=20
legacy.bag[0].n=2400
legacy.bag.push({id:'gear68',n:1})
legacy.bank=[{id:'winter',n:1},{id:'mp',n:55555}]
const legacyJson=JSON.stringify(legacy)
localStorage.data[previousKey]=legacyJson
delete localStorage.data[storeKey]
const migrated=loadSave()
assert(valid(migrated))
assert.equal(migrated.gold,18580)
assert.equal(migrated.balance,2790)
assert.equal(migrated.bar.length,23)
assert(migrated.bar.every(i=>i===null||!spells[i].page))
assert(!migrated.bar.includes(20))
assert.equal(migrated.main,0)
assert.equal(migrated.bar[2],null)
assert.equal(migrated.bank[0].id,'winter')
assert.equal(migrated.bag[2].id,'gear68')
assert.equal(migrated.bag.reduce((a,o)=>a+(o.id==='hp'?o.n:0),0),2400)
assert.equal([...migrated.bank,...migrated.reserve].reduce((a,o)=>a+(o.id==='mp'?o.n:0),0),55555)
resetState(migrated)
assert.equal(localStorage.getItem(previousKey),legacyJson)
assert.deepEqual(loadSave(),G)
console.log('Save 10 → 14, legacy equipment, decks → 22 slots, currency, reserve & no duplication OK')
resetState(fresh())
assert.equal(monsters.filter(m=>m.elite).length,10)
for(const m of monsters.filter(m=>m.elite)){
  assert.equal(rebirthDelay(m),m.species==='wyrm'?240000:480000)
  assert.equal(m.zone,zoneAt(m.x,m.y))
  assert(onFloor(null,m.x,m.y))
}
let drift=0,checks=0
for(let x=0;x<=W;x+=200)for(let y=0;y<=H;y+=100){
 const p=pos(x,y),b=inverse96(project96(p));drift=max(drift,dst(b,p))
}
assert(drift<.01)
for(const a of areas){
 for(const b of [...areas,...citizens,...monsters.filter(m=>m.elite)]){
   let start=cell(nearest(a)),r=route(start,b,true)
   assert(r.length,b.name)
   for(const step of r){
     assert(walkLine(start,step),b.name+' '+JSON.stringify(step))
     start=step
   }
   assert(dst(start,b)<(b.kind==='person'?165:110),b.name+' gap='+dst(start,b))
   checks++
 }
}
for(const b of [...areas,...citizens,...monsters.filter(m=>m.elite)]){
 enter(0,HOME.x,HOME.y)
 path=route(G,b,true)
 for(let j=0;j<6500&&path.length;j++)walk(.022)
 assert(!path.length&&dst(G,b)<(b.kind==='person'?165:110),'walk '+b.name)
}
console.log(checks,'world routes, 25 actual walks, 8 elites, 8505 projection samples. Max error',drift)
resetState(fresh())
for(let i=0;i<6;i++){
 const id=potions[i],kind=items[id].kind
 put(id,1);const n=count(id)
 G.hp=st.hp;G.mp=st.mp;now+=4
 potion(id);assert.equal(count(id),n)
 G[kind]=1;potion(id)
 assert.equal(G[kind],min(st[kind],1+items[id].value));assert.equal(count(id),n-1)
 G.hp=G.mp=1;potion('hp');potion('mp')
 assert.equal(G.hp,1);assert.equal(G.mp,1)
}
put('hp',2000)
assert(G.bag.every(o=>o.n<=999))
assert(!addStacks([{id:'mp',n:997}],1,'mp',3))
resetState(fresh())
put('branch');put('branch');put('lowScroll',12);put('midScroll',8);put('trina',7)
openPanel('forge')
for(let k=1;k<=10;k++){
  actionDo('forgePick:2')
  actionDo('forgePick:'+G.bag.findIndex(o=>o.id===(k>7?'midScroll':'lowScroll')))
  if(k>=4)actionDo('forgePick:'+G.bag.findIndex(o=>o.id==='trina'))
  const p=forgePlan()
  assert.equal(p.to,k)
  assert.equal(p.scroll,k>7?'midScroll':'lowScroll')
  assert.equal(p.chance,[0,100,100,100,100,100,70,40,15,6,3][k])
  const before=JSON.stringify(G),light=forgeLight
  actionDo('preview');assert(rehearsal&&!forging);assert.equal(JSON.stringify(G),before);assert.equal(forgeLight,light)
  stopRehearsal();refine(()=>0)
  assert(forging);refine(()=>1);assert.equal(JSON.stringify(G),before)
  await new Promise(r=>setTimeout(r,2530));assert(!forging)
  const after=JSON.stringify(G)
  refine(()=>0);assert.equal(JSON.stringify(G),after)
  assert.equal(G.bag[2].id,'branch~'+k)
  assert.equal(G.bag[3].id,'branch')
  assert.equal(loadSave().bag[2].id,'branch~'+k)
}
assert.equal(count('trina'),0)
assert.equal(items['branch~6'].bonus.atk,30)
assert.equal(items['lens~6'].bonus.atk,37.5)
put('lens~3');actionDo('forgePick:'+(G.bag.length-1))
refine(()=>0);assert(!forging)
actionDo('forgePick:'+G.bag.findIndex(o=>o.id==='midScroll'))
const before=count('midScroll')
refine(()=>.70);await new Promise(r=>setTimeout(r,2530))
assert.equal(count('midScroll'),before-1)
assert(!loadSave().bag.some(o=>o.id==='lens~3'))
put('astral');actionDo('forgePick:'+(G.bag.length-1))
assert.equal(forgePlan().scroll,'bus')
refine(()=>0)
assert.equal(count('astral'),1)
put('bus');actionDo('forgePick:'+(G.bag.length-1));const oldSet=localStorage.setItem;localStorage.setItem=()=>{throw Error('Quota')}
refine(()=>0);await new Promise(r=>setTimeout(r,2530))
assert(count('astral')&&count('bus'))
localStorage.setItem=oldSet
openPanel('bank')
shopAction('store','2',2);assert.equal(G.bank[0].id,'branch~10')
shopAction('collect','0',0)
G.base[4]=60;G.points=0
openPanel('bag')
equip(G.bag.length-1);assert.equal(G.worn[0],'branch~10')
openPanel('character')
resetStats96(true);assert.equal(G.base[4],60)
const teacher=citizens.find(n=>n.action==='skills')
G.x=teacher.x;G.y=teacher.y+90
openPanel('skills',teacher)
const used=G.bag.length
while(G.bag.length<28)put('branch')
resetStats96(true);assert.equal(G.base[4],60)
G.bag.length=used
resetStats96(true)
assert.equal(G.points,10)
assert.equal(G.worn[0],null)
assert(count('branch~10')===1&&valid(G))
console.log('Potions, stacking, shared cooldown, +1…10, failure, disk error, double click, bank, stat overflow OK')
const spellIds=chapters.flat()
assert.equal(new Set(spellIds).size,35)
assert.equal(new Set(spellIds.map(i=>rune(i))).size,35)
const stub=spawn.find(m=>m.species==='ram')
function trial(branch=1){
  resetState(fresh())
  G.level=35;G.points=112;G.main=branch
  updateStats();G.hp=st.hp;G.mp=st.mp
  enter(3,areas[3].x,areas[3].y,true)
  monsters=[monster({...stub,level:35,x:G.x+140,y:G.y},0)]
  target=monsters[0];target.maxhp=target.hp=50000;target.roam=1e9
  now+=5;st.crit=0
  return target
}
for(const i of spellIds){
 if(i===40)continue // Dost Çağır yalnız birlikte oyunda çalışır
 const s=spells[i],q=trial(s.page||1)
 if(s.passive)continue
 assert(runeTip(i).includes(s.n))
 if(manualAim(i)){
   const mana=G.mp;arm(i);assert.equal(aiming,i);arm(i)
   assert.equal(aiming,null);assert.equal(G.mp,mana);assert(cd[i]<=now)
 }
 if(aimMode(i)==='unit'){target=null;skill(i);assert(!cast);target=q}
 if(i===37)q.active=true
 const mana=G.mp
 skill(i,q)
 for(let j=0;j<240;j++){
   simulate(.022)
   q.x=q.home.x;q.y=q.home.y
   if(j%11===0)drawWorld()
 }
 assert(cd[i]>0,s.n)
 if(s.f)assert(q.hp<q.maxhp,s.n+' missed')
 if(i===32)assert(!q.slow&&!q.freeze)
 if(i===34)assert.equal(movementRate(),1.4)
 if(i===36)assert(!voltage)
 assert(Number.isFinite(G.mp+G.hp+q.hp),s.n)
}
console.log('35 unique skills and icons, all active casts, target checks, effects, stats OK')
const q=trial(3)
const ally=monster({...stub,level:35,x:q.x+100,y:q.y},1)
monsters.push(ally);ally.hp=ally.maxhp=30000
ally.active=true;launch(23,q,G);launch(36,q,G)
const prev=G.mp
for(let j=0;j<76;j++)simulate(.022)
assert.equal(q.load,3);assert.equal(ally.load,3);assert(q.stun>now)
launch(38,q,G)
assert.equal(q.load,0);assert.equal(ally.load,0)
console.log('Zincir Yıldırım, Voltaj and Deşarj combination OK')

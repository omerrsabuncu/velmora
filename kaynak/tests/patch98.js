// V0.9.7 sonrası güncellemenin kontrol listesi. node tests/core09.cjs patch98.js
const kinds={weapon:catalog.filter(a=>a[2]===0),armor:catalog.filter(a=>[2,3,4,5,6].includes(a[2])),jewel:catalog.filter(a=>[1,7,9,11].includes(a[2]))}
assert.deepEqual([kinds.weapon.length,kinds.armor.length,kinds.jewel.length,potions.length,scrolls.length,matters.length],[6,30,16,6,4,10])
assert.equal(catalog.length+potions.length+scrolls.length+matters.length,72)
for(const g of [0,1,2])for(const paper of [true,false]){
  const set=catalog.filter(a=>a[3]===g&&a[2]<=6&&a[2]!==1&&isPaper(a[0])===paper)
  assert.deepEqual(set.map(a=>a[2]).sort(),[0,2,3,4,5,6]);assert(items[set.find(a=>a[2]===0)[0]].name.includes(paper?'Asa':'Scepter'))
}
for(const g of [0,1,2])for(const s of [2,3,4,5,6]){const [p,n]=[true,false].map(k=>catalog.find(a=>a[3]===g&&a[2]===s&&isPaper(a[0])===k));assert(items[p[0]].bonus.def<items[n[0]].bonus.def)}
for(const s of [1,7,9,11])assert.equal(catalog.filter(a=>a[2]===s).length,4)
assert(retired.every(a=>![...Object.values(fieldDrops),...Object.values(eliteDrops)].some(p=>p[a[0]])))
console.log('72 items, 6 full sets, paper defence lower, retired items never drop')
// Bölge eşlemesi: gerçek ganimet ve fiyat
const prices=[1000,2000,3000,5000,9000,14000,20000,28000,38000,50000]
for(const [z,list] of habitats.entries())for(const [species] of list){
  const m={species,elite:false},seen=new Set()
  for(let n=0;n<400;n++)for(const e of [false,true])for(const o of lootFor({...m,elite:e&&!!eliteDrops[species]}))if(isMatter(o.id))seen.add(o.id)
  assert.deepEqual([...seen],['mat_'+z]);assert.equal(priceFor('mat_'+z),prices[z-1])
}
console.log('10 regions, normal, elite and boss give the same material')
// Eski kayıt
function v12(extra={}){
  const s=fresh();s.version=12;for(const k of ['main'])delete s[k]
  return Object.assign(s,{hides:{},page:0,aux:[],decks:Array.from({length:8},()=>Array(8).fill(null)),bar:[0,...Array(7).fill(null)]},extra)
}
let s=v12({hides:{spider:4,moth:3,mantis:2}}),raw=JSON.stringify(s)
localStorage.data={'Velmora:slot:097':raw}
let a=loadSave();assert(valid(a));assert.equal(a.bag.find(o=>o.id==='mat_3').n,9);assert.equal(9*priceFor('mat_3'),27000)
G=a;save();G=loadSave();assert.equal(count('mat_3'),9);assert.equal(localStorage.data['Velmora:slot:097'],raw)
s=v12({hides:{wolf:2500,frost:5,eye:7},bag:Array.from({length:27},()=>({id:'branch',n:1})),bank:[{id:'dragon',n:1}],worn:[...fresh().worn],pin:null})
s.level=35;s.xp=0;s.points=112;s.talents=0;s.branches=[0,20,25,20];s.decks[4]=[8,9,28,29,null,null,null,null];s.aux=[2];s.decks[2]=[15,16,32,9,null,null,null,null];s.bar=[0,1,2,3,4,8,null,null]
s=JSON.parse(JSON.stringify(s));a=migrate(s);assert(valid(a))
const all=id=>[...a.bag,...a.reserve].reduce((n,o)=>n+(o.id===id?o.n:0),0)
assert.deepEqual(['mat_1','mat_8','mat_10'].map(all),[2500,5,7]);assert.equal(a.bag.length,28);assert.equal(a.bank[0].id,'dragon')
assert.deepEqual(a.bar.slice(0,8),[0,1,2,3,4,8,null,null]);assert.deepEqual(a.bar.slice(8,14),[15,16,32,9,28,29]);assert.equal(a.main,2)
resetState(a);enter(0,HOME.x,HOME.y,true);openPanel('bank',{});G.bag.length=0;actionDo('recover');assert(!G.reserve.length&&count('mat_1')===2500-999&&count('mat_8')===5)
console.log('Old saves: totals kept, full bag waits in storage, original untouched, one-time')
// Ana dal
for(const main of [1,2,3]){
  resetState(fresh());G.level=35;G.points=112;G.talents=5;G.main=main;G.branches=[0,20,20,20];updateStats()
  assert.deepEqual([7,14,21].map(i=>eligible(i)),[1,2,3].map(p=>p===main));assert(eligible(8)&&eligible(15)&&eligible(22))
  assert.equal(st.speed,main===2?10:0)
  assert.equal(castTime(22)<spells[22].cast,main===3)
}
assert(passiveLock(14).includes('Glacier olmalı')&&passiveLock(14).includes('Şu an Lightning seçili'))
// Ses yalnız puan eklenince
let clicks=0;playFX=n=>{if(n==='menu')clicks++}
resetState(fresh());openPanel('character');clicks=0;actionDo('stat:0');assert.equal(clicks,1);statDraft[0]=10;actionDo('stat:0');assert.equal(clicks,1);closePanel()
G.level=6;G.points=25;G.talents=1;G.branches=[0,6,0,0];G.main=1;openPanel('skills');leaf=1;clicks=0;invest(1);assert.equal(clicks,0);leaf=2;invest(2);assert.equal(clicks,1);invest(2);assert.equal(clicks,1)
console.log('Main branch passives and point sounds ok')
// Dükkân: iptal, bakiye, dolu çanta
for(const [shop,id] of [['shop','hp3'],['scrolls','lowScroll']]){
  resetState(fresh());openPanel(shop,{});G.gold=100000
  actionDo('buy:'+id);assert.equal(G.gold,100000)
  actionDo('pickPotion:'+id);actionDo('qty:1');actionDo('buyCancel');assert.equal(G.gold,100000);assert.equal(count(id),0)
  actionDo('pickPotion:'+id);actionDo('qty:1');actionDo('buy:'+id);assert.equal(count(id),2);assert.equal(G.gold,100000-2*items[id].price)
  G.gold=1;actionDo('pickPotion:'+id);actionDo('buy:'+id);assert.equal(G.gold,1);assert.equal(count(id),2)
  G.gold=9e6;G.bag=Array.from({length:28},()=>({id:'branch',n:1}));actionDo('buy:'+id);assert.equal(G.gold,9e6);assert.equal(G.bag.length,28)
}
console.log('Shops: one step, cancel, poor and full bag never charge')
// Bölgeye özel ganimet: her parça tek bölgeden, kademe bölge seviyesine göre
{
  const where={}
  for(const table of [fieldDrops,eliteDrops])for(const [sp,pool] of Object.entries(table)){
    const z=artIndex[sp].zone
    for(const id in pool){(where[id]??=new Set()).add(z);assert(items[id].grade<=regionGrade(z)+(sp==='alpha'?1:0),id)}
    assert(Object.keys(pool).length<=7)
  }
  for(const [id] of catalog)assert.equal(where[id]?.size,1,id)
  for(const [z,l] of habitats.entries())for(const [sp] of l)for(const e of [false,true])for(const [id] of extras(sp,e)){
    if(z<=4)assert.equal(id,'lowScroll');else if(z<=7)assert.equal(id,'midScroll')
  }
  console.log('Regional loot: every piece has one home, grades follow region level')
}
// Yuva taşıma, takas ve depo
{
  resetState(fresh());G.bag=[{id:'hp',n:7},{id:'branch~3',n:1}];G.bank=[{id:'mat_2',n:44}]
  let c=seat(G.bag,28);assert.deepEqual([c[0].id,c[1].id],['hp','branch~3'])
  const [hp,br]=G.bag,mt=G.bank[0]
  assert(moveStack(G.bag,hp,G.bag,20));c=seat(G.bag,28);assert(c[0]===null&&c[20]===hp&&c[1]===br)
  assert(moveStack(G.bag,hp,G.bag,1));c=seat(G.bag,28);assert(c[1]===hp&&c[20]===br)
  assert(moveStack(G.bag,br,G.bank,47));assert(G.bag.length===1&&seat(G.bank,48)[47]===br)
  seat(G.bank,48);assert(moveStack(G.bag,hp,G.bank,0));assert(seat(G.bag,28)[1]===mt&&mt.n===44&&seat(G.bank,48)[0]===hp&&hp.n===7)
  assert(moveStack(G.bank,br,G.bag,1));assert(seat(G.bag,28)[1]===br&&seat(G.bank,48)[47]===mt&&br.id==='branch~3')
  assert(!moveStack(G.bag,br,G.bag,28)&&!moveStack(G.bag,br,G.bag,1))
  assert(valid(G));save();const s=loadSave();assert(seat(s.bag,28)[1].id==='branch~3'&&seat(s.bank,48)[47].n===44)
  G.bag=Array.from({length:28},(_,k)=>({id:'branch',n:1,at:k}));assert(moveStack(G.bag,G.bag[3],G.bank,0));assert(G.bag.length===28&&G.bag.some(o=>o===hp)&&valid(G))
  console.log('Move, swap, bag and storage exchange keep counts and survive reload')
}
// Örs: dokuz kare, sonuçta sol ve orta boş, yeni denemede her şey yeniden
{
  resetState(fresh());G.bag=[{id:'branch~7',n:1},{id:'midScroll',n:2},{id:'trina',n:1}];openPanel('forge')
  forgeDrop(G.bag[1],'8');assert(panData.scroll==='midScroll'&&panData.scrollAt===8)
  forgeDrop(G.bag[2],'8');assert(panData.trinaAt===8&&panData.scrollAt!==8);forgeDrop(G.bag[1],'2');assert.equal(panData.scrollAt,2)
  forgeDrop(G.bag[0],'2');assert(!panData.piece);forgeDrop(G.bag[0],'piece');assert(forgePlan().to===8)
  const before=JSON.stringify([G.bag,G.gold]);actionDo('preview');await new Promise(r=>setTimeout(r,2530))
  assert(panData.trial&&!panData.piece&&!panData.scroll&&!panData.trina&&!forgePlan());assert.equal(JSON.stringify([G.bag,G.gold]),before);assert.equal(forgeLight,null)
  refine(()=>0);assert(!forging)
  forgeDrop(G.bag[0],'piece');assert(!panData.result&&!panData.scroll);refine(()=>0);assert(!forging)
  forgeDrop(G.bag[1],'0');refine(()=>0);assert(forging);await new Promise(r=>setTimeout(r,2530))
  assert(count('branch~8')===1&&count('midScroll')===1&&panData.win&&!panData.piece&&!panData.scroll);closePanel()
  console.log('Forge: nine sockets, cleared after preview and result, preview is free')
}
for(let z=1;z<=10;z++){
  const list=regionLoot(z),all=new Set(habitats[z].flatMap(([s])=>[...Object.keys(fieldDrops[s]),...Object.keys(eliteDrops[s]||{})]))
  assert.equal(new Set(list).size,list.length);for(const id of all)assert(list.includes(id));assert(list.includes('mat_'+z))
}
console.log('Region loot list is complete and has no repeats')
{
  resetState(fresh());G.bag=[{id:'branch~7',n:1},{id:'midScroll',n:2},{id:'trina',n:1}]
  const anvil=citizens.find(o=>o.t===22)||{};const empty=()=>!panData.piece&&!panData.scroll&&!panData.trina&&!panData.result&&!rehearsal
  openPanel('forge',anvil);for(const j of [0,1,2])forgePick(j);assert(panData.piece&&panData.scroll&&panData.trina)
  closePanel();openPanel('forge',anvil);assert(empty())
  forgePick(0);actionDo('preview');closePanel();openPanel('forge',anvil);assert(empty())
  forgePick(0);actionDo('preview');await new Promise(r=>setTimeout(r,2530));assert(panData.trial);closePanel();openPanel('forge',anvil);assert(empty())
  assert(count('branch~7')===1&&count('midScroll')===2);closePanel();console.log('Forge always opens empty')
}

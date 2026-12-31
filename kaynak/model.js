const gearSlots = [
  'Silah',
  'Kemer',
  'Baş',
  'Gövde',
  'Bacak',
  'Ayak',
  'Eldiven',
  'Küpe I',
  'Küpe II',
  'Yüzük I',
  'Yüzük II',
  'Kolye',
]
const qualities = ['#eadfc6', '#7fc9ff', '#cc93ff', '#ffb04e', '#ff6458'],
  ranks = ['Low Class', 'Middle Class', 'High Class', 'Unique', 'Mythic']
const stats = ['STR', 'HP', 'DEX', 'INT', 'MP']
const statHelp = [
  'Her puan +1 savunma.',
  'Her puan +12 azami can.',
  'Her 5 puan +%1 kritik vuruş ihtimali.',
  'Her puan +6 mana. Mana yenilenmesini ve büyü gücünü artırır.',
  'Büyü gücü. Her puan hasarı artırır, mana miktarından bağımsızdır.',
]
const initialBase = [50,50,70,70,50]
const statBudget = level => 10 + 3*(level-1)
const item = (name,icon,price,desc) => ({name,icon,price,desc,slot:-1,grade:0,bonus:{}})
const items = {gold:item('Coin',29,1,'1 GB = 100 milyon coin')}
const potions=['hp','mp','hp2','mp2','hp3','mp3']
const scrolls=['lowScroll','midScroll','bus','trina']
for(const [i,id] of potions.entries()){
  const size=floor(i/2), kind=id.slice(0,2), value=[60,90,150,225,300,450][i]
  items[id]={...item(['Küçük','Orta','Büyük'][size]+(kind==='hp'?' Can':' Mana')+' İksiri',0,
    [1000,5000,20000][size],value+' '+kind.toUpperCase()+' yeniler · Ortak bekleme 3 sn'),kind,value,sprite:12+i}
}
for(const [i,id] of scrolls.entries()){
  items[id]={...item(['Çırak Parşömeni','Ustalık Parşömeni','Kutlu Parşömeni','Talih Mührü'][i],0,
    [11000,110000,2500000,60000000][i],['Low +1–7','Middle +1–7 veya Low +8–10',
      'High +1–10 veya Middle +8–10','+4 ve üstünde başarı şansını artırır.'][i]),sprite:18+i}
}
const isPot=id=>potions.includes(id)
const refinable=v=>v && [0,2,3,4,5,6].includes(v.slot)
const improve=[100,104,108,112,116,120,125,132,143,158,180]
const refineId=(id,plus)=>plus?items[id].baseId+'~'+plus:items[id].baseId
// Normalize per slot using the same weighted stat scale for every grade.
// Always derive from +0, even after a save/load or a vault transfer.
function gearBonus(name,slot,g,bonus,plus){
  const budget=[24,0,6,10,8,6,5][slot]
  const weights={atk:1,def:1,hp:1/8,mp:1/6,int:.65,power:1.3,crit:2,speed:1.5,ice:.56,electric:.56,flame:.56}
  const total=Object.entries(bonus).reduce((v,[k,n])=>v+n*(weights[k]||1),0)
  if(!budget)return bonus
  const unit=slot===0&&name.startsWith('Çırak')?1:budget*[1,1.25,1.5625,2.0625,2.7225][g]/total
  return Object.fromEntries(Object.entries(bonus).map(([k,n])=>[k,round(n*unit*improve[plus])/100]))
}
for(const [id,name,slot,grade,source,art,req,bonus] of [...catalog,...retired]){
  for(let plus=0;plus<=(refinable({slot})?10:0);plus++){
    items[plus?id+'~'+plus:id]={baseId:id,plus,name:name+(plus?' +'+plus:''),slot,grade,source,art,req,
      bonus:gearBonus(name,slot,grade,bonus,plus),price:[5000,25000,100000,250000,500000][grade],
      level:[0,0,20,20,20][grade]}
  }
}
// Her av bölgesinin tek malzemesi vardır. Bölgedeki bütün yaratıklar aynısını düşürür.
const matterNames=['Nehir İncisi','Altın Başak','Ay İpeği','Kül Postu','Ham Kehribar','Sis Nilüferi','Kırık Arma','Kırağı Kristali','Lav Camı','Kızıl Sancak Parçası']
const matters=matterNames.map((_,j)=>'mat_'+(j+1))
const matterOf=species=>'mat_'+min(artIndex[species].zone,10)
for(const [j,id] of matters.entries())
  items[id]={...item(matterNames[j],0,hideValue[TIER[j+1]],areas[j+1].name+' malzemesi. Potçu’ya satılır.'),matter:j}
const isMatter=id=>matters.includes(id)
// Anahtar çantada yer kaplar, üst üste birikir ve depoya konabilir. Satılmaz, atılmaz, verilmez.
items.cryptKey={...item('Tapınak Anahtarı',0,0,'Lanetli Çöl bekçilerinden düşer (%3, en geç 80 yaratıkta bir). Zindan kapısını bir kez açar. Verilemez, satılamaz.'),grade:2,key:true}
function meets(v,s=G){
  return v.slot>=0 && s.level>=v.level &&
    (!v.req.length || v.req.some(([a,b])=>s.base[3]>=a && s.base[4]>=b))
}
function fits(id,k,s){
  if(!Object.hasOwn(items,id))return false
  const v=items[id]
  return (v.slot===k || ([7,9].includes(v.slot) && v.slot+1===k)) && meets(v,s)
}
const storeKey='Velmora:slot:098', previousKey='Velmora:slot:097'
const olderKeys=[previousKey,'Velmora:slot:096:camera','Velmora:slot:096','Velmora:slot:09']
const cameraPreset={wide:2.15,original:1.45,near:.8,far:2.65,angle:40}
// Read older slots as a starting point only. All writes use the 0.9.7 slot.
const defaultBar = () => Array(23).fill(null) // son yuva Space
function fresh() {
  return {
    version: 15,
    quickPot: ['hp','mp'],
    reserve: [],
    bar: [0,...Array(22).fill(null)],
    main: 0, // dal: 0 seçilmedi, 1 Flame, 2 Glacier, 3 Lightning
    wlock: Array(12).fill(0), // kuşanılan eşyaların kilidi
    pin:null,
    pinHunt:null,
    finalBoss: false,
    dismissed: [],

    opts: {
      unit: 2, // boyut ölçeği sürümü, bkz. resizeUnits
      hud: 100,
      panes: 100,
      text: 100,
      feed: true,
      feedRows: 8,
      opacity: 64,
      filter: 15,
      sound: 70,
      wind: 36,
      steps: 60,
      vitals: 0,
      names: false,
      numbers: true,
      quality: 1,
    },
    bank: [],
    balance: 0,
    view: cameraPreset.wide,
    elevation: cameraPreset.angle,
    level: 1,
    xp: 0,
    points: statBudget(1),
    base: initialBase.slice(),
    gold: 5000,
    bag: [
      { id: 'hp', n: 8 },
      { id: 'mp', n: 8 },
    ],
    worn: ['oak', null, null, 'robe', ...Array(8).fill(null)],
    hp: 198,
    mp: 184,
    zone: 0,
    x: HOME.x,
    y: HOME.y,
    d: 3,
    keyLuck: 0, // son anahtardan beri kesilen bekçi
    kills: [0, 0, 0, 0],
    visited: areas.map((a, i) => i === 0),
    clock: 1030,
    boxes: [],
    resp: [],
    dropId: 0,
    silent: false,
    done: false,

  }
}
function valid(s) {
  const number = (n, hi = Number.MAX_SAFE_INTEGER) => Number.isFinite(n) && n >= 0 && n <= hi
  const nat = (n, hi = Number.MAX_SAFE_INTEGER) => Number.isInteger(n) && number(n, hi)
  const itemStack = (v) =>
    v &&
    typeof v.id === 'string' &&
    Object.hasOwn(items, v.id) &&
    nat(v.n) &&
    v.n > 0 &&
    (v.at === undefined || nat(v.at, 47)) &&
    (items[v.id].slot === -1 || v.n === 1)
  const point = v => number(v.x,W) && number(v.y,H)
  const list = (v,n) => Array.isArray(v) && v.length===n
  const stack = v => itemStack(v) && (isPot(v.id)||scrolls.includes(v.id)||isMatter(v.id)||items[v.id].key||items[v.id].slot>=0) && v.n<=999
  const box = b => b && b.kind==='box' && nat(b.zone,PIN.length-1) && point(b) &&
    nat(b.id) && nat(b.until,1e14) && Array.isArray(b.goods) && b.goods.length>0 && b.goods.length<=8 && b.goods.every(itemStack)
  const cfg=s?.opts
  return !!(s && s.version===15 && (s.wlock===undefined||list(s.wlock,12)) && (s.pinHunt==null||(typeof s.pinHunt.elite==='boolean'&&typeof s.pinHunt.species==='string'&&Object.hasOwn(bestiary,s.pinHunt.species))) && list(s.quickPot,2) && s.quickPot.every((id,k)=>isPot(id)&&items[id].kind===['hp','mp'][k]) && Array.isArray(s.reserve)&&s.reserve.length<=76&&s.reserve.every(v=>itemStack(v)&&(isPot(v.id)||isMatter(v.id)||items[v.id].key)) && (s.pin===null || catalog.some(([id])=>s.pin===id)) && cfg && point(s) && nat(s.level,35) && s.level &&
    nat(s.d,7) && nat(s.zone,PIN.length-1) && nat(s.keyLuck??0,80) && ['hp','mp','clock'].every(k=>number(s[k])) &&
    ['gold','points','balance','dropId','xp'].every(k=>nat(s[k])) &&
    (s.level===TOPLEVEL?s.xp===0:s.xp<levelCost(s.level)) &&
    ['silent','done','finalBoss'].every(k=>typeof s[k]==='boolean') &&
    list(s.base,5) && s.base.every((v,i)=>nat(v,220)&&v>=initialBase[i]) &&
    s.base.reduce((total,v,i)=>total+v-initialBase[i],s.points)===statBudget(s.level) &&
    nat(s.main,3) && (!s.main || s.level>=5) &&
    list(s.bar,23) && fitsSlot(s.bar[22],22) && new Set(s.bar.filter(i=>i!==null)).size===s.bar.filter(i=>i!==null).length && s.bar.every(i=>i===null || (nat(i,spells.length-1)&&i!==5&&eligible(i,s)&&!spells[i].passive)) &&
    Array.isArray(s.dismissed) && s.dismissed.every(i=>nat(i,spells.length-1)) &&
    list(s.worn,12) && s.worn.every((id,i)=>id===null || (typeof id==='string'&&fits(id,i,s))) &&
    Array.isArray(s.bag) && s.bag.length<=28 && s.bag.every(stack) &&
    Array.isArray(s.bank) && s.bank.length<=48 && s.bank.every(stack) &&
    list(s.kills,4) && s.kills.every(n=>nat(n)) && list(s.visited,areas.length) && s.visited.every(v=>typeof v==='boolean') &&
    Array.isArray(s.boxes) && s.boxes.length<500 && s.boxes.every(box) &&
    Array.isArray(s.resp) && s.resp.length<=500 && s.resp.every(v=>v==null||nat(v,1e14)) &&
    number(s.view,cameraPreset.far) && s.view>=cameraPreset.near && (s.elevation==null || nat(s.elevation,100)) &&
    ['hud','panes','text'].every(k=>nat(cfg[k],160)&&cfg[k]>=60) &&
    ['wind','sound','opacity','steps'].every(k=>nat(cfg[k],100)) && nat(cfg.filter,15) &&
    nat(cfg.feedRows,13) && cfg.feedRows>=4 && nat(cfg.quality,2) && nat(cfg.look??0,3) && nat(cfg.vitals,2) &&
    ['names','numbers','feed'].every(k=>typeof cfg[k]==='boolean'))
}
// Boyut ayarlarının %100'ü: eski ölçekte arayüz 75, pencere 95, yazı 95.
const sizeUnit={hud:.75,panes:.95,text:.95}
function resizeUnits(o){
  if(o.unit===2)return
  for(const k in sizeUnit)o[k]=clamp(Math.round(o[k]/sizeUnit[k]),60,160)
  o.unit=2
}
function upgradeState(s) {
  const at=Date.now()
  resizeUnits(s.opts)
  if(s.elevation==null){ s.view=cameraPreset.wide; s.elevation=cameraPreset.angle }
  if(Number.isFinite(s.trialSpan))s.view=clamp(s.trialSpan,cameraPreset.near,cameraPreset.far)
  delete s.trialSpan
  s.boxes=s.boxes.filter(b=>b.until>at).map(b=>({...b,until:min(b.until,at+lootLife)}))
  return s
}
// 20 seviye düzeniyle herkes baştan başladı. Eski karakterden yalnız ayarlar gelir; eski kaydın kopyası sunucuda durur.
function restart(s){
  const n=fresh()
  if(s.opts&&typeof s.opts==='object')Object.assign(n.opts,s.opts)
  resizeUnits(n.opts)
  return n
}
function migrate(s){
  if(Number.isInteger(s?.version)&&s.version<15)return restart(s)
  const old=placeState(legacyState(s))
  let next=old?.version===12 ? mergeState(old) : old
  if(next?.version===13)next=singleBranch(next)
  // Sonradan eklenen bölge (Batık Mezarlık) eski kayıtta yoktur.
  // Sürüm 9'da anahtar yalnız bir sayıydı; çantaya, yer yoksa Depocu'da bekleyenlere geçer.
  if(next?.version===14&&Number.isInteger(next.keys)){
    const n=min(99,next.keys), had=next.bag.find(o=>o.id==='cryptKey')
    if(n>0){if(had)had.n=min(999,had.n+n);else (next.bag.length<28?next.bag:next.reserve).push({id:'cryptKey',n})}
    delete next.keys
  }
  // Kaldırılan veya seviyesi değişen büyü bardan düşer.
  if(next?.version===15&&Array.isArray(next.bar))next.bar=next.bar.map(i=>i===null||i===5||(eligible(i,next)&&!spells[i].passive)?i:null)
  if(Array.isArray(next?.visited))while(next.visited.length<areas.length)next.visited.push(false)
  return next
}
// V12 → V13: av kesesi çantaya, sekiz sayfa 22 yuvaya, dal puanları ana dala taşınır. Sürüm değiştiği için bir kez çalışır.
function mergeState(s){
  const owned={}
  for(const [species,n] of Object.entries(s.hides||{}))
    if(Object.hasOwn(artIndex,species)&&Number.isSafeInteger(n)&&n>0)owned[matterOf(species)]=(owned[matterOf(species)]||0)+n
  s.reserve??=[]
  for(const [id,total] of Object.entries(owned)){
    let left=total
    while(left>0&&s.bag.length<28){const n=min(left,999);s.bag.push({id,n});left-=n}
    if(left)s.reserve.push({id,n:left}) // sığmayan kısım Depocu'da bekler
  }
  for(const b of s.boxes||[])for(const o of b.goods||[])
    if(o.id?.startsWith('loot_')&&artIndex[o.id.slice(5)])o.id=matterOf(o.id.slice(5))
  // Açık sayfa 1–8'de aynen kalır. Diğer atamalar sırayla Alt, Ctrl ve F tuşlarına yerleşir.
  const pages=[...(s.aux||[]),...Array(8).keys()].filter((p,i,a)=>p!==s.page&&a.indexOf(p)===i)
  const bar=[...s.bar,...Array(14).fill(null)]
  for(const p of pages)for(const i of s.decks?.[p]||[]){
    const k=bar.indexOf(null,8)
    if(i!==null&&k>=0&&!bar.includes(i))bar[k]=i
  }
  s.bar=bar
  const best=max(...s.branches)
  s.main=best?s.branches.indexOf(best):0
  if(!catalog.some(([id])=>id===s.pin))s.pin=s.pinHunt=null
  for(const k of ['hides','decks','page','aux'])delete s[k]
  s.version=13
  return s
}
// V13 → V14: dal puanı kalktı. Herkes dalını bir kez ücretsiz yeniden seçer; seviye, eşya, coin ve statlar aynen kalır.
function singleBranch(s){
  s.main=0
  s.bar=[...s.bar.map(i=>i!==null&&spells[i]?.page?null:i),null]
  s.dismissed=(s.dismissed||[]).filter(i=>!spells[i]?.page)
  s.wlock=Array(12).fill(0)
  delete s.branches
  delete s.talents
  s.version=14
  return s
}
function placeState(legacy){
  if(legacy?.version!==11)return legacy
  const place=v=>{
    if(!v||!Number.isInteger(v.zone)||!PIN[v.zone]||!Number.isFinite(v.x)||!Number.isFinite(v.y))return
    const [x,y]=PIN[v.zone]
    v.x=x;v.y=y
  }
  place(legacy)
  if(Array.isArray(legacy.boxes))legacy.boxes.forEach(place)
  legacy.version=12
  return legacy
}
function legacyState(s){
  if(!s || s.version!==10)return s
  // Skill ids 0–27 keep their original meaning except the retired ice wall.
  const convert=i=>i===20?null:i
  s.bar=s.bar.map(convert)
  s.decks=s.decks.map(row=>row.map(convert))
  s.dismissed=s.dismissed.filter(i=>i!==20)
  s.quickPot=['hp','mp']
  s.pinHunt=null
  s.reserve=[]
  for(const [list,cap] of [[s.bag,28],[s.bank,48]]){
    for(const o of list.slice()){
      if(!isPot(o.id)||o.n<=999)continue
      let left=o.n-999
      o.n=999
      while(left>0 && list.length<cap){
        const n=min(left,999)
        list.push({id:o.id,n})
        left-=n
      }
      if(left)s.reserve.push({id:o.id,n:left})
    }
  }
  s.version=11
  return s
}
function loadSave() {
  try {
    const state=migrate(JSON.parse([storeKey,...olderKeys].map(k=>localStorage.getItem(k)).find(v=>v!=null)??null))
    if(valid(state))return upgradeState(state)
  } catch {}
  return fresh()
}
let G = loadSave(),
  saveOk = true
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(G))
    saveOk = true
  } catch {
    saveOk = false
  }
}
const area = () => areas[G.zone],
  need = () => levelCost(G.level)
function totals() {
  const [str, hp, dex, int, power] = G.base
  const v={atk:0,hp:180+(hp-50)*12+G.level*18,mp:172+G.level*12,
    def:7+str-50+G.level*.68,crit:5+(dex-70)*.2,speed:0,
    int:0,power:0,flame:0,ice:0,electric:0}
  for(const id of G.worn) if(id)
    for (const [k,q] of Object.entries(items[id].bonus)) v[k]+=q
  const mind=int+v.int-70, force=power+v.power-50
  v.atk=round(12+G.level*2.6+v.atk*.85+force*1.11+mind*.47)
  v.mp+=mind*6
  v.regen=2.3+mind*.08+v.mp*.005
  v.crit=round(v.crit*10)/10
  if(eligible(14,G)){v.speed+=10;v.def*=1.1}
  v.def=round(v.def)
  v.hp=round(v.hp)
  v.mp=round(v.mp)
  v.speed=round(v.speed*100)/100
  return v
}
let st = totals(),
  now = 0,
  frameTime = 0,
  panel = '',
  focusSlot = null,
  mode = '',
  paused = false,
  point = pos(0, 0),
  lastMouse = null,
  keys = new Set(),
  zoom = G.view,
  weather = 0
let player,
  monsters = [],
  target,
  go,
  path = [],
  cast,
  queueSpell,
  intention,
  townTime = 0,
  rest = false,
  due = [],
  sparks = [],
  floats = [],
  effects = [],
  red = 0,
  fade = 0,
  entry = 0,
  anim = 0,
  session = 0,
  noticeTime = 0,
  combatUntil = 0,
  gameOver = false,
  winTime = 0,
  branchAt = 0
let cd = Array(spells.length).fill(0),
  locks = 0,
  panData = {},
  camera = { x: 0, y: 0, k: 1 },
  message = '',
  hudTime = 0,
  logLines = [],
  trap = 0
function updateStats() {
  st = totals()
  G.hp = min(st.hp, G.hp)
  G.mp = min(st.mp, G.mp)
}
const count=id=>G.bag.reduce((n,o)=>n+(o.id===id?o.n:0),0)
// Yığının yuvası `at` alanındadır. Yeri olmayan veya çakışan yığın ilk boş yuvaya oturur.
// Dizi sıkışık kalır; boş yuvalar yalnız burada görünür.
function seat(list,cap){
  const cells=Array(cap).fill(null),rest=[]
  for(const o of list){
    if(Number.isInteger(o.at)&&o.at>=0&&o.at<cap&&!cells[o.at])cells[o.at]=o
    else rest.push(o)
  }
  for(const o of rest){const k=cells.indexOf(null);if(k<0)break;o.at=k;cells[k]=o}
  return cells
}
// Sürükle bırak: boş yuvaya taşır, dolu yuvayla yer değiştirir. Adet ve özellikler nesneyle birlikte gider.
function moveStack(from,o,to,cell){
  const cap=l=>l===G.bank?48:28, i=from.indexOf(o)
  if(i<0||!(cell>=0&&cell<cap(to)))return false
  seat(from,cap(from))
  const other=seat(to,cap(to))[cell], home=o.at
  if(other===o)return false
  if(from!==to){
    if(other){to[to.indexOf(other)]=o;from[i]=other}
    else{from.splice(i,1);to.push(o)}
  }
  o.at=cell
  if(other)other.at=home
  return true
}
function addStacks(list,cap,id,n){
  if(!Number.isSafeInteger(n)||n<=0||!Object.hasOwn(items,id))return false
  const stackable=items[id].slot<0
  const partial=stackable?list.filter(o=>o.id===id&&o.n<999):[]
  const limit=stackable?999:1
  if(partial.reduce((t,o)=>t+999-o.n,0)+(cap-list.length)*limit<n)return false
  for(const o of partial){const take=min(n,999-o.n);o.n+=take;n-=take}
  while(n){const take=min(limit,n);list.push({id,n:take});n-=take}
  return true
}
// Çantayı düzenle: ekipman, parşömen, malzeme, iksir. Aynı yığınlar birleşir, kilitler korunur.
function sortBag(){
  const rank=id=>{const v=items[id];return v.slot>=0?0:items[id].key?.5:scrolls.includes(id)?1:isMatter(id)?2:3}
  const heaps=[]
  for(const o of G.bag){
    const twin=items[o.id].slot<0&&heaps.find(v=>v.id===o.id&&!v.kilit===!o.kilit&&v.n<999)
    if(twin){const take=min(999-twin.n,o.n);twin.n+=take;if(o.n>take)heaps.push({...o,n:o.n-take})}
    else heaps.push({...o})
  }
  heaps.sort((a,b)=>{
    const u=items[a.id],v=items[b.id]
    return rank(a.id)-rank(b.id)||v.grade-u.grade||u.slot-v.slot||(v.plus||0)-(u.plus||0)||(u.matter??0)-(v.matter??0)||scrolls.indexOf(b.id)-scrolls.indexOf(a.id)||potions.indexOf(b.id)-potions.indexOf(a.id)||(a.id<b.id?-1:1)
  })
  heaps.forEach((o,k)=>o.at=k)
  G.bag=heaps
}
// Aynı yuvadaki eşyaları tek sayıyla karşılaştırır. Ağırlıklar ekipman bütçesiyle aynıdır.
const worthOf=id=>Object.entries(items[id]?.bonus||{}).reduce((n,[k,v])=>n+v*({atk:1,def:1,hp:1/8,mp:1/6,int:.65,power:1.3,crit:2,speed:1.5}[k]??.56),0)
function betterThanWorn(id){
  const v=items[id]
  if(!v||v.slot<0||!meets(v))return false
  const slots=v.slot===7||v.slot===9?[v.slot,v.slot+1]:[v.slot]
  return worthOf(id)>min(...slots.map(k=>G.worn[k]?worthOf(G.worn[k]):0))+.005
}
// Partide zarla dağıtılan ve düşünce ışık saçan eşyalar.
const isPrized=id=>items[id].grade>=1||['midScroll','bus','trina'].includes(id)
function put(id, n = 1) {
  if (id === 'gold') {
    G.gold += n
    return true
  }
  return addStacks(G.bag,28,id,n)
}
function removeAt(i) {
  if (--G.bag[i].n <= 0) G.bag.splice(i, 1)
}
function equip(i, place) {
  let o = G.bag[i]
  if (!o) return
  if (isPot(o.id)) {
    potion(o.id)
    return
  }
  let k = items[o.id].slot
  if (k < 0) return toast('Bu eşya kuşanılmaz.')
  if (!meets(items[o.id])) return panelNote('Kuşanmak için gereken temel stat veya seviye eksik.')
  if (k === 9 && (place === 10 || (!G.worn[10] && G.worn[9] && place !== 9))) k = 10
  if (k === 7 && (place === 8 || (!G.worn[8] && G.worn[7] && place !== 7))) k = 8
  let old = G.worn[k]
  const wasLocked = G.wlock[k]
  G.worn[k] = o.id
  G.wlock[k] = o.kilit ? 1 : 0
  if (old) G.bag[i] = { id: old, n: 1, ...(o.at == null ? {} : { at: o.at }), ...(wasLocked ? { kilit: 1 } : {}) }
  else G.bag.splice(i, 1)
  log(items[o.id].name + ' kuşanıldı.')
  pickupFX(o.id)
  focusSlot = null
  updateStats()
  save()
  refreshPanel()
}
function takeOff(k) {
  if (!G.worn[k]) return
  if (!put(G.worn[k])) return toast('Çantan dolu.')
  if (G.wlock[k]) G.bag.at(-1).kilit = 1
  pickupFX(G.worn[k])
  G.worn[k] = null
  G.wlock[k] = 0
  focusSlot = null
  updateStats()
  save()
  refreshPanel()
}
function potion(id) {
  if(!isPot(id))return
  const kind=items[id].kind, isHP=kind==='hp'
  if (gameOver || paused) return
  if (cd[6] > now) return toast('İksir henüz hazır değil.')
  let i = G.bag.findIndex((a) => a.id === id)
  if (i < 0) return toast('İksirin bitti. Velmora’da potçuya uğra.')
  if(G[kind]>=st[kind]-.01)return toast(isHP?'Canın zaten dolu.':'Manan zaten dolu.')
  const diff=min(st[kind]-G[kind],items[id].value)
  G[kind]+=diff
  removeAt(i)
  cd[6] = now + 3
  focusSlot = null
  drinkSound(isHP)
  let c = isHP ? '#8fff9e' : '#70cfff'
  burst(G, c, 22, 100, 25)
  floating(G, '+' + ceil(diff), c, 138)
  save()
  if (panel) refreshPanel()
}
function xp(n) {
  if (G.level === TOPLEVEL) return
  G.xp += n
  while (G.level < TOPLEVEL && G.xp >= need()) {
    G.xp -= need()
    G.level++
    G.points += 3
    const opened=spells.filter(s=>s&&s.lvl===G.level&&(!s.page||s.page===G.main))
    // Yeni büyü bara kendiliğinden konmaz; oyuncu istediği yere dizer.
    createUI()
    updateStats()
    G.hp = st.hp
    G.mp = st.mp
    if (G.level === TOPLEVEL) G.xp = 0
    if (['skills', 'character', 'bag'].includes(panel) && !tradeChoice && !dragging && !confirmPage)
      refreshPanel()
    effects = effects.filter((e) => e.type !== 'level')
    effect('level', G, '#ffe79b', 1.64, 142, { lvl: G.level })
    burst(G, '#ffd276', 40, 144, 10)
    levelSound()

    if(G.level>=5&&!G.main)branchAt=now+2.6
    toast('Seviye '+G.level+'  ◆  +3 stat'+(opened.length?'  ·  '+opened.map(s=>s.n).join(', ')+' açıldı':'')+(G.level===5?'  ·  Dalını seç':''),3.4)
  }
}
function saveNow() {
  save()
  toast(saveOk ? 'Kayıt güncellendi.' : 'Yerel kayıt kapalı. Kayıt dosyası indir.')
}
function exportGame() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(G)], { type: 'application/json' }))
  a.download = 'Velmora_097_Sv' + G.level + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
function resetState(state) {
  G = upgradeState(state)
  createUI()
  zoom = G.view
  resize()
  gameOver = false
  logLines = []
  renderFeed(true)
  cd.fill(0)
  winTime = 0
  locks = 0
  red = 0
  trap = 0
  updateStats()
  enter(G.zone, G.x, G.y, true)
  if (G.hp <= 0) defeat()
  save()
}

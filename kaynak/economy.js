// Reference route: 6 standard opponents per minute. Each bracket accounts
// for looting, movement and supplies, not just time spent dealing damage.
const paceAnchors = [[1,0],[5,5],[10,15],[15,25],[20,40],[25,60],[30,85],[35,120]]
const normalXP = l => 15 + l*9
function targetKills(l) {
  for(let j=1;j<paceAnchors.length;j++) {
    const [a,t]=paceAnchors[j-1], [b,u]=paceAnchors[j]
    if(l<b)return round((l+1-a)*(u-t)*6/(b-a))-round((l-a)*(u-t)*6/(b-a))
  }
  return 0
}
function levelCost(l){return targetKills(l)*normalXP(l)}
function levelYield(m,l){
  if(l>=35)return 0
  const gap=m.level-l
  const distance=gap>=0?1+min(.12,.04*gap):max(.08,1-.13*max(0,-gap-1))
  const scale={weak:.76,normal:1,heavy:1.28,elite:2.8,guard:2,wyrm:9,boss:m.species==='alpha'?7:16}[m.tier]
  return round(normalXP(m.level)*distance*scale)
}
const lootLife=60000
// Probabilities in percentage points, in grade order. One gear roll per kill.
const coinBase=[0,450,900,1800,3600,6300,9900,14400,19800,27000,35000,62000]
const hideValue=[0,1000,2000,3000,5000,9000,14000,20000,28000,38000,50000]
// Her ekipman parçasının tek bir bölgesi vardır. Kademe bölge seviyesiyle yükselir:
// 1–4 (sv 1–10) Low, 5–7 (sv 11–22) Middle, 8–10 (sv 23–35) High Class.
// Batık Mezarlık, ganimet bakımından Kara Surlar ile aynıdır.
// Buradaki bütün tablolar bölge numarasıyla değil zorluk sırasıyla (TIER) okunur.
const tierOf=species=>TIER[artIndex[species].zone]
const lootZone=t=>min(t,10)
const regionGrade=t=>t<=4?0:t<=7?1:2
const fieldRates=[0,2.2,2,1.8,1.8,1.3,1.2,1.1,.4,.45,.5,.9]
const eliteRates=[0,0,0,9,9,8,8,8,3.5,4,4.5,9]
function chances(z,elite,species){
  const p=[0,0,0]
  if(species==='alpha')p[1]=31 // 25 bölge parçası, 6 kendi yüzüğü
  else if(species==='emperor')p[2]=25
  else p[regionGrade(z)]=(elite?eliteRates:fieldRates)[z]
  return p
}
function supplies(z){
  return z<=3?['hp','mp',10,12]:z<=6?['hp2','mp2',6,8]:['hp3','mp3',2,3]
}
// Yükseltme malzemeleri de bölgenin kademesine uyar. Üst kademe malzeme düşük seviyeden çıkmaz.
function extras(species,elite){
  const z=tierOf(species), own=['lowScroll','midScroll','bus'][regionGrade(z)]
  if(species==='alpha')return [['midScroll',18]]
  if(species==='emperor')return [['bus',15],['trina',10]]
  if(species==='wyrm')return [[own,12],['trina',1]]
  if(elite)return z>=8?[[own,5],['trina',.5]]:[[own,6]]
  const rare={frog:.2,frost:.3,axe:.42,warden:.7,fury:.7}[species]
  return rare?[['bus',rare]]:[]
}
// Bölgenin parçaları o bölgedeki bütün yaratıklar arasında eşittir. Bossun kendi parçası yalnız ondan düşer.
function distribution(species,elite=false){
  const z=tierOf(species), weights={}
  chances(z,elite,species).forEach((chance,g)=>{
    if(!chance)return
    const pool=catalog.filter(a=>a[3]===g&&tierOf(a[4])===lootZone(z)&&bestiary[a[4]][1]!==3)
    if(!pool.length)throw Error('Boş havuz '+species)
    const own=species==='alpha'?catalog.filter(a=>a[4]==='alpha'):[]
    for(const [id] of own)weights[id]=6/own.length
    for(const [id] of pool)weights[id]=(chance-(own.length?6:0))/pool.length
  })
  return weights
}
const fieldDrops={},eliteDrops={}
for(const species of Object.keys(bestiary)){
  fieldDrops[species]=distribution(species)
  if(tierOf(species)>=3 && bestiary[species][1]!==3)eliteDrops[species]=distribution(species,true)
}
// Haritadaki liste: bölgedeki bütün yaratık, elit ve bossların verebildikleri, her eşya bir kez.
function regionLoot(z){
  const ids=new Set()
  for(const [species] of habitats[z]){
    for(const pool of [fieldDrops[species],eliteDrops[species]])for(const id in pool||{})if(pool[id]>0)ids.add(id)
  }
  const gear=[...ids].sort((a,b)=>items[b].grade-items[a].grade||items[a].slot-items[b].slot)
  const more=new Set()
  for(const [species] of habitats[z])for(const elite of eliteDrops[species]?[false,true]:[false])for(const [id,p] of extras(species,elite))if(p>0)more.add(id)
  const [hp,mp]=supplies(TIER[z])
  return [...new Set([...gear,...more,hp,mp,'mat_'+min(z,10),...(z===11?['cryptKey']:[])])]
}
function equipmentRoll(m,random=Math.random){
  let r=random()*100
  const table=(m.elite&&eliteDrops[m.species])||fieldDrops[m.species]
  for(const id in table) if((r-=table[id])<0)return id
  return null
}
function lootFor(m,random=Math.random){
  const z=tierOf(m.species)
  const factor=m.species==='alpha'?5:m.species==='emperor'?10:m.species==='wyrm'?4:m.elite?2:1
  const goods=[{id:'gold',n:round(coinBase[z]*factor*(.85+.30*random()))}]
  const add=id=>goods.push({id,n:1})
  const gear=equipmentRoll(m,random)
  if(gear)add(gear)
  if(random()<1/3)add(matterOf(m.species))
  const [h,p,a,b]=supplies(z), r=random()*100
  if(r<a+b)add(r<a?h:p)
  for(const [id,p] of extras(m.species,m.elite))if(random()*100<p)add(id)
  return goods
}
function expireLoot(time=Date.now()){
  if(panel==='loot' && panData.until<=time){closePanel();toast('Ganimetin süresi doldu.')}
  if(go?.kind==='box' && go.until<=time)stopPath()
  if(hover?.kind==='box' && hover.until<=time)hover=null
  G.boxes=G.boxes.filter(b=>b.until>time)
}

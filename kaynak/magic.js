// Stable action ids. 5 = staff, 6 = shared potion timer. Art and branch order are independent.
const schools=['Temel','Flame','Glacier','Lightning']
const colors=['#eed49e','#ff8544','#78d9ff','#cf96ff','#78ffdd']
const spells=Array(40).fill(null)
const chapters=[[0,1,2,3,4,40],[7,8,9,28,29,30,10,31,11,12,13],[14,15,16,32,33,34,17,35,18,19,20],[21,22,23,36,37,38,24,39,25,26,27]]
function define(i,page,el,n,lvl,f,mp,cast,cd,range,mode,rad,count,info){
  spells[i]={i,page,el,n,lvl,f,mp,cast,cd,range,mode,rad,count,info,c:colors[el],
    passive:mode==='passive',sprite:i>=28?i-28:null}
}
define(5,0,0,'Asa Atışı',1,.82,0,.27,1.24,420,'unit',0,1,'Seçili düşmana asa atışı yapar. İsabet edince 3 mana ve azami mananın %2’si kadar mana kazandırır.')
define(0,0,1,'Ateş Topu',1,1.7,9,0.46,1.5,540,'unit',154,1,'Seçili düşmana ateş topu atar. Çarpınca patlar: 154 birim çevredeki diğer düşmanlar hasarın %65’ini alır.')
define(1,0,2,'Buz Oku',2,1.65,10,0.34,2.4,565,'unit',0,1,'Seçili düşmana buz oku atar ve onu 2,5 saniye boyunca %58 yavaşlatır.')
define(2,0,3,'Yıldırım',3,2.13,16,0.21,3.5,520,'unit',0,1,'Seçili düşmana yıldırım düşürür ve onu 0,42 saniye sersemletir. Sersemleyen düşman hareket edemez ve saldıramaz.')
define(3,0,2,'Mana Kalkanı',4,0,21,0.25,15,0,'self',0,1,'Seni 8 saniye koruyan bir kalkan açar. Kalkan, azami canının %13’ü ile büyü gücünün %60’ının toplamı kadar hasarı senin yerine karşılar.')
define(4,0,4,'Sıçrama',5,0,13,0.1,5,290,'blink',0,1,'Seçtiğin noktaya anında sıçrarsın. Arada engel varsa engelin önünde durursun.')
define(7,1,1,'Kor Yüreği',5,0,0,0,0,0,'passive',0,1,'Ateş büyülerin isabet ettiği düşmanı 3 saniye yakar. Yanma her saniye büyü gücünün %16’sı kadar hasar verir. Yeni isabet süreyi baştan başlatır. Yanan düşmana doğrudan ateş hasarın %7 artar.')
define(8,1,1,'Alev Mızrağı',5,2.65,19,0.46,3.4,635,'line',0,1,'Seçtiğin yöne alev mızrağı fırlatır. Hat üzerindeki bütün düşmanların içinden geçerek hasar verir.')
define(9,1,1,'Ateş Çemberi',7,2.14,21,0.28,6,0,'self',225,1,'Çevrende 225 birimlik bir ateş halkası patlatır. İçindeki bütün düşmanlar aynı anda hasar alır.')
define(28,1,1,'Kor Saçması',9,2.42,21,0.25,5,400,'cone',0,3,'Önündeki koni şeklindeki alana üç kez kor saçar. Yazan hasar üç isabetin toplamıdır.')
define(29,1,1,'Alev Duvarı',11,2.88,29,0.5,10,565,'wall',0,4,'Seçtiğin yere alevden bir duvar çeker. Duvar 4 saniye boyunca üstündeki düşmanlara saniyede bir hasar verir. Yazan hasar dört isabetin toplamıdır.')
define(30,1,1,'Ejder Nefesi',13,3.21,35,0.42,8,440,'cone',0,3,'Önündeki koni şeklindeki alana üç dalga alev püskürtür. Yakındaki düşman tam hasar alır, uzaklaştıkça hasar en çok %33 azalır.')
define(10,1,1,'Lav Kırığı',15,3.35,32,0.5,7,640,'ground',180,1,'Seçtiğin yerde zemini çatlatır. 0,54 saniye sonra 180 birimlik alanda lav patlar ve her düşmana bir kez vurur.')
define(31,1,1,'Kül Zırhı',20,0,40,0.2,24,0,'self',0,1,'6 saniye boyunca %25 daha az hasar alırsın. Bu sürede sana yakından vuran düşman, büyü gücünün %35’i kadar ateş hasarı yer. Aynı düşmanda saniyede en çok bir kez çalışır.')
define(11,1,1,'Alev Hortumu',25,4.36,51,0.64,13,570,'ground',215,4,'Seçtiğin yerde 4 saniye dönen bir alev hortumu çıkarır. 215 birimlik alandaki düşmanlara saniyede bir vurur. Yazan hasar dört isabetin toplamıdır.')
define(12,1,1,'Anka Kanadı',30,4.66,62,0.51,16,700,'line',0,1,'Seçtiğin yöne alevden kanat gönderir. Hattaki bütün düşmanlara vurur. Vurduğu her düşman için azami canının %3’ünü iyileştirir, tek kullanımda en çok %9.')
define(13,1,1,'Göktaşı',35,6.15,85,1.15,22,690,'ground',245,1,'Seçtiğin yere göktaşı düşürür. 0,58 saniye sonra çarpar ve 245 birimlik alandaki bütün düşmanlara hasar verir.')
define(14,2,2,'Kırağı',5,0,0,0,0,0,'passive',0,1,'Hareket hızın ve savunman sürekli %10 artar. Buz büyülerin vurduğu düşmanı 2 saniye %20 yavaşlatır. Buz İğnesi yavaşlatmaz.')
define(15,2,2,'Buz Mızrakları',5,3.18,18,0.35,3.2,615,'line',0,3,'Seçtiğin yöne art arda üç buz mızrağı atar. Hattaki bütün düşmanlara vurur. Yazan hasar üç mızrağın toplamıdır.')
define(16,2,2,'Buz Novası',7,2.57,23,0.2,5.5,0,'self',220,1,'Çevrende 220 birimlik bir buz dalgası patlatır. İçindeki düşmanlara hasar verir ve onları 1 saniye dondurur.')
define(32,2,2,'Buz İğnesi',9,0.36,3,0,0.6,810,'unit',0,1,'Seçili düşmana yürürken de atabileceğin çok uzun menzilli bir iğne. Düşmanı peşine takmak içindir. Yavaşlatmaz ve dondurmaz.')
define(33,2,2,'Donmuş Zemin',11,2.85,25,0.44,9,590,'ground',220,4,'Seçtiğin yerde 4 saniye donmuş zemin oluşturur. 220 birimlik alandaki düşmanlar saniyede bir hasar alır ve %35 yavaşlar. Yazan hasar dört isabetin toplamıdır.')
define(34,2,2,'Buz Yürüyüşü',13,0,21,0,30,0,'self',0,1,'10 saniye boyunca %30 daha hızlı koşarsın. Kırağı pasifin açıksa toplam artış %40 olur.')
define(17,2,2,'Kristal Hapis',15,2.85,28,0.32,9,535,'unit',0,1,'Seçili düşmana hasar verir ve onu 1,8 saniye kristale hapseder. Hapsolan düşman yürüyemez ama yanındaysan saldırabilir.')
define(35,2,2,'Buz Dikeni',20,4.13,38,0.36,6,675,'line',0,1,'Seçtiğin yöndeki hat boyunca yerden buz dikenleri çıkarır. Hattaki bütün düşmanlara vurur.')
define(18,2,2,'Kar Fırtınası',25,4.86,53,0.56,13,625,'ground',235,4,'Seçtiğin yerde 4 saniye kar fırtınası koparır. 235 birimlik alandaki düşmanlara saniyede bir vurur. İçeride kaldıkça yavaşlama artar: %30, %40, %50, %60.')
define(19,2,2,'Ayaz Tacı',30,0,42,0.18,24,0,'self',0,1,'7 saniye boyunca %20 daha az hasar alırsın ve seni yavaşlatan etkiler daha az işler.')
define(20,2,2,'Mutlak Sıfır',35,5.49,79,0.78,21,625,'ground',255,1,'Seçtiğin yerde 255 birimlik alanı mutlak soğukla kaplar. İçindeki düşmanlara hasar verir ve onları 1,6 saniye dondurur.')
define(21,3,3,'Statik Yük',5,0,0,0,0,0,'passive',0,1,'Elektrik büyülerini %20 daha kısa sürede hazırlarsın. İsabet eden her üçüncü elektrik büyün %18 fazla hasar verir.')
define(22,3,3,'Çifte Şimşek',5,3.01,19,0.24,3,580,'unit',0,2,'Seçili düşmana art arda iki şimşek indirir. Yazan hasar iki isabetin toplamıdır.')
define(23,3,3,'Zincir Yıldırım',7,2.55,23,0.31,5,570,'unit',0,1,'Seçili düşmana vurur, ardından sana saldıran başka düşmanlara sıçrar. En çok 4 düşmana vurur. Her sıçramada hasar %26 azalır. Vurulanlar 5 saniye birbirine bağlanır, Voltaj ve Deşarj bu bağdan yararlanır.')
define(36,3,3,'Voltaj',9,3.67,27,0,5.5,555,'unit',0,3,'Tuşu basılı tuttukça seçili düşmana 0,5 saniyede bir, giderek güçlenen en çok 3 darbe vurur. Her darbe 9 mana harcar. Zincir Yıldırım ile bağlı diğer düşmanlar hasarın %45’ini alır.')
define(37,3,3,'Şimşek Adımı',11,1.68,18,0.08,7,420,'blink',0,1,'Seçtiğin noktaya atılırsın. Üzerindeki yavaşlatma silinir. Yolunun üstündeki, sana saldıran düşmanlara bir kez vurursun.')
define(38,3,3,'Deşarj',13,2.65,29,0.24,6,565,'unit',0,1,'Seçili düşmandaki yükü patlatır. Düşman Zincir Yıldırım ile bağlıysa Voltaj onda en çok 3 yük biriktirir. Her yük hasarı %18 artırır, bağlı diğer düşmanlar hasarın %70’ini alır. Yük yoksa da normal hasarını verir.')
define(24,3,3,'Şok Halkası',15,2.91,36,0.26,9,0,'self',235,1,'Çevrende 235 birimlik bir elektrik halkası patlatır. İçindeki düşmanlara hasar verir ve onları 1,2 saniye sersemletir.')
define(39,3,3,'Yıldırım Mızrağı',20,3.93,40,0.38,7,715,'line',0,1,'Seçtiğin yöne yıldırım mızrağı atar. İlk düşman tam hasar alır, arkasındakiler %65’ini alır.')
define(25,3,3,'Fırtına Bulutu',25,4.49,55,0.55,14,595,'ground',220,4,'Seçtiğin yerin üstüne 4 saniye kalan bir bulut çağırır. 220 birimlik alana saniyede bir yıldırım düşer. Zincir Yıldırım ile bağlı düşmanlara bir yük ekler. Yazan hasar dört isabetin toplamıdır.')
define(26,3,3,'Fırtınanın Gözü',30,0,55,0.1,27,0,'self',0,1,'7 saniye boyunca %15 daha hızlı koşarsın, büyülerini %15 daha kısa sürede hazırlarsın ve beklemeler %20 daha hızlı dolar. İksir beklemesi değişmez.')
define(27,3,3,'Göğün Gazabı',35,5.81,82,0.8,20,665,'ground',240,1,'Seçtiğin yere dev bir yıldırım indirir. 240 birimlik alandaki bütün düşmanlara bir kez vurur.')
define(40,0,4,'Dost Çağır',10,0,60,2,40,0,'self',0,1,'Partindeki bir arkadaşını yanına çağırır. O kabul edince bulunduğun yere ışınlanır. Birden fazla arkadaşın varsa kimi çağıracağını seçersin.')
spells[40].sprite='dost'
// Space yuvasına yalnız hareket büyüleri konur.
const SPACE=22, mobile=[4,37,34]
const fitsSlot=(id,k)=>k!==SPACE||id==null||mobile.includes(id)
// Birlikte oyunda parti.js doldurur: çağrılacak kişi hazır mı, büyü bitince ne olacak.
let summonReady=()=>{toast('Yanına çağıracak parti arkadaşın yok.');return false}, summonNow=()=>{}
// Sıçrama nişan beklemez, imlecin olduğu yöne hemen çalışır.
function dash(){
  const id=G.bar[SPACE]
  if(id==null)return toast('Space boş. K ile bir hareket büyüsü koy.')
  if(aimMode(id)!=='blink')return arm(id)
  aiming=null
  skill(id,castPoint(id,cursorGround()||stepAt(G,G.d*PI/4,spellRange(id))))
}
function eligible(i, state = G) {
  const s=spells[i]
  // Büyüler seviyeyle açılır. Dal büyüleri yalnız seçilen dalda çalışır.
  return !!s && (!s.page || state.main===s.page) && state.level>=s.lvl
}
function learnable(i){return eligible(i)}
// Dal 5. seviyede seçilir. İlk seçim ücretsizdir, sonrakiler Büyü Ustası'nda coin ister.
function chooseBranch(pg){
  if(![1,2,3].includes(pg)||G.level<5||G.main===pg)return false
  const changing=!!G.main
  if(changing){
    if(G.gold<fee())return false
    G.gold-=fee()
  }
  G.main=pg
  clearMagic()
  queueSpell=intention=cast=null
  aiming=null
  G.dismissed=[]
  if(changing)G.bar=defaultBar() // dal değişince bar tamamen boşalır
  updateStats()
  createUI()
  save()
  updateHud(true)
  return true
}
const castTime=i=>spells[i].cast*(learnable(21)&&spells[i].el===3?.8:1)*(buffs96.eye>now?.85:1)
const cooldown=i=>spells[i].cd
const spellRange=i=>spells[i].range
const powerFor=el=>st.atk+([0,st.flame,st.ice,st.electric][el]||0)*.48
const baseHit=i=>powerFor(spells[i].el)*spells[i].f
const damageBase=i=>round(baseHit(i))
const shieldSize=()=>round(st.hp*.13+powerFor(2)*.6)
const fee=()=>12*G.level+round(max(0,G.level-5)**2*1.6)
let shield=0,guardEnd=0,charge=0,buffs96={},network=null,voltage=null,heldVolt=null
function clearMagic(){
  buffs96={}
  network=voltage=heldVolt=null
  charge=0
}
function movementRate(){
  return (1+(st.speed+(buffs96.ice>now?30:0)+(buffs96.eye>now?15:0))/100)*
    (webUntil>now?(buffs96.crown>now?.84:.54):1)
}
function slowEnemy(q,amount,time){
  q.slows=(q.slows||[]).filter(v=>v.end>now&&v.amount!==amount)
  q.slows.push({amount,end:now+time*(q.kind===3?.3:q.elite?.7:1)})
  q.slow=max(...q.slows.map(v=>v.end))
}
function enemyRate(q){
  return q.slow>now?1-max(0,...q.slows.filter(v=>v.end>now).map(v=>v.amount)):1
}
function spread(el,n){
  const k=el===1?.115:el===3?.105:.032
  return 1/(1+k*max(0,min(4,n)-1))*(n>4?sqrt(4/n):1)
}
function connected(q){
  if(!network||network.end<=now||!network.nodes.includes(q))return []
  const live=network.nodes.filter(v=>!v.dead)
  const group=[q]
  for(const a of group)for(const b of live)if(!group.includes(b)&&dst(a,b)<475)group.push(b)
  return group.length>1?group:[]
}
function addLoad(q){
  if(!connected(q).length)return
  const previous=q.load||0
  q.load=min(3,previous+1)
  if(previous===2)incapacitate(q,'stun',.35)
}
function launch(i,m,from){
  const s=spells[i],{el,c,mode,rad}=s, origin=pos(G.x,G.y), a=m?.angle??G.d*PI/4
  const power=powerFor(el), base=power*s.f
  let amp=0,healed=0
  const later=(delay,run)=>delay?due.push({at:now+delay,run}):run()
  function strike(q,factor=1){
    if(!q||q.dead||gameOver)return
    if(!amp){
      amp=1
      if(el===3&&learnable(21)){
        charge=(charge+1)%3
        if(!charge)amp=1.18
      }
    }
    let amount=base*amp*factor
    if(el===1&&learnable(7)){
      if(q.fire>now){if(![11,29].includes(i))amount*=1.07}
      else q.tick=now+1
      q.fire=now+3.001;q.burn=power*.16
    }
    if(el===2&&i!==32&&learnable(14))slowEnemy(q,.2,2)
    if(i===1)slowEnemy(q,.58,2.5)
    if(i===33)slowEnemy(q,.35,1.4)
    if([16,17,20].includes(i))incapacitate(q,i===17?'root':'freeze',i===16?1:i===17?1.8:1.6)
    if(i===2||i===24)incapacitate(q,'stun',i===2?.42:1.2)
    if(i===12&&healed<3){healed++;const h=min(st.hp-G.hp,st.hp*.03);G.hp+=h;if(h>0)floating(G,'+'+ceil(h),'#aeffa7',122)}
    hurt(q,amount,c,i)
  }
  const impact=(p,r=rad||85)=>{effect('impact',p,c,s.lvl===35?1.12:.62,r,{i,a});burst(p,c,14,110,24)}
  function arc(p,q){
    effect('bolt',p,c,.32,1,{end:pos(q.x,q.y-40)})
  }
  function projectile(p,q,delay,r){
    effect('missile',p,c,delay,r,{to:q,kind:i})
  }
  if([19,26,31,34].includes(i)){
    const [tag,seconds]=({19:['crown',7],26:['eye',7],31:['ash',6],34:['ice',10]})[i]
    buffs96[tag]=now+seconds
    impact(G,118);spellSound(i,true);return
  }
  if(i===23){
    const seen=[]
    let q=m,p=from
    while(q&&seen.length<4){
      arc(p,q);impact(q);spellSound(i,true,seen.length*.06)
      q.load=0;strike(q,.74**seen.length);seen.push(q);p=pos(q.x,q.y-40)
      q=monsters.filter(o=>!o.dead&&o.active&&!seen.includes(o)&&dst(q,o)<411).sort((u,v)=>dst(q,u)-dst(q,v))[0]
    }
    network={nodes:seen,end:now+5}
    return
  }
  if(i===36){
    const token=voltage={m,start:now}
    for(let j=0;j<3;j++)later(.5*(j+1),()=>{
      if(token!==voltage)return
      if(m.dead||dst(G,m)>s.range+10||G.mp<9||gameOver){voltage=null;return}
      G.mp-=9;record(4,'−9 MP','#70ccff')
      const group=connected(m)
      const f=(j+1)/6
      arc(orbAt(G.d,18),m)
      for(const q of group.length?group:[m]){
        if(q!==m)arc(m,q)
        addLoad(q);strike(q,f*(q===m?1:.45));impact(q,51+j*17)
      }
      spellSound(i,true)
      if(j===2)voltage=null
    })
    return
  }
  if(i===38){
    const group=connected(m),f=1+.18*(group.length?m.load||0:0)
    arc(from,m)
    for(const q of group.length?group:[m]){
      if(q!==m)arc(m,q)
      q.load=0;strike(q,f*(q===m?1:.7));impact(q)
    }
    spellSound(i,true);return
  }
  if(mode==='line'||mode==='wall'||mode==='cone'||i===37){
    const wall=mode==='wall',cone=mode==='cone'
    const angle=wall?a+PI/2:a
    const start=wall?stepAt(m,angle+PI,195):origin
    const range=wall?390:i===37?dst(origin,m):s.range
    const end=stepAt(start,angle,range)
    const frame=q=>{
      const dx=q.x-start.x,dy=(q.y-start.y)/ratio
      const along=dx*cos(angle)+dy*sin(angle),side=abs(dy*cos(angle)-dx*sin(angle))
      return {along,hit:along>=-20&&along<=range+18&&side<=(cone?30+along*.56:43+q.size*27)}
    }
    if(i===37){webUntil=0;stopPath();arc(origin,end);Object.assign(G,end)}
    for(let j=0;j<s.count;j++)later(j*(wall?1:.15),()=>{
      if(wall||cone){
        const fan=i===28?1:2
        for(let k=-fan;k<=fan;k++){
          const p=wall?stepAt(m,angle,k*85):stepAt(origin,a+k*.46/fan,range*.8)
          if(!wall&&(i!==28||!j))projectile(from,{...p,size:0},.23,10)
          else impact(p,62)
        }
      }else if(el===3)arc(start,end)
      else projectile(from,{...end,size:0},range/1250,i===8?18:14)
      const hits=monsters.filter(q=>!q.dead&&(i!==37||q.active)&&frame(q).hit).sort((u,v)=>frame(u).along-frame(v).along)
      hits.forEach((q,k)=>{
        const d=max(0,frame(q).along)
        const f=spread(el,hits.length)/s.count*(i===39&&k?.65:i===30?1-.33*d/range:1)
        later(wall||el===3?0:d/1250,()=>{
          if(q.dead)return
          strike(q,f);impact(q)
          if(!k)spellSound(i,true)
        })
      })
    })
    return
  }
  const center=mode==='self'?origin:mode==='ground'?pos(m.x,m.y):m
  const storm=new Map()
  let delay=i===10?.54:0
  if([0,1,5,13,32].includes(i)){
    delay=i===13?.58:clamp(dst(origin,m)/(i===32?1850:1085),.12,.52)
    const p=i===13?pos(center.x-176,center.y-584):from
    if(i===13)effect('ring',center,c,delay,rad)
    projectile(p,m,delay,({0:18,1:13,5:6,13:47,32:7})[i])
  }
  for(let j=0;j<s.count;j++)later(delay+j*(i===22?.16:1),()=>{
    if(!rad&&m?.dead)return
    if(el===3)arc(pos(center.x+sin(j*12+now)*67,center.y-467),center)
    impact(center);spellSound(i,true)
    const hits=rad?monsters.filter(q=>!q.dead&&dst(center,q)<=rad):[m]
    for(const q of hits){
      if(i===18){const last=storm.get(q),n=last?.j===j-1?last.n+1:1;storm.set(q,{j,n});slowEnemy(q,.2+n*.1,1.3)}
      if(i===25&&j===0)addLoad(q)
      if(i===27)arc(center,q)
      strike(q,spread(el,hits.length)*(i===0&&q!==m?.65:1)/s.count)
    }
  })
}

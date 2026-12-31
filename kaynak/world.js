// World coordinates shared by navigation, scenery, monster camps and both maps.
const W=15360,H=12480,HOME={x:8000,y:5440}
const PIN=[
 [8000,5440,'Velmora','Kraliyet Meydanı','Güvenli bölge'],
 [4740,5200,'Taş Köprü','Batı Yakası','Seviye 1–2'],
 [11300,5200,'Eski Değirmen','Doğu Yakası','Seviye 11–12'],
 [5000,2480,'Örümcek Korusu','Kuzey Ormanı','Seviye 3–4'],
 [11000,2480,'Kurt İni','Kuzey Ormanı','Seviye 13–14'],
 [5000,7950,'Kehribar Geçidi','Altın Vadi','Seviye 5–6'],
 [11000,7950,'Sis Bataklığı','Güney Deltası','Seviye 15–16'],
 [2300,3500,'Yitik Avlu','Batı Hisarı','Seviye 7–8'],
 [13650,3500,'Kırağı Zirvesi','Ak Dağlar','Seviye 17–18'],
 [2750,6950,'Köz Yarığı','Kül Ülkesi','Seviye 9–10'],
 [13500,7100,'Kara Surlar','Kızıl Hisar','Seviye 19–20'],
 [12500,10750,'Lanetli Çöl','Gömülü Krallık','Seviye 20']
]
// Bölgenin zorluk sırası: batı yakası 1–5 (sv 1–10), doğu yakası 6–10 (sv 11–20), Lanetli Çöl 11. Can, exp, ganimet ve malzeme değeri bu sıradan gelir; bölge numarası yalnız yeri ve görünüşü anlatır.
// Seviye sınırı. Yeni harita gelince buradan artar.
const TOPLEVEL=20
const TIER=[0,1,6,2,7,3,8,4,9,5,10,11]
// Şehir: sur çizgileri (doğu-batı kapılarında kesik), kuzey-güney kemerleri ve iç sokaklar.
const inCity=(...p)=>p.map(([x,y])=>[8000+x,5200+y])
const CITY={
 walls:[
  inCity([-1720,-190],[-1660,-640],[-1360,-1090],[-820,-1400],[-120,-1500],[495,-1455]),
  inCity([925,-1455],[1370,-1180],[1690,-690],[1770,-190]),
  inCity([1770,200],[1710,720],[1340,1200],[740,1440],[230,1500],[-205,1500]),
  inCity([-635,1500],[-1020,1390],[-1400,1110],[-1650,690],[-1720,200])],
 // Kemerin duvar gövdesi içeri doğru uzanır.
 arches:[[...inCity([495,-1470],[925,-1470]),1],[...inCity([-635,1500],[-205,1500]),-1]],
 lanes:[
  [150,...inCity([400,-240],[560,-620],[690,-980],[710,-1300],[710,-1500])],
  [150,...inCity([0,400],[-90,780],[-400,1090],[-420,1330],[-420,1520])],
  [104,...inCity([-1270,0],[-1260,-470],[-1000,-760],[-540,-890],[-470,-560],[-410,-240])],
  [104,...inCity([1290,0],[1280,-460],[1090,-800],[690,-980])],
  [108,...inCity([-1390,0],[-1380,690],[-1040,790],[-90,780])],
  [108,...inCity([1390,0],[1380,690],[1040,780],[500,745],[-90,780])],
  [250,...inCity([330,735],[700,735])]]
}
const cityEdges=(()=>{
 const p=CITY.walls.flat()
 return p.map(([a,b],i)=>{const [c,d]=p[(i+1)%p.length],l=Math.hypot(c-a,d-b),n=[(d-b)/l,-(c-a)/l]
  return [n[0],n[1],n[0]*(a-8000)+n[1]*(b-5200)]})
})()
const paths=[[210,[4740,5200],[8000,5200],[11300,5200]],[150,[8400,4960],[8560,4580],[8690,4220],[8710,3900],[8710,3600],[8650,3000],[8240,2050]],
 [150,[8000,5600],[7910,5980],[7600,6290],[7580,6530],[7580,6900],[7690,7600],[7960,8450]],
 [132,[5000,2480],[5770,2300],[6270,2310],[7010,2300],[8150,1980],[9290,2380],[10100,2160],[11000,2480]],
 [126,[5000,7950],[5740,8070],[6300,8060],[7000,8060],[8050,8510],[9040,8010],[10000,8300],[11000,7950]]]
{
 // Batı yakası
 const line=(d,...pts)=>paths.push([d,...pts])
 line(160,[5000,2480],[4680,3130],[4330,3830],[4560,4610],[4730,5200],[4920,5800],[4600,6480],[4830,7260],[5000,7950])
 line(134,[5000,2480],[3800,1880],[2870,2200],[2030,3400],[2480,4100],[2230,5000],[2620,5800],[2560,6700],[2420,7550],[2830,8180],[3700,8480],[5000,7950])
 line(116,[2030,3400],[3010,3760],[3210,4580],[4730,5200],[3300,5720],[3080,6350],[2560,6700])
 line(100,[1440,6107],[1760,6190],[2150,6010],[2590,6010])
 line(100,[1010,7250],[1380,7440],[1930,7290],[2470,7270])
 line(99,[4730,5200],[3510,4930],[3080,5240],[2300,5060])
 line(92,[3338,3470],[3345,3590],[3215,3700],[3060,3790])
 line(100,[2560,2560],[2300,2250],[2200,1760])
 // Doğu yakası: yol kara dağın batısından dolanır, kapılara birer sapak çıkar.
 line(160,[11000,2480],[11480,3400],[11020,4290],[11270,5200],[11700,5920],[10920,6930],[11000,7950])
 line(134,[11000,2480],[12200,1980],[13130,2250],[13900,3150],[13780,4200],[13250,5050],[12850,5850],[12900,6850],[13650,7500],[13460,8130],[12300,8480],[11000,7950])
 line(116,[11270,5200],[12050,5150],[12900,5650])
 line(99,[11270,5200],[12100,4350],[12990,3760],[13740,3450])
 line(110,[12930,6780],[13480,7010],[13950,6900],[14300,6770])
 line(100,[11000,2480],[11000,2150],[11000,1850])
}
// Bataklık suları: [x, y, en, boy, yolu keser]. Hepsi sığdır, içinden yürünür.
const POOLS=[[10040,8215,265,330,1],[11385,8110,245,340,1],
 [10270,7770,400,165,0],[11790,7600,360,170,0],[10480,7390,280,120,0],[11560,8690,430,165,0],
 [10760,8590,300,135,0],[10010,8790,330,130,0],[11500,7280,240,105,0]]
const quad=(a,b,c,t)=>[0,1].map(i=>a[i]*(1-t)**2+2*b[i]*t*(1-t)+c[i]*t*t)
// Bataklıkta iskele yoktur: sığ sudan yürünür, taş yol suyun altından geçer.
const BOARDS=[]
const clearings=[[8000,5200,2090,1800],...PIN.slice(1,11).map(([x,y])=>[x,y,1300,945])]
const stream=[[6500,0],[6300,2310],[6190,3420],[5760,5200],[6170,6730],[6300,8060],[6010,10400]]
const crossings=[[5760,5200,650,232],[6300,2310,626,202],[6300,8060,626,202]]
function river(y){
 let n=1
 while(n<stream.length-1&&y>stream[n][1])n++
 const [a,b]=stream[n-1],[c,d]=stream[n],t=Math.max(0,Math.min(1,(y-b)/(d-b)))
 return a+(c-a)*t*t*(3-2*t)+Math.sin(y*.022)*9+Math.sin(y*.041)*4
}
function bank(y){return 152+Math.sin(y*.009)*23+Math.cos(y*.012)*11}
function crossing(x,y){return crossings.some(([a,b,w,h])=>Math.abs(y-b)<h/2-12&&Math.abs(x-a)<w/2)}
function wet(x,y){return y>1150&&Math.abs(x-river(y))<bank(y)+22&&!crossing(x,y)}
// Şehir merkezinde 0, sur çizgisinde 1.
function townDist(x,y){
 const u=x-8000,v=y-5200
 if(u<-2700||u>2700||v<-2300||v>2300)return 2
 let k=0
 for(const [a,b,d] of cityEdges){const q=(a*u+b*v)/d;if(q>k)k=q}
 return k
}
// Karanın sınırı: batı ve güney deniz, kuzey ve doğu dağ. Kıyı çizgisini terrain/crypt.cjs bu mesafeden çizer: içeride artı, dünya birimi.
const LAND=[[1000,20000,-4000,9200],[-3000,6000,4700,9000],[9900,20000,6000,12060]]
const slab=(x,y,[a,b,c,d],r=1500)=>{
 const p=Math.abs(x-(a+b)/2)-(b-a)/2+r,q=Math.abs(y-(c+d)/2)-(d-c)/2+r
 return r-Math.hypot(Math.max(p,0),Math.max(q,0))-Math.min(Math.max(p,q),0)
}
const coastGap=(x,y)=>Math.max(slab(x,y,LAND[0]),slab(x,y,LAND[1]),slab(x,y,LAND[2]))
// Dağların oturduğu yerler [x0,x1,y0,y1]: kuzey, doğu, kırmızı kapı, zindan, mezar kapısı, kurt mağarası, donmuş şelale.
// Köz Demirhanesi: avlu zemininin yeri [x, y, ölçek]; dağları daglar.cjs, ateşi ve dumanı nature.js/koru.js çizer.
const FORGE=[-60,5480,1.05]
// Kendi zemini olan alanlar: ejder halkası [x, y, yarı en, yarı boy] ve çitli mezarlık [sol, üst, sağ, alt]
const RUNE=[2040,5585,345,215]
const GRAVE=[2740,2440,4020,3460]
// Mezarlığın çiti: kıvrımlı, yer yer basamaklı. ust/alt ön parçaların ortası, yan parçalar kenarı izler; yikik olan parça çökmüştür.
const YARDFENCE=(()=>{
 const ust=[2640,2562,2508,2490,2536,2622].map((y,i)=>[2790+197*(i+.5),y]),alt=[[2936,3322],[3133,3392],[3541,3404],[3738,3338]],kapi=[3338,3424]
 const kenar=(a,b,k)=>Array.from({length:10},(_,i)=>{const t=i/9;return [a[0]+(b[0]-a[0])*t+k*Math.sin(Math.PI*t)+9*Math.sin(i*2.3),a[1]+(b[1]-a[1])*t]})
 const sol=kenar([2790,2640],[2838,3322],-46),sag=kenar([3972,2622],[3837,3338],38)
 return {ust,alt,kapi,sol,sag,yikik:4,ic:[...ust.flatMap(([x,y])=>[[x-98,y],[x+98,y]]),...sag,...alt.slice().reverse().flatMap(([x,y])=>[[x+98,y],[x-98,y]]),...sol.slice().reverse()],
  yol:[[3338,3470],[3322,3330],[3388,3200],[3400,3070],[3340,2960],[3352,2850]],kol:[[3400,3090],[3540,3050],[3660,3080]],lahit:[3352,2800],cukur:[3700,3110]}
})()
const MOUNT=[[-9e3,420,4650,9000],[-9e3,1130,4650,5930],[-9e3,1580,5600,6480],[-9e3,1500,6560,7480],[-9e3,1000,7480,7900],[-9e3,1930,7900,9200],[-9e3,3e4,-9e3,1290],[14640,3e4,-9e3,3e4],[14150,3e4,5350,6930],[13640,3e4,10500,11270],[14050,3e4,9880,10500],[14350,3e4,4800,7750],[14350,3e4,9150,12050],[1500,2900,0,1700],[10330,11670,0,1790],[13000,14400,0,1660]]
const mountGap=(x,y)=>MOUNT.reduce((m,[a,b,c,d])=>{const p=Math.max(a-x,x-b),q=Math.max(c-y,y-d);return Math.min(m,p>0&&q>0?Math.hypot(p,q):Math.max(p,q))},1e9)
const landGap=(x,y)=>Math.min(coastGap(x,y),mountGap(x,y))
// Lanetli Çöl: güneydoğu, Sis Bataklığı ve Kara Surlar'dan yürünerek girilir. Tapınak kum dağının içindedir. Zemini terrain/crypt.cjs boyar.
const CRYPT={
 isle:[12250,10700,2350,1400], glade:[13850,11440,540,270], gate:[14410,11100,620],
 trails:[
  [118,[11000,7950],[11150,8450],[11080,8900],[11200,9400],[11350,9900],[11200,10500],[11500,11000],[12200,11200],[12950,11300],[13850,11440]],
  [118,[13300,8230],[12900,8700],[12250,9050],[11750,9450],[11350,9900]]],
 boards:[]
}
// Çakal heykelinin gözleri ve kapı aralığı (yeşil ışık): [x, y, en, boy]
const JACKAL=[[14500,10369,26,12],[14372,10372,15,9],[14472,10896,20,150]]
// Nehrin doğduğu şelale: resmin yeri [x, y, en, boy]. Zemine işlenir, akışını nature.js çizer.
const FALL=[5905,745,720,675]
const inOval=(x,y,[a,b,w,h],pad=0)=>Math.hypot((x-a)/(w+pad),(y-b)/(h+pad))
function inCrypt(x,y){return y>9230&&x>9300}
// Bölge ağırlıkları: hepsi aynı büyüklükte olsun diye hesaplandı (terrain ölçümü).
const WEIGHT=[0,-0.76,2.5,-3.12,0.05,-2.65,-0.67,-1.36,3.38,-0.37,3.01].map(v=>v*1e6)
function zoneAt(x,y){return inCrypt(x,y)?11:baseZone(x,y)}
function baseZone(x,y){
 if(townDist(x,y)<1.04)return 0
 let id=1,low=Infinity
 for(let i=1;i<11;i++){
  const d=(x-PIN[i][0])**2+1.45*(y-PIN[i][1])**2-WEIGHT[i]
  if(d<low){low=d;id=i}
 }
 return id
}
function smoothTrack(c,[,p,...more]){
 c.beginPath();c.moveTo(...p)
 more.forEach(([x,y],i)=>{const n=more[i+1]
 if(n)c.quadraticCurveTo(x,y,(x+n[0])/2,(y+n[1])/2)
 else c.lineTo(x,y)})
}
// Slots 24–39 are wilderness pieces. Slots 40–51 are royal architecture and frontier pieces.
// Son iki sayı: ters yön ve çatı rengi.
const sites=[[18,7190,5690,247],[19,8950,5000,238],[20,8860,5670,240],[21,7050,5000,238]]
for(const [t,x,y,w,f=0,v=0] of [
 [40,0,-470,740],[44,-225,-385,80],[44,225,-385,80],[13,1020,-1005,415],
 // Boyama evler. Her çatı rengi en fazla iki kez.
 [12,-690,-965,360,0,3],[12,1540,-150,345,0,1],
 [15,-725,1195,430],[15,885,1205,430,0,1]
])sites.push([t,8000+x,5200+y,w,f,v])
// Bölgelerin boyama setinden gelen büyük parçaları
// Dönen eski değirmen: oyuncunun çok sevdiği parça, KALDIRMA.
sites.push([17,10815,4830,610,1])
// Yalnız terrain/bake.cjs kullanır: eski av noktalarının çevresi süssüz kalır. Oyundaki yaratıklar camps.js içindedir.
const spawnGroups=[]
for(let z=1;z<=10;z++){
 const [x,y]=PIN[z],lo=[0,1,3,5,8,11,15,19,23,27,31][z],n=[0,14,17,16,4,16,16,16,16,16,16][z]
 for(let j=0;j<n;j++){
   const a=j*2.39996+z*.76,r=360+((j*179+z*59)%525)
   spawnGroups.push(['wolf',lo+j%[0,2,2,3,3,4,4,4,4,4,4][z],[[Math.round(x+r*Math.cos(a)),Math.round(y+.69*r*Math.sin(a))]]])
 }
 if(z===4||z===10)spawnGroups.push([z===4?'alpha':'emperor',z===4?14:20,[[x,y-239]]])
}
// Şehirdeki 3B görünümlü eşyalar: [ad, meydana göre x, y]. Yerleri terrain/yerlesim.cjs haritaya yazar.
const TOWN=[
 // Yapılar
 ['taverna',-910,-345],['kulesi',985,-400],['firin_',-1135,560],['demirci_',1165,590],['ev2',-1500,-165],['ev1',-1075,-890],['ev2',-270,-1045],['ev1',300,-1240],['taverna',1470,-600],['firin_',1200,1050],
 // Katedralin önü: çiçeklikler, banklar meydana bakar, iki yanda servi
 ['ciceklik',-335,-392],['ciceklik',335,-392],['tasbank',-575,-268],['tasbank',575,-268],['saksicali',-705,-205],['saksicali',705,-205],['servi',-470,-455],['servi',470,-455],
 // Meydanın ekseni: heykel güney girişinde
 ['heykel_',0,455],['sokaklamba',-250,470],['sokaklamba',250,470],['sokaklamba',-1010,-150],['sokaklamba',1010,150],
 // Pazar sokağı: iki tezgâh yan yana
 ['tezgah',330,640],['tezgah2',700,640],['elmasepet',515,670],['sandiklar',160,650],['cuvallar',890,660],
 // Çeşme avlusu
 ['cesme_',-560,-610],['lavanta',-770,-590],['lavanta',-360,-600],['samanaraba_',-1240,-440],
 // Gül bahçesi
 ['cardak',425,-800],['citcali',300,-730],['servi',300,-900],
 ['kuyu_',440,-1060],['pano',-750,-160],['tahtabank',1250,-165],['tahtabank',-1260,205],['ficilar',-660,600],['silahtezgah',700,440],['yalak',-1240,-120],
 ['kiraz',-380,590],['kiraz',1330,250],['servi',800,-1080],['servi',1235,-810],['servi',-1330,300],['kiraz',-880,-640]
]

// Every map pixel corresponds directly to terrain. All road overlays share the navigation curves.
const parchment=document.createElement('canvas')
let itinerary=null,landmark=null,rollover=null
function project96({x,y}){return pos(x*1536/W,y*MH/H)}
function inverse96({x,y}){return pos(x*W/1536,y*H/MH)}
const MH=1248 // harita resminin boyu, dünya oranında
const mapPlaces=PIN.map(([x,y],z)=>[x*1536/W,(z?y:5200)*MH/H,(z?y:5200)*MH/H+74])
const levelLine=z=>z?'Sv. '+areas[z].desc.split(' ')[1]:'Güvenli bölge'
// Haritada seçili bölgenin slotları ve öne çıkan tür
let campZone=0,campFoe=null
const campOf=(species,elite=false)=>camps.find(c=>c.species===species&&c.elite===elite)||camps.find(c=>c.species===species)
function buildAtlas(){
  parchment.width=1536;parchment.height=MH
  const c=parchment.getContext('2d')
  c.drawImage(images.overview,0,0,1536,MH)
  c.fillStyle='#17120e57';c.fillRect(0,0,1536,MH)
  c.save();c.scale(1536/W,MH/H)
  c.lineJoin=c.lineCap='round'
  for(const track of [...CRYPT.trails,...paths]){
    // Elle boyanmış toprak yol: üst üste kayan, kesik kesik fırça izleri. Işık yalnız seçilen rotada yanar.
    const sand=CRYPT.trails.includes(track),[d,...pts]=track,big=d>140?1:d>120?.84:.68
    for(const [width,color,dx,dy,dash] of [[92,'#1a100812',4,10],[70,'#1c110924',-6,9],[50,sand?'#6d50303d':'#5f452a5c',3,3],[40,sand?'#8f6d433d':'#80623f57',-7,-2,[190,34,320,52,90,21]],[31,sand?'#b08c5a42':'#a3825652',6,4,[84,43,230,66,35,18]],[15,'#c8a87438',-9,-6,[46,96,120,140,22,60]],[11,'#c8a87430',11,8,[70,130,31,88]],[8,'#3a261582',-15,2,[23,140,60,210]],[7,'#3a26156e',17,-3,[50,180,19,96]]]){
      c.save();c.translate(dx*big,dy*big);smoothTrack(c,[d,...pts]);c.setLineDash((dash||[]).map(v=>v*1.6));c.lineDashOffset=pts[0][0]*.7+width*9
      c.lineWidth=width*big;c.strokeStyle=color;c.stroke();c.restore()
    }
  }
  c.restore()
  const shade=c.createRadialGradient(768,MH/2,296,768,MH/2,980)
  shade.addColorStop(0,'#0a080400');shade.addColorStop(.75,'#130c0842');shade.addColorStop(1,'#0e0905dd')
  c.fillStyle=shade;c.fillRect(0,0,1536,MH)
  c.strokeStyle='#bf9b60aa';c.lineWidth=2;c.strokeRect(15,15,1506,MH-30)
}
function mapDraw(c, w, h) {
  let width = 2520,
    k = w / width
  c.save()
  c.clearRect(0, 0, w, h)
  c.translate(w / 2, h / 2)
  c.scale(k, k)
  c.translate(-G.x, -G.y)
  c.drawImage(images.overview, 0, 0, W, H)
  c.fillStyle = '#100b1388'
  c.fillRect(G.x - width / 2, G.y - width / 2, width, width)
  for (let v of [...paths, ...CRYPT.trails]) {
    smoothTrack(c, v)
    c.strokeStyle = '#b08d5a45'
    c.lineWidth = 46
    c.stroke()
  }
  function dot(o, r, color) {
    if (dst(G, o) > 1920) return
    c.beginPath()
    c.arc(o.x, o.y, r, 0, T)
    c.fillStyle = color
    c.fill()
    c.lineWidth = 12
    c.strokeStyle = '#241307'
    c.stroke()
  }
  for (let m of monsters)
    if (!m.dead && abs(m.x - G.x) < 1300 && abs(m.y - G.y) < 1300)
      dot(m, m.kind === 3 ? 81 : 40, m.elite?'#d48aff':m.kind === 3 ? '#ff9344' : m.active ? '#ff6154' : '#d7b562')
  for (let b of G.boxes) dot(b, 30, gold)
  for (let n of citizens) dot(n, 52, '#81ffe5')
  dot(gate, 60, '#4fd6ff')
  c.beginPath()
  c.moveTo(G.x, G.y)
  for (let a of path) c.lineTo(a.x, a.y)
  c.strokeStyle = gold
  c.lineWidth = 16
  c.stroke()
  c.translate(G.x, G.y)
  c.rotate((G.d * PI) / 4)
  c.beginPath()
  c.moveTo(102, 0)
  c.lineTo(-59, -60)
  c.lineTo(-30, 0)
  c.lineTo(-59, 60)
  c.closePath()
  c.fillStyle = '#83fffd'
  c.strokeStyle = '#241903'
  c.lineWidth = 14
  c.fill()
  c.stroke()
  c.restore()
}
function journey96(dest){
  return route(G,dest,true)
}
let previewOrigin
function preview96(dest){
  previewOrigin=pos(G.x,G.y)
  return journey96(dest)
}
function chartPaint(){
  const canvas=$('mapcanvas')
  if(!canvas)return
  if(itinerary&&previewOrigin&&dst(G,previewOrigin)>128)itinerary=preview96(landmark)
  const c=canvas.getContext('2d')
  c.save();c.drawImage(parchment,0,0)
  const text=(msg,x,y,size,color='#ffe3a4',width=255)=>{
    c.font='bold '+size+'px Plex,serif';c.textAlign='center'
    c.shadowColor='#060505';c.shadowBlur=8;c.strokeStyle='#150e08';c.lineWidth=4;c.lineJoin='round'
    c.strokeText(msg,x,y,width);c.fillStyle=color;c.fillText(msg,x,y,width);c.shadowBlur=0
  }
  text('Velmora  ·  İki Yaka',256,79,34,'#ffdc95',322)
  c.save();c.translate(51,59);c.fillStyle='#ebbd74'
  for(let j=0;j<8;j++){
    c.rotate(PI/4);c.beginPath();c.moveTo(0,0);c.lineTo(-5,6);c.lineTo(0,j%2?35:22);c.lineTo(5,6);c.fill()
  }
  c.beginPath();c.arc(0,0,21,0,T);c.strokeStyle=gold;c.lineWidth=1.5;c.stroke();c.restore()
  text('N',51,23,17)
  const lineToRoute=(route,color,width)=>{
    c.save();c.beginPath()
    const a=project96(G)
    c.moveTo(a.x,a.y)
    for(const p of route){const q=project96(p);c.lineTo(q.x,q.y)}
    c.lineCap='round';c.strokeStyle=color;c.shadowColor='#ffb420';c.shadowBlur=10
    c.lineWidth=width;c.setLineDash([1,12]);c.stroke();c.restore()
  }
  if(path.length)lineToRoute(path,itinerary?'#86fffb':'#fff19d',6)
  if(itinerary)lineToRoute(itinerary,'#fff3b4',6)
  mapPlaces.forEach(([x,y,baseline],z)=>{
    const chosen=areas[z]===landmark||landmark?.zone===z||(!landmark&&rollover===areas[z])
    const r=chosen?47:40
    c.save()
    c.translate(x,y)
    c.shadowColor=chosen?'#ffaf19':'#120c08';c.shadowBlur=chosen?24:13
    c.fillStyle='#21190fde';c.beginPath();c.arc(0,0,r,0,T);c.fill()
    c.strokeStyle=chosen?'#ffe489':'#c49b59';c.lineWidth=chosen?5:3;c.stroke()
    c.clip();c.shadowBlur=0
    if(z){
      const f=artIndex[habitats[z][0][0]].frame,pack=images['pack'+floor(f/16)],s=pack.width/4
      c.drawImage(pack,f%4*s,floor(f/4)%4*s,s,s,-r,-r,2*r,2*r)
    }else c.drawImage(images.realm,...SCENE.layout[40],-r,-r,2*r,2*r)
    c.restore()
    const g=c.createLinearGradient(x-126,0,x+126,0)
    g.addColorStop(0,'#08060400');g.addColorStop(.25,'#080604c9');g.addColorStop(.75,'#080604c9');g.addColorStop(1,'#08060400')
    c.fillStyle=g;c.fillRect(x-126,baseline-27,252,z?62:37)
    text(areas[z].name,x,baseline,chosen?32:29,chosen?'#fff4b9':'#ffe3a4',229)
    if(z)text(levelLine(z),x,baseline+27,23,areas[z].low>G.level+4?'#ff8f78':'#ffedc3',182)
    if(z===4||z===10)text('♛',x+39,y-28,34,'#ffcf48')
  })
  for(const v of camps)if(v.zone===campZone){
    const p=project96(v),lit=v===landmark||(!v.elite&&!v.boss&&v.species===campFoe),color=v.boss?'#ffcf48':v.elite?'#d79bff':v.party?'#ff8a73':'#fff0cf'
    c.save();c.translate(p.x,p.y)
    c.shadowColor=v===landmark?'#ffaf19':'#000';c.shadowBlur=v===landmark?18:8
    c.fillStyle=lit?'#4a2a12f2':'#17100bdd';c.strokeStyle=color;c.lineWidth=v===landmark?4:lit?3:2
    c.beginPath();c.arc(0,0,v.party||v.boss?19:16,0,T);c.fill();c.stroke();c.restore()
    text(v.boss?'♛':v.elite?'◆':String(v.level),p.x,p.y+7,v.boss||v.elite?20:19,color)
  }
  for(const b of G.boxes){const p=project96(b);text('◆',p.x,p.y,18,'#ffd05c')}
  if(landmark&&!areas.includes(landmark)&&!camps.includes(landmark)){
    const a=project96(itinerary?.at(-1)||landmark);text('⚑',a.x,a.y,42)
  }
  const {x,y}=project96(G)
  c.translate(x,y);c.shadowBlur=13;c.shadowColor='#15fbff'
  c.fillStyle='#08222cdd';c.lineWidth=3;c.strokeStyle='#80fdff'
  c.beginPath();c.arc(0,0,20,0,T);c.fill();c.stroke()
  c.beginPath();c.arc(0,0,28+6*sin(now*4),0,T);c.strokeStyle='#80fdff89';c.stroke()
  c.rotate(G.d*PI/4);c.beginPath();c.moveTo(18,0);c.lineTo(-11,-11);c.lineTo(-6,0);c.lineTo(-11,11);c.closePath()
  c.fillStyle='#ecffff';c.fill();c.restore()
  const halt=$('panels').querySelector('[data-act="halt"]')
  if( halt )halt.hidden=!path.length
  const way=itinerary||path
  const estimate=ceil(way.reduce((n,b,j)=>n+dst(j?way[j-1]:G,b),0)/(300*movementRate()))
  $('regionInfo').textContent=(landmark?.name||rollover?.name||(landmark?.zone?areas[landmark.zone].name:area().name))+(way.length?'  ·  '+estimate+' sn':'')
}
function chartTarget(e){
  const r=$('mapcanvas').getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width*1536,y=(e.clientY-r.top)/r.height*MH
  const near=camps.filter(v=>v.zone===campZone).map(v=>{const p=project96(v);return [hypot(x-p.x,y-p.y),v]}).sort((a,b)=>a[0]-b[0])[0]
  if(near&&near[0]<24)return near[1]
  let best=-1,score=Infinity
  mapPlaces.forEach(([a,b,t],j)=>{
    if(abs(x-a)<113&&y>b-53&&y<t+39){
      const d=hypot(x-a,y-(b+t)/2)
      if(d<score){score=d;best=j}
    }
  })
  return areas[best]||inverse96({x,y})
}
function showMap(){
  const root=$('panels')
  root.className='eastMap'
  root.innerHTML=closeX+'<div id="mapFrame"><canvas id="mapcanvas" width="1536" height="'+MH+'"></canvas><div class="trail96"><b id="regionInfo"></b>'+action('halt','Dur')+'</div></div><section id="journal"></section>'
  const canvas=$('mapcanvas'),book=$('journal')
  let z=0,species=null,elite=false
  function selectSite(dest,who){
    landmark=dest;rollover=null
    z=zoneAt(dest.x,dest.y)
    species=who||dest.species||habitats[z][0]?.[0]
    elite=!!dest.elite
    campZone=z;campFoe=species
    itinerary=preview96(dest)
    journal();chartPaint()
  }
  function journal(){
    let body=''
    if(!z){
      body='<div class="locals96">'+citizens.map(n=>action('npc96:'+n.action,n.name,n===landmark?'active':'')).join('')+'</div>'
    }else{
      const row=habitats[z].map(([id,name,,kind])=>{
        const f=artIndex[id].frame, rare=spawn.some(m=>m.elite&&m.species===id)
        return '<button data-foe="'+id+'" class="'+(id===species?'active':'')+'"><i style="background-image:var(--pack'+floor(f/16)+');background-position:'+(f%4*100/3)+'% '+(floor(f/4)%4*100/3)+'%">'+(kind===3?'♛':rare?'<em class="eliteGem">◆</em>':'')+'</i>'+name+'</button>'
      }).join('')
      const cards=regionLoot(z).map(id=>{
        const v=items[id],pin=v.slot>=0?'data-pin="'+id+'"':''
        return '<button '+pin+' class="'+(G.pin===id?'active':'')+'" aria-label="'+v.name+'" data-hint="item:'+id+'"><i>'+relic(id)+(G.pin===id?'<em>◆</em>':'')+'</i></button>'
      }).join('')
      const hasElite=spawn.some(m=>m.zone===z&&m.species===species&&m.elite)
      body=(z===11?'<div class="locals96">'+action('npc96:kapi','Zindan kapısı','kapi'===landmark?.action?'active':'')+'</div>':'')+'<div class="foes96">'+row+'</div><div class="grade96">'+(hasElite?'<button data-j="elite" class="'+(elite?'active':'')+'">◆ '+(elite?'Slota dön':'Elitin yerini göster')+'</button>':bestiary[species][1]===3?'♛ Boss':'◆')+'</div>'+
        '<div class="gains96">Ganimet · '+ranks[regionGrade(TIER[z])]+'</div><div class="drops96">'+cards+'</div><small>Eşyayı incelemek için üzerine gel.<br>Takip etmek için ekipmana tıkla.<br>Daire içindeki sayı slotun seviyesidir; kırmızı parti, mor elit.</small>'
    }
    book.innerHTML='<header>'+areas[z].name+'</header><span>'+levelLine(z)+'</span>'+body+action('march','Yola çık　➤','march96')
  }
  book.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const {foe,pin,j,act}=b.dataset
    if(act?.startsWith('npc96:'))return selectSite(act==='npc96:kapi'?gate:citizens.find(v=>v.action===act.slice(6)))
    if(act)return
    if(foe){species=foe;elite=false}
    if(j==='elite'){
      elite=!elite
      landmark=campOf(species,elite)||areas[z]
      itinerary=preview96(landmark)
    }
    if(foe){campFoe=foe;landmark=campOf(foe)||areas[z];itinerary=preview96(landmark)}
    if(pin){
      G.pin=G.pin===pin?null:pin
      G.pinHunt=G.pin?{species:items[pin].source,elite:false}:null
      save()
    }
    journal();chartPaint();$('tip').hidden=true
  }
  const frame = $('mapFrame')
  let pan = null,
    moved = false,
    mag = 1,
    x = 0,
    y = 0
  function project() {
    x = clamp(x, frame.clientWidth * (1 - mag), 0)
    y = clamp(y, frame.clientHeight * (1 - mag), 0)
    canvas.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + mag + ')'
    canvas.style.cursor = pan ? 'grabbing' : mag > 1 ? 'grab' : 'crosshair'
  }
  frame.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      let r = frame.getBoundingClientRect(),
        k = clamp(mag * Math.exp(-e.deltaY * 0.0015), 1, 3)
      x -= (k / mag - 1) * (((e.clientX - r.left) * frame.clientWidth) / r.width - x)
      y -= (k / mag - 1) * (((e.clientY - r.top) * frame.clientHeight) / r.height - y)
      mag = k
      project()
    },
    { passive: false },
  )
  canvas.onpointerdown = (e) => {
    moved = false
    if (e.button === 0 && mag > 1) {
      pan = { x, y, cx: e.clientX, cy: e.clientY }
      canvas.setPointerCapture(e.pointerId)
      project()
    }
  }
  canvas.onpointercancel = canvas.onpointerup = () => {
    pan = null
    project()
  }
  canvas.onpointermove = (e) => {
    if (pan) {
      const dx = e.clientX - pan.cx,
        dy = e.clientY - pan.cy,
        k = frame.clientWidth / frame.getBoundingClientRect().width
      if (moved || hypot(dx, dy) > 4) {
        moved = true
        x = pan.x + dx * k
        y = pan.y + dy * k
        project()
      }
      return
    }
    const obj=chartTarget(e)
    rollover=obj.name?obj:null
  }
  canvas.onpointerleave=()=>{rollover=null}
  canvas.onclick=e=>{if(!moved)selectSite(chartTarget(e));moved=false}
  const pinned=items[G.pin]?.source
  const chosenFoe=G.pinHunt?.species
  const matched=chosenFoe&&Object.hasOwn(fieldDrops,chosenFoe)&&
    (G.pinHunt.elite?eliteDrops:fieldDrops)[chosenFoe]?.[G.pin]
  const pinSource=matched?chosenFoe:pinned&&fieldDrops[pinned][G.pin]?pinned:
    Object.keys(fieldDrops).find(k=>fieldDrops[k][G.pin])
  const pinElite=matched&&G.pinHunt.elite?spawn.find(m=>m.elite&&m.species===chosenFoe):null
  if(pinSource){
    const pinBoss=bestiary[pinSource][1]===3&&spawn.find(m=>m.species===pinSource)
    selectSite(pinElite||pinBoss||campOf(pinSource)||areas[artIndex[pinSource].zone],pinSource)
    if(pinElite){elite=true;journal()}
    journal()
  }else if(path.length){
    const dest=path.at(-1)
    selectSite(areas.find(q=>dst(dest,q)<100)||dest)
    itinerary=null
  }else selectSite(areas[G.zone||3])
}

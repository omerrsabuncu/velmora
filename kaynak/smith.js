// Per-item tiers are immutable templates. Selection and sales bind to actual stack objects.
const refineRates=[0,100,100,100,70,70,60,30,5,2,1]
const trinaRates=[0,0,0,0,100,100,70,40,15,6,3]
const plusBadge=id=>items[id]?.plus?'<i class="plus">+'+items[id].plus+'</i>':''
// Rün halkası meydandaki taş çemberin ortasında ve içindedir.
const ANVIL_RING={dy:-55,r:156,flat:1.14}
let forging=false, forgeLight=null, rehearsal=null
function drawWorkshop(o){
  const {x,y,w}=o,anvil=o.t===22,h=anvil?w*.996:w*.78
  ctx.save()
  if(G.y<y&&G.y>y-h/camera.pitch&&abs(G.x-x)<w*.49)ctx.globalAlpha=.38
  if(anvil){
    const flash=forgeLight&&forgeLight.end>performance.now()
    const tint=flash?forgeLight.c:'#a6ff55'
    // Sonuç yalnız bu alt ışıkta görünür. Örsün kendi rengi ve üstteki küre değişmez.
    ctx.save()
    ctx.translate(x,y+ANVIL_RING.dy*camera.pitch)
    ctx.scale(1,ANVIL_RING.flat)
    glyph(0,0,ANVIL_RING.r,tint,flash?1:.72,now*.5)
    ctx.scale(1,.62)
    glow(0,0,ANVIL_RING.r*1.12,tint,flash?.75:.26)
    ctx.restore()
    ctx.drawImage(images.realm,...SCENE.layout[43],x-w/2,y-h,w,h)
    glow(x,y-h*.91,69,'#a6ff55',forging?.66+.29*sin(performance.now()*.018):.29+.1*sin(now*5))
  }else ctx.drawImage(images.forge,221,628,803,626,x-w/2,y-h,w,h)
  ctx.restore()
}
function assignPotion(id){
  if(!isPot(id)||!count(id))return
  const index=items[id].kind==='hp'?0:1
  G.quickPot[index]=id
  paintBar();save();tone('equip')
  toast((index?'E':'Q')+' · '+items[id].name)
}
function resetStats96(accept){
  if(!atMaster()||gameOver)return
  if(now<combatUntil||cast||voltage||breath)return panelNote('Çatışma bittikten sonra sıfırlayabilirsin.')
  const refund=statBudget(G.level)-G.points
  if(!refund)return panelNote('Dağıtılmış stat puanın yok.')
  const off=[]
  G.worn.forEach((id,k)=>{if(id&&!meets(items[id],{level:G.level,base:initialBase}))off.push(k)})
  if(off.length+G.bag.length>28)return panelNote('Çantada '+off.length+' boş yuva gerekli.')
  if(!accept){
    $('panels').insertAdjacentHTML('beforeend','<div class="veil" id="statConfirm"><section><h3>Statları sıfırla</h3><p>'+refund+' puan geri alınacak. '+(off.length?off.length+' eşya çantaya dönecek. ':'')+'Dalın değişmez.</p><div class="row">'+action('cancelStats','Vazgeç')+action('confirmStats','Ücretsiz sıfırla')+'</div></section></div>')
    return
  }
  if(!$('statConfirm'))return
  for(const k of off){G.bag.push({id:G.worn[k],n:1});G.worn[k]=null}
  G.base=initialBase.slice();G.points=statBudget(G.level)
  statPick=-1;updateStats();save();tone('equip');refreshPanel()
  panelNote(refund+' stat puanı iade edildi.')
}
function workshopAction(key,n){
  if(key==='quickPot'&&panel==='bag'){assignPotion(n);return true}
  if(atMaster()){
    if(key==='cancelStats'){$('statConfirm')?.remove();return true}
    if(key==='resetStats'||key==='confirmStats'){resetStats96(key==='confirmStats');return true}
  }
  if(key==='recover'&&panel==='bank'){
    for(const o of G.reserve){
      while(o.n){
        const n=min(999,o.n)
        if(!addStacks(G.bag,28,o.id,n))break
        o.n-=n
      }
    }
    G.reserve=G.reserve.filter(o=>o.n);save();merchant();return true
  }
  if(panel!=='forge')return false
  if(forging)return true
  if(key==='forgeClear'){stopRehearsal();panData={};forgeWindow();return true}
  if(key==='forgePick'){stopRehearsal();forgePick(+n);return true}
  if(key==='forgeOut'){
    // Yuvadakine tıklayınca çantaya döner. Hiçbir şey harcanmaz.
    stopRehearsal()
    if(n==='trina')panData.trina=false
    else if(n==='piece')panData.piece=null
    else panData.scroll=null
    forgeWindow();return true
  }
  if(key==='preview'){stopRehearsal();rehearse();return true}
  if(key==='refine'){stopRehearsal();refine();return true}
  return false
}
// Eşya sola, parşömen ve Talih Mührü ortadaki dokuz kareden istenene konur. Sürüklemek kareyi seçer, tıklamak uygun kareye koyar.
const freeSocket=(skip=-1)=>[4,5,3,1,7,0,2,6,8].find(k=>k!==skip&&!(panData.scroll&&panData.scrollAt===k)&&!(panData.trina&&panData.trinaAt===k))
function forgePick(j){
  const o=G.bag[j]
  if(!o)return
  if(panData.piece===o){panData.piece=null;return forgeWindow()}
  if(o.id!=='trina'&&panData.scroll===o.id){panData.scroll=null;return forgeWindow()}
  if(o.id==='trina'&&panData.trina){panData.trina=false;return forgeWindow()}
  forgePlace(o)
}
function forgeDrop(o,where){
  if(forging)return
  stopRehearsal()
  const stuff=scrolls.includes(o.id)
  if(where==='piece')return stuff?panelNote('Parşömeni ortadaki dokuz kareden birine bırak.'):forgePlace(o)
  if(where==='result')return
  if(!stuff)return panelNote('Yükseltilecek eşyayı soldaki yuvaya bırak.')
  forgePlace(o,+where)
}
function forgePlace(o,cell){
  const v=items[o.id]
  if(o.kilit){forgeWindow();return panelNote('Bu eşya kilitli. Alt + tıkla kilidini açabilirsin.')}
  if(panData.result)panData={} // yeni deneme: sağdaki sonuç kalkar, hiçbir şey kendiliğinden yerleşmez
  const plan=forgePlan()
  if(o.id==='trina'){
    if(plan&&plan.to<4)return panelNote('+1, +2 ve +3 zaten garantili. Talih Mührü +4’ten sonra işe yarar.')
    if(panData.scroll&&panData.scrollAt===cell)panData.scrollAt=freeSocket(cell)
    panData.trina=false
    panData.trinaAt=cell??freeSocket()
    panData.trina=true
  }else if(scrolls.includes(o.id)){
    if(plan&&plan.scroll!==o.id)return panelNote(items[plan.id].name+' için '+items[plan.scroll].name+' gerekir.')
    if(panData.trina&&panData.trinaAt===cell)panData.trinaAt=freeSocket(cell)
    panData.scroll=null
    panData.scrollAt=cell??freeSocket()
    panData.scroll=o.id
  }else{
    if(!refinable(v)||v.plus>=10)return panelNote('Asa, Scepter veya zırh seç. Takılar ve +10 eşyalar yükseltilemez.')
    panData.piece=o
    const next=forgePlan()
    if(panData.scroll&&panData.scroll!==next.scroll){panData.scroll=null;panelNote(items[o.id].name+' için '+items[next.scroll].name+' gerekir.')}
    if(next.to<4)panData.trina=false
  }
  forgeWindow()
}
// Önizleme gösteridir: kayıt, çanta, para ve gerçek deneme etkilenmez, meydandaki ışık değişmez.
function rehearse(){
  const plan=forgePlan()
  if(!plan||rehearsal)return
  rehearsal={plan}
  forgeWindow()
  const own=rehearsal
  own.timer=setTimeout(()=>{
    if(rehearsal!==own||panel!=='forge'){stopRehearsal();return}
    rehearsal=null
    // Sonuç belirdiği anda sol ve orta boşalır. Eşya ve malzemeler zaten çantadadır.
    panData={attempt:plan,result:'Önizleme · '+items[plan.next].name,win:true,trial:true}
    playFX('rise',1.2,.3)
    forgeWindow()
  },2460)
}
function stopRehearsal(){
  if(rehearsal)clearTimeout(rehearsal.timer)
  rehearsal=null
}
function forgePlan(){
  const o=panData.piece,v=items[o?.id]
  if(!G.bag.includes(o)||!refinable(v)||v.plus>=10)return null
  const to=v.plus+1,boost=!!panData.trina&&to>=4
  const scroll=scrolls[min(2,v.grade+Number(to>=8))]
  return {id:o.id,to,scroll,boost,next:refineId(o.id,to),
    chance:(boost?trinaRates:refineRates)[to],cost:items[scroll].price+(boost?items.trina.price:0)}
}
function refine(random=Math.random){
  if(forging||panel!=='forge')return
  const plan=forgePlan(),o=panData.piece
  if(!plan)return
  if(panData.scroll!==plan.scroll)return panelNote('Önce çantandan '+items[plan.scroll].name+' seç.')
  if(!count(plan.scroll)||(plan.boost&&!count('trina')))return panelNote('Gerekli malzemeler eksik.')
  forging=true
  forgeWindow()
  // No roll, inventory mutation, sound cue or persisted result until the ritual finishes.
  setTimeout(()=>{
    if(panel!=='forge'||panData.piece!==o){forging=false;return}
    commitForge(plan,o,random)
  },2460)
}
function commitForge(plan,o,random){
  try{
    if(!forging||!G.bag.includes(o)||JSON.stringify(forgePlan())!==JSON.stringify(plan))throw Error('Eşya değişti')
    const ix=G.bag.indexOf(o)
    const next=G.bag.map(v=>({...v}))
    const win=random()*100<plan.chance
    if(win)next[ix].id=plan.next
    else next.splice(ix,1)
    for(const id of plan.boost?[plan.scroll,'trina']:[plan.scroll]){
      const k=next.findIndex(v=>v.id===id)
      if(!--next[k].n)next.splice(k,1)
    }
    const candidate={...G,bag:next}
    if(!valid(candidate))throw Error('Kayıt doğrulanamadı')
    localStorage.setItem(storeKey,JSON.stringify(candidate))
    G.bag=next
    panData={attempt:plan,result:win?'Başarılı · '+items[plan.next].name:'Eşya yandı · '+items[o.id].name,win}
    forgeLight={end:performance.now()+4200,win,c:win?'#ffbe36':'#ff3924'}
    needsFrame=true
    playFX(win?'rise':'crack',win?1.2:.65,.6)
    forging=false
    forgeWindow()
  }catch(err){
    forging=false;forgeWindow()
    if(!panData.result)panelNote('Kayıt yapılamadı. Eşya ve malzemeler korunuyor.')
    else console.error(err)
  }finally{forging=false}
}
function forgeWindow(){
  const p=forgePlan(),root=$('panels'),result=panData.result,trial=rehearsal,show=panData.attempt
  const busy=forging||trial
  const box=(id,where,act)=>'<'+(act?'button data-act="'+act+'"':'span')+(where!=null?' data-forge="'+where+'"':'')+' class="slot"'+(id?' data-hint="item:'+id+'"':'')+'>'+(id?relic(id)+plusBadge(id):'')+'</'+(act?'button':'span')+'>'
  const cells=Array.from({length:9},(_,j)=>panData.scroll&&panData.scrollAt===j?box(panData.scroll,j,busy?'':'forgeOut:scroll'):
    panData.trina&&panData.trinaAt===j?box('trina',j,busy?'':'forgeOut:trina'):box(null,j)).join('')
  const grid=seat(G.bag,28).map((o,k)=>{
    if(!o)return inCell('<span class="slot"></span>',k)
    const v=items[o.id],on=o===panData.piece||o.id===panData.scroll||(o.id==='trina'&&panData.trina)
    const usable=refinable(v)||scrolls.includes(o.id)
    return inCell('<button class="slot '+(on?'picked':!usable?'muted':'')+'" data-act="forgePick:'+G.bag.indexOf(o)+'" data-hint="item:'+o.id+'">'+relic(o.id)+plusBadge(o.id)+(o.kilit?lockBadge:'')+(o.n>1?'<i>'+o.n+'</i>':'')+'</button>',k)
  }).join('')
  const stats=id=>Object.entries(items[id].bonus).slice(0,2).map(([k,v])=>bonusLabels[k]+' '+v).join(' · ')
  const side=(html,id,empty)=>'<div>'+html+'<b>'+(id?items[id].name:empty)+'</b><small>'+(id?stats(id):'')+'</small></div>'
  const made=result&&panData.win?show.next:null
  const ready=p&&panData.scroll===p.scroll&&(!p.boost||count('trina'))
  const state=trial?'charging rehearsal':forging?'charging':result?(panData.trial?'tempered rehearsal':panData.win?'tempered':'ashes'):ready?'prepared':''
  root.className='forge96 '+state
  const title=trial?'Önizleme oynuyor…':forging?'Yükseltiliyor…':result?(panData.trial?'Önizleme　·　+'+show.to:panData.win?'Başarılı　+'+show.to:'Eşya yandı'):
    !p?'Eşyayı soldaki yuvaya koy.':ready?'Hazır　·　+'+p.to:'Şimdi '+items[p.scroll].name+' koy.'
  const flecks=busy||result?Array.from({length:19},(_,k)=>'<i style="--angle:'+k*137+'deg;--reach:'+(24+(k*13)%49)+'px;--delay:'+(k%7)*43+'ms"></i>').join(''):''
  const shine='<div class="filament"><i></i><i></i></div><div class="sparks97">'+flecks+'</div>'
  const tip=!p?'Çantandan sürükle veya tıkla.':!ready?(count(p.scroll)?'Dokuz kareden istediğine bırak. Çantanda '+count(p.scroll)+' adet var.':'Çantanda yok. Parşömenci’den alabilirsin.'):
    p.boost&&p.chance===100?'Talih Mührü bu kademeyi korur.':p.to>=4?(p.boost?'Talih Mührü yerinde. Yine de yanarsa eşya kaybolur.':'Yanarsa eşya kaybolur. Talih Mührü ekleyebilirsin.'):'+3’e kadar yükseltme garantilidir.'
  const summary=trial||panData.trial?'Bu yalnız bir önizleme. Eşyan ve malzemelerin çantanda duruyor.':forging?'':result?(panData.win?'Yeni deneme için eşyayı ve parşömeni yeniden koy.':items[show.id].name+' kayboldu.'):tip
  root.innerHTML=(forging?'':closeX)+topRibbon('Büyülü Örs')+
    '<div class="crucible">'+side(box(p?.id,'piece',p&&!busy?'forgeOut:piece':''),p?.id,'Eşya')+'<div class="sockets">'+cells+'</div>'+side(box(made,'result'),made,result?'':'Sonuç')+shine+'</div>'+
    '<section class="recipe"><b role="status">'+title+'</b><small>'+summary+'</small></section>'+
    '<div class="smithActions">'+(busy?'<i class="progress97"></i>':
    '<button class="btn kplain" data-act="preview" '+(!p?'disabled':'')+'>Önizle</button><button class="btn" data-act="refine" '+(!ready?'disabled':'')+'>Yükselt'+(p?' · +'+p.to:'')+'</button>')+'</div>'+
    '<div class="row forgeBag"><span>Çanta　'+G.bag.length+' / 28</span><span>'+money(G.gold)+'</span></div>'+
    '<div class="smithGrid" data-list="bag">'+grid+'</div>'
}

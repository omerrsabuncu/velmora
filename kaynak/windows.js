// All item slots and hotkeys share the same art and definitions.
function atlasIcon(n, spell = false, cls = '') {
  const cols = spell ? 7 : 6,
    rows = spell ? 4 : 6
  return `<span class="ico ${spell ? 'sigil' : 'itemart'} ${cls}" style="--u:${(100 * (n % cols)) / (cols - 1)}%;--v:${(floor(n / cols) * 100) / (rows - 1)}%"></span>`
}
function arcana(n){
  return '<span class="ico arcana" style="background-image:var(--arcana);background-size:400% 600%;background-position:'+n%4*100/3+'% '+floor(n/4)*20+'%"></span>'
}
// Tutuşturma ve Alev Sütunu simgeleri (terrain/flameicon.py)
const flameArt=i=>'<span class="ico" style="background-image:var(--alevsimge);background-size:200% 100%;background-position:'+(i===11?100:0)+'% 0"></span>'
const friendArt='<span class="ico"><svg viewBox="0 0 64 64"><defs><radialGradient id="dg" cy=".6"><stop offset="0" stop-color="#bff6ff"/><stop offset=".45" stop-color="#2d9fd0"/><stop offset="1" stop-color="#06131f"/></radialGradient></defs><path fill="#05080d" d="M0 0h64v64H0z"/><ellipse cx="32" cy="34" rx="25" ry="28" fill="url(#dg)"/><ellipse cx="32" cy="34" rx="25" ry="28" fill="none" stroke="#a8efff" stroke-width="2" stroke-dasharray="9 4 3 5"/><path d="M32 13c6 0 9 5 9 11 0 4 6 10 7 28H16c1-18 7-24 7-28 0-6 3-11 9-11z" fill="#0b1c2b"/><path d="M32 18c3 0 5 3 5 7s-2 6-5 6-5-2-5-6 2-7 5-7z" fill="#dffaff" opacity=".85"/><path d="M11 58c8-5 34-5 42 0" stroke="#8fe9ff" stroke-width="2.500" fill="none"/></svg></span>'
const rune=i=>spells[i]?.sprite==='dost'?friendArt:[11,28].includes(i)?flameArt(i):spells[i]?.sprite!=null?arcana(spells[i].sprite):atlasIcon(i,true)
// Anahtarın çizimi: eski demir, başında mavi taş.
const keyArt='<span class="ico"><svg viewBox="0 0 64 64"><defs><linearGradient id="ka" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6efe9"/><stop offset=".45" stop-color="#8aa09c"/><stop offset="1" stop-color="#33464a"/></linearGradient><radialGradient id="kb"><stop offset="0" stop-color="#e4ffff"/><stop offset=".4" stop-color="#3fd0ff"/><stop offset="1" stop-color="#063a58"/></radialGradient><radialGradient id="kc"><stop offset="0" stop-color="#1d5d74"/><stop offset="1" stop-color="#05090d"/></radialGradient></defs><path fill="url(#kc)" d="M0 0h64v64H0z"/><g transform="rotate(45 32 32)" stroke="#0a1214" stroke-width="1.600" stroke-linejoin="round"><path fill="url(#ka)" fill-rule="evenodd" d="M32-3c8 0 13 6 13 13 0 6-4 10-9 12v26h9v5h-4v4h4v6h-13V22c-7-1-13-6-13-12 0-7 5-13 13-13zm0 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/><path fill="url(#ka)" d="M27 22h11v4H27z"/><circle cx="32" cy="10" r="5.500" fill="url(#kb)"/></g></svg></span>'
function relic(id) {
  const v=items[id],k=v.art
  if(v.key)return keyArt
  if(scrolls.includes(id))return '<span class="ico" style="background-image:var(--seals);background-size:400% 100%;background-position:'+scrolls.indexOf(id)*100/3+'% 0"></span>'
  if(v.matter!=null||k===95)return '<span class="ico" style="background-image:var(--matter);background-size:400% 300%;background-position:'+(v.matter??10)%4*100/3+'% '+floor((v.matter??10)/4)*50+'%"></span>'
  if(v.sprite!=null)return arcana(v.sprite)
  if(k==null) return atlasIcon(v.icon)
  if(k>=200)return '<span class="ico" style="background-image:var(--armor);background-size:600% 500%;background-position:'+(k-200)%6*20+'% '+floor((k-200)/6)*25+'%"></span>'
  if(k>=100)return atlasIcon(k-100)
  const [atlas,cols,rows,index]=k<20?['regalia',5,4,k]:k<60?['weave',5,8,k-20]:['jewels',7,5,k-60]
  return '<span class="ico itemart paintedRelic" style="background-image:var(--'+atlas+');background-size:'+cols*100+'% '+rows*100+'%;--u:'+100*(index%cols)/(cols-1)+'%;--v:'+100*floor(index/cols)/(rows-1)+'%"></span>'
}
const topRibbon = (name, extra = '') => `<div class="ribbon"><span>${name}</span>${extra}</div>`
const closeX = '<button class="close" data-act="close" aria-label="Kapat">×</button>'
function paintBar() {
  drawExtras()
  $('action').innerHTML =
    skillTiles() +
    G.quickPot
      .map((id, k) => tile(items[id].kind, 0, k ? 'E' : 'Q', 'item:' + id).replace(ico(0), relic(id)))
      .join('') +
    tile('town', 9, 'T', 'Town · 2,5 sn · En az %50 can. İptal için tekrar T veya Esc.')
  let lock = $('barkilit')
  if (!lock) {
    lock = document.createElement('button')
    lock.id = 'barkilit'
    lock.dataset.act = 'barLock'
    $('bar').append(lock)
  }
  const on = G.opts.barLock !== false
  lock.className = on ? 'kapali' : ''
  lock.dataset.hint = on ? 'Bar kilitli. Büyüler sürüklenmez.|Açmak için tıkla.' : 'Bar açık. Büyüleri sürükleyebilirsin.|Kilitlemek için tıkla.'
  setHTML(lock, '<svg viewBox="0 0 16 16"><path d="' + (on ? 'M4.500 7V5a3.500 3.500 0 0 1 7 0v2' : 'M4.500 7V4a3.500 3.500 0 0 1 6.800-1.100') + '" fill="none" stroke="currentColor" stroke-width="1.900"/><rect x="2.800" y="7" width="10.400" height="7.300" fill="currentColor"/></svg>')
}
function barStatus() {
  let index = 0
  for (const node of $('bar').querySelectorAll('.tile')) {
    // Beceri yuvaları kendi sırasını taşır. İksir ve şehir düğmeleri 8, 9, 10 sayılır.
    const own = node.dataset.slot != null,
      k = own ? -1 : 8 + index++,
      i = own ? G.bar[+node.dataset.slot] : null,
      active = i != null && learnable(i)
    let wait = own ? (active ? cd[i] - now : 0) : k < 10 ? cd[6] - now : townTime - now
    let dur = active ? cooldown(i) : k < 10 ? 3 : 2.5
    let mark = node.querySelector('mark')
    showText(mark, wait > 0 ? (wait < 1 ? wait.toFixed(1) : ceil(wait)) : '')
    mark.style.background =
      wait > 0 ? 'conic-gradient(#050609dd ' + min(360, (360 * wait) / dur) + 'deg,#06050950 0deg)' : ''
    if (active) {
      node.firstChild.classList.toggle('bad', G.mp < (i===36?9:spells[i].mp))
      // Beklemesi biten büyü bir an parlar. Çok kısa beklemeli büyüler sürekli yanıp sönmesin.
      if (wait > 0) node.bekle = dur >= 2 ? i : null
      else if (node.bekle === i) {
        node.bekle = null
        node.classList.remove('hazir')
        void node.offsetWidth
        node.classList.add('hazir')
      }
    }
    if (k === 8 || k === 9) {
      let stack = node.querySelector('i')
      stack.hidden = false
      showText(stack, count(G.quickPot[k-8]))
    }
  }
  const buffs = []
  if (shield > 0 && guardEnd > now)
    buffs.push(rune(3) + ' ' + shield + ' · ' + ceil(guardEnd - now) + ' sn')
  if (webUntil > now) buffs.push('Yavaşlama · ' + ceil(webUntil - now) + ' sn')
  if (stunned > now) buffs.push('Sersemledin')
  if (venom) buffs.push((venom.kan ? 'Kanama · ' : 'Zehir · ') + venom.ticks + ' sn')
  if (learnable(21) && charge) buffs.push('Yük  ' + charge + ' / 3')
  for(const [key,id] of Object.entries({ice:34,crown:19,eye:26,ash:31}))
    if(buffs96[key]>now)buffs.push(rune(id)+' '+ceil(buffs96[key]-now)+' sn')
  if(G.main)buffs.unshift(rune(chapters[G.main][0])+' '+schools[G.main])
  let h = buffs.map((b) => '<span>' + b + '</span>').join('')
  setHTML($('buffs'), h)
}
// Boş yuvada o türden ilk eşyanın soluk silueti durur.
const ghosts = {}
const ghostOf = (i) => (ghosts[i] ??= catalog.find((v) => v[2] === (i === 8 ? 7 : i === 10 ? 9 : i))[0])
const bonusLabels = { hp: 'Can', mp: 'Mana', atk: 'Silah gücü', int:'INT',power:'MP',flame:'Flame',ice:'Glacier',electric:'Lightning', crit: 'Kritik', def: 'Savunma', speed: 'Hız' }
function outfit(i) {
  let id = G.worn[i]
  return !id
    ? `<span class="slot shadeSlot" data-hint="${gearSlots[i]}">${relic(ghostOf(i))}</span>`
    : slot(id, i, true)
}
// Kart alt başlığı: yuva, kademe ve eşyanın hangi büyücüye göre yapıldığı.
function kindLine(id) {
  const v = items[id]
  if (v.key) return 'Zindan anahtarı'
  if (isMatter(id)) return 'Av malzemesi · ' + areas[v.matter + 1].name
  if (v.slot < 0) return scrolls.includes(id) ? 'Örs malzemesi' : isPot(id) ? 'İksir' : ''
  const name = v.slot ? gearSlots[v.slot].replace(/ I+$/, '') : isPaper(v.baseId) || v.grade > 2 ? 'Asa' : 'Scepter'
  const mage = v.grade > 2 ? 'Eski eşya' : v.req.length ? (isPaper(v.baseId) ? 'Paper Mage' : 'Normal Mage') : ''
  return [name, ranks[v.grade], mage].filter(Boolean).join(' · ')
}
function detailPane() {
  const id = selected(),
    v = items[id]
  if (!v)
    return ''
  const k = focusSlot.i,
    w = focusSlot.w,
    s = v.slot,
    pair = s === 7 || s === 9
  let controls = w
    ? action('unequip:' + k, 'Çıkar · F')
    : s >= 0
      ? action('wear:' + k, 'Kuşan · F')
      : isPot(id)
        ? action('drink:' + id, 'İç · F')+action('quickPot:'+id,(v.kind==='hp'?'Q':'E')+' tuşuna ata')
        : ''
  const full = pair && G.worn[s] && G.worn[s + 1]
  if (!w && full) controls = action('left:' + k, 'Sol') + action('right:' + k, 'Sağ')
  if(!w && s>=0 && !meets(v)) controls=''
  return `<section class="kwin kcard ${w ? 'left' : ''}"><button class="close" data-act="unfocus" aria-label="Kapat">×</button><div class="inspect"><div class="slot${tint(id)}" style="--grade:${qualities[v.grade]}">${relic(id)}</div><section>
 <small>${kindLine(id)}</small>
 <h3 style="color:${qualities[v.grade]}">${v.name}</h3><div class="diff">${bonusRows(id)}</div>${reqLine(v)}<footer>${controls}</footer></section></div></section>`
}

const statDraft = [0, 0, 0, 0, 0]
const draftLeft = () => G.points - statDraft.reduce((a, b) => a + b, 0)
const statNames = ['Güç', 'Can', 'Çeviklik', 'Zekâ', 'Büyü gücü']
const statGains = ['+1 savunma', '+12 can', '5 puanda +%1 kritik', '+6 mana', 'büyü hasarı']
// Taslaktaki puanlarla değerlerin ne olacağını hesaplar. Karaktere dokunmaz.
function previewStats() {
  const base = G.base
  G.base = base.map((v, i) => v + statDraft[i])
  const next = totals()
  G.base = base
  return next
}
function statsPane() {
  const left = draftLeft(), idle = left === G.points, next = previewStats()
  const rows = stats.map((n, i) => {
    // Küsuratlar toplanınca 4.390000000000001 gibi sayılar çıkar. Bir haneye yuvarla.
    const extra = round((i === 3 ? st.int : i === 4 ? st.power : 0) * 10) / 10
    // 50 (+32) 82: başlangıç, verilen puan (onay bekleyenler dahil), toplam. Mavi sayı ekipmandan gelir.
    const given = G.base[i] + statDraft[i] - initialBase[i]
    return `<div class="kstat ${statPick === i ? 'lit' : ''}" data-act="pickStat:${i}" data-hint="${statHelp[i]}"><span><b>${statNames[i]} <small>${n}</small></b><small>${statGains[i]}</small></span>${given ? `<span class="kgiven">${initialBase[i]} <i class="${statDraft[i] ? 'better' : ''}">(+${given})</i></span>` : ''}<strong class="${statDraft[i] ? 'better' : ''}">${G.base[i] + statDraft[i]}${extra ? `<em>+${extra}</em>` : ''}</strong><button class="kplus" data-act="stat:${i}" aria-label="${statNames[i]} artır" ${left < 1 ? 'disabled' : ''}>+</button></div>`
  }).join('')
  const values = ['atk', 'def', 'hp', 'mp', 'crit', 'speed'].map((k) => {
    const unit = k === 'speed' || k === 'crit' ? '%' : ''
    return `<div class="kval"><span>${bonusLabels[k]}</span><b class="${next[k] !== st[k] ? 'better' : k}">${unit}${+next[k].toFixed(2)}</b></div>`
  }).join('')
  return `<section class="kstats"><header><h3>Nitelikler</h3><span class="${left ? 'money' : ''}">${left} puan</span></header>${rows}
 <div class="kapply">${idle ? `<small>${G.points ? 'Ctrl ile +10' : 'Puanın kalmadı'}</small>` : `<button class="btn kplain" data-act="statUndo">Geri al</button>`}<button class="btn kgo" data-act="statApply" ${idle ? 'disabled' : ''}>Onayla</button></div>
 <div class="kcut"></div>${values}</section>`
}
function figure() {
  const rail = (a) => '<div class="rail">' + a.map(outfit).join('') + '</div>'
  return `<div class="mannequin ${G.worn[3]}"><div class="painted"></div>${rail([2,3,4,6,5,0])}${rail([11,7,8,9,10,1])}</div>`
}
function heroFoot() {
  const part = need() ? min(100, (G.xp / need()) * 100) : 100
  return `<div class="kwho"><b>Büyücü</b><div><span>Seviye ${G.level}</span><i><u style="width:${part}%"></u></i><span>${need() ? '%' + floor(part * 10) / 10 : 'Son seviye'}</span></div></div>`
}
function heroSheet() {
  return kwin('Karakter', `<div class="kbody"><div>${figure()}${heroFoot()}</div>${statsPane()}</div>`, 'khero')
}
const binIcon = '<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M9 3.5V2h6v1.5M3 5h18M5.2 5.4l1.2 18.1h11.2l1.2-18.1M9.4 9.5l.5 10M12 9.5v10M14.6 9.5l-.5 10"/></svg>'
const keyLine = () => '<div class="kanahtar" data-hint="item:cryptKey">' + relic('cryptKey') + '<b>Tapınak Anahtarı</b><i>× ' + count('cryptKey') + '</i></div>'
// Zindanın kapısı. İçi hazır olunca düğme girişi açacak.
function gateWindow() {
  const root = $('panels')
  root.className = 'codex kkapi'
  root.innerHTML = kwin('Gömülü Tapınak',
    '<p class="kust">Zindan · 1–4 kişi · Sv. 20</p>' + keyLine() +
      '<p>Kapı mühürlü. Zindanın içi yakında açılacak. High Class ekipman yalnız burada bulunacak; anahtarlarını o güne kadar biriktir.</p>' +
      '<p>Anahtar, çöldeki bekçilerden ve ejderlerden düşer. Şans her birinde %3. Art arda 80 yaratıkta düşmezse sonuncusu kesin verir.</p>' +
      '<div class="kall"><button class="btn" disabled>Yakında açılacak</button></div>')
}
function bagWindow() {
  const root = $('panels')
  root.className = 'codex kinv'
  const grid = seat(G.bag, 28).map((o, k) => inCell(slot(o?.id, G.bag.indexOf(o), false, o?.n), k)).join('')
  root.innerHTML =
    kwin('Ekipman', figure() + heroFoot() + `<div class="kfoot">${action('character', 'Nitelikler · U', 'kplain')}</div>`, 'karm') +
    kwin('Çanta', `<div class="kgrid pockets" data-list="bag">${grid}</div>
 <div class="kfoot">${coins(G.gold)}<span class="bin" data-bin role="img" aria-label="Çöp kutusu" data-hint="Silmek için eşyayı buraya sürükle">${binIcon}</span>${action('sortBag', 'Düzenle', 'kplain')}<small>${G.bag.length} / 28</small></div>`, 'kpack inventory') +
    detailPane()
}
let leaf = 0,
  chosen = 0,
  confirmPage = null
// Browsing is independent from the unlock level and school selection.
function chapterSpells(pg) {
  return chapters[pg]
}
function groupSkills(pg) {return chapterSpells(pg).filter(i=>eligible(i))}
function firstInChapter(pg) {return groupSkills(pg).at(-1)??null}
function rankText(id) {
  const s=spells[id]
  if(id===3)return shieldSize()+' kalkan'
  if(id===4)return spellRange(id)+' menzil'
  if(id===40)return 'Parti arkadaşına'
  return s.f?damageBase(id)+' toplam hasar':aimTitle(id)
}
const comboLine=i=>combos[i]?'<p class="kkombo"><b>Kombo</b> '+combos[i]+'</p>':''
function runeTip(i){
  const s=spells[i]
  if(!eligible(i))return '<div class="runeHint">'+rune(i)+'<strong>'+s.n+'</strong><p>'+s.info+'</p>'+comboLine(i)+'<small class="'+(passiveLock(i)?'worse':'')+'">'+(passiveLock(i)?passiveLock(i):(s.page?schools[s.page]+' · ':'')+'Seviye '+s.lvl)+'</small></div>'
  return '<div class="runeHint">'+rune(i)+'<strong>'+s.n+'</strong><br><small>'+(s.passive?'Pasif':aimTitle(i))+'</small><p>'+s.info+'</p>'+comboLine(i)+(fading(i)?'<small class="worse">Temel büyü: 10. seviyeden sonra güçlenmez.</small>':'')+(s.passive?'':'<div>'+rankText(i)+'</div><small>'+s.mp+' mana　·　'+(+castTime(i).toFixed(2))+' sn hazırlık<br>'+cooldown(i)+' sn bekleme　·　'+(spellRange(i)?spellRange(i)+' menzil':'Kendi çevrende')+'</small>')+'</div>'
}
function lookButtons() {
  const group = ['Bordo', 'Bakır', 'Gece', 'Kül']
  return (
    '<div class="looks">' +
    group.map((s, k) => action('look:' + k, s, (G.opts.look || 0) === k ? 'activeLook' : '')).join('') +
    '</div>'
  )
}
const schoolNotes = [
  'İlk büyüler ve savunma',
  'Yanma ve alan hasarı',
  'Yavaşlatma ve dondurma',
  'Hızlı büyüler ve sersemletme',
]
const lockMark = `<svg class="lockMark" viewBox="0 0 20 24" aria-hidden="true"><path d="M5 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2.3"/><path fill-rule="evenodd" fill="currentColor" d="M2 10h16v12H2zM9 16v3h2v-3a2 2 0 1 0-2 0"/></svg>`
function spellLine(i) {
  const s=spells[i]
  if(!eligible(i))return '<div class="lineSpell locked97"><button class="spellCard" data-hint="rune:'+i+'">'+rune(i)+'<span class="inscription">'+s.n+(passiveLock(i)?'<small>'+(G.main?'Dalın '+schools[G.main]:'Önce dalını seç')+'</small>':'')+'</span><span class="studyState">'+'Sv. '+s.lvl+'</span>'+lockMark+'</button></div>'
  const attr=s.passive?'':'draggable="false" data-rune="'+i+'"'
  return '<div class="lineSpell '+(chosen===i?'current':'')+'"><button class="spellCard known '+(s.passive?'passive':'')+'" data-act="choose:'+i+'" data-hint="rune:'+i+'" '+attr+'>'+rune(i)+'<span class="inscription">'+s.n+'<small class="'+(s.passive?'passiveText':'')+'">'+(s.passive?'PASİF':aimTitle(i)+' · '+s.mp+' mana')+'</small></span><span class="studyState lit">'+'Sv. '+s.lvl+'</span></button></div>'
}
function atMaster(){
 return panel==='master'&&G.zone===0&&dst(G,citizens.find(o=>o.action==='skills'))<230
}
// Kilitli dal büyüsünün nedeni.
function passiveLock(i){
  const s=spells[i]
  if(!s.page||G.main===s.page)return ''
  return G.main?'Dalın '+schools[G.main]+'. Bu büyü '+schools[s.page]+' dalına ait.':'Dal 5. seviyede seçilir.'
}
// Büyü Ustası: dal değiştirme (coin) ve stat sıfırlama (ücretsiz).
function masterWindow(){
  const stat=statBudget(G.level)-G.points
  drawPanel('Büyü Ustası','<div class="masterDesk">'+
    '<div><button class="btn" data-act="askPath:1" '+(G.level>=5?'':'disabled')+'>'+(G.main?'Dal Değiştir':'Dal Seç')+'</button><small>'+(G.level<5?'5. seviyede açılır':G.main?'Dalın '+schools[G.main]+' · '+money(fee()):'İlk seçim ücretsiz')+'</small></div>'+
    '<div><button class="btn" data-act="resetStats" '+(stat?'':'disabled')+'>Stat Sıfırla</button><small>'+(stat?stat+' stat puanı geri gelir · Ücretsiz':'Dağıtılmış stat puanın yok')+'</small></div></div>','compact master')
}
function masterAction(key,i){
  if(key==='askPath'&&panel==='master'&&atMaster()&&G.level>=5){openPanel('branch',{usta:1});return true}
  if(panel!=='branch')return false
  if(key==='branchPick'){confirmPage=[1,2,3].includes(i)&&i!==G.main?i:null;branchWindow();return true}
  if(key==='branchNo'){confirmPage=null;branchWindow();return true}
  if(key!=='branchYes')return false
  const pg=confirmPage
  if(!pg||(G.main&&!nearMaster()))return true
  if(G.main&&G.gold<fee()){confirmPage=null;branchWindow();panelNote('Yeterli coinin yok.');return true}
  if(now<combatUntil||cast||voltage||breath){panelNote('Çatışma bitince değiştirebilirsin.');return true}
  chooseBranch(pg)
  levelSound()
  confirmPage=null
  openPanel('skills')
  panelNote('Dalın '+schools[pg]+'. Büyüyü basılı tut, koymak istediğin tuşa bas.')
  return true
}
const nearMaster=()=>G.zone===0&&dst(G,citizens.find(o=>o.action==='skills'))<230
const branchPitch=[,['Yakar ve patlatır.','Düşmanı yakıp zamanla eritir. Kalabalığı alan büyüleriyle temizler, en güçlü patlamalar buradadır.'],['Yavaşlatır ve dondurur.','Düşmanı yanına yaklaştırmaz. Hareket hızın ve savunman artar, hayatta kalması en kolay dal.'],['Hızlı vurur, zıplar.','Büyüleri çabuk hazırlanır, düşmandan düşmana sıçrar ve sersemletir. En hareketli dal.']]
function branchWindow(){
  const root=$('panels'),paid=!!G.main
  root.className='codex dalsec'
  const card=pg=>`<div class="dal ${G.main===pg?'secili':''}" style="--element:${colors[pg]}"><div class="dalrune">${rune([,13,20,27][pg])}</div><h3 lang="en">${schools[pg]}</h3><b>${branchPitch[pg][0]}</b><p>${branchPitch[pg][1]}</p><div class="dalbuyu">${chapters[pg].map(i=>'<span data-hint="rune:'+i+'" class="'+(spells[i].lvl>G.level?'uzak':'')+'">'+rune(i)+'<small>'+spells[i].lvl+'</small></span>').join('')}</div>${G.main===pg?'<button class="btn" disabled>Şu anki dalın</button>':action('branchPick:'+pg,'Bu dalı seç')}</div>`
  root.innerHTML=`<section class="kwin kdal">${topRibbon('Dalını Seç')}${closeX}<p class="dalnot">${paid?'Dal değiştirmek '+money(fee())+' tutar. Yeni dalın seviyene kadar olan bütün büyüleri hemen açılır.':'Yalnız bir dalda ilerlersin, büyüleri seviyenle açılır. Sonradan Büyü Ustası’nda coin karşılığı değiştirebilirsin.'}</p><div class="dallar">${[1,2,3].map(card).join('')}</div></section>`
  if(confirmPage)root.insertAdjacentHTML('beforeend','<div class="veil"><section><h3 lang="en">'+schools[confirmPage]+'</h3><p>'+(paid?schools[G.main]+' büyülerin kapanacak, '+schools[confirmPage]+' büyülerin açılacak. Büyü barın boşalır, yeniden dizersin.':'Dalın '+schools[confirmPage]+' olsun mu?')+'</p>'+(paid?'<p class="money">'+money(fee())+'</p>':'')+'<div class="row">'+action('branchNo','Vazgeç')+action('branchYes','Onayla')+'</div></section></div>')
}
function bookControls(){
  const mine=!leaf||G.main===leaf
  const next=chapterSpells(leaf).filter(i=>spells[i].lvl>G.level).sort((a,b)=>spells[a].lvl-spells[b].lvl)[0]
  const help=!mine?(G.main?'Bu dal kapalı':'Önce dalını seç'):next!=null?'Sıradaki: '+spells[next].n+' · Sv. '+spells[next].lvl:'Bütün büyüler açık'
  return '<div class="bookFoot"><div class="treeTitle">'+(mine?'Büyüler seviyeyle açılır':schools[leaf])+'</div><footer><span>'+help+(mine?'<br>Basılı tut + tuşa bas: bara koyar':'')+'</span></footer></div>'
}
function skillWindow() {
  const root = $('panels'),
    pg = leaf
  if (!groupSkills(pg).includes(chosen)) chosen = firstInChapter(pg)
  root.className = 'codex library'
  syncScale()
  paintBar()
  const books = schools
    .map(
      (name, j) =>
        `<button class="bookTab ${pg === j ? 'active' : ''} ${j && G.main && j !== G.main ? 'kapali' : ''}" style="--tint:${colors[j]}" aria-pressed="${pg === j}" data-act="leaf:${j}" ${j?'lang="en"':''}>${name}</button>`,
    )
    .join('')
  const role=pg&&G.main===pg ? 'Seviye '+G.level : ''
  root.innerHTML =
    `<section class="tome kwin" data-school="${pg}" style="--element:${colors[pg]};--chapter:${pg}">
 ${topRibbon('Büyü Kitabı')}${closeX}
 <nav aria-label="Büyü dalları">${books}</nav>
 <div class="talents">${G.main?'Dalın&nbsp;<b lang="en" style="color:'+colors[G.main]+'">'+schools[G.main]+'</b>':G.level<5?'Dal 5. seviyede seçilir':action('openBranch','Dalını seç','kplain')}</div>
 <div class="vista"><div><strong ${pg?'lang="en"':''}>${schools[pg]}</strong>${role ? `<small>${role}</small>` : ''}${pg&&G.main===pg?'<em class="mainMark">Dalın</em>':''}</div><span>${schoolNotes[pg]}</span></div>
 <div class="spellList">${chapterSpells(pg).map(spellLine).join('')}</div>
 ${bookControls()}</section>`
  const list96=root.querySelector('.spellList')
  const chosenIndex=chapterSpells(pg).indexOf(chosen)
  if(pg&&chosenIndex>=6)list96.scrollTop=(chosenIndex-5)*49
}
function bindKey(k, id = chosen) {
  if (
    panel !== 'skills' ||
    confirmPage ||
    !learnable(id) ||
    spells[id].passive ||
    id === 5 ||
    k < 0 ||
    k >= 23
  )
    return
  if (!fitsSlot(id, k)) return panelNote('Space yuvasına yalnız hareket büyüsü konur: Sıçrama, Şimşek Adımı, Buz Yürüyüşü.')
  if (!fitsSlot(G.bar[k], G.bar.indexOf(id))) G.bar[k] = null
  const row = G.bar,
    from = row.indexOf(id)
  G.dismissed = G.dismissed.filter((v) => v !== id)
  if (from !== -1) row[from] = row[k]
  row[k] = id
  paintBar()
  tone('equip')
  save()
  skillWindow()
}
function windowAction(key, n, i) {
  if (key === 'look' && [0, 1, 2, 3].includes(i) && ['options', 'skills'].includes(panel)) {
    G.opts.look = i
    refreshLook()
    save()
    refreshPanel()
    return true
  }
  if (key === 'scaleReset') {
    Object.assign(G.opts, { hud: 100, panes: 100, text: 100 })
    syncScale()
    save()
    settingsWindow()
    return true
  }
  if (key === 'layoutReset' && panel === 'options') {
    resetLayout()
    panelNote('Bütün pencereler ilk yerine ve boyutuna döndü.')
    return true
  }
  if (key === 'unfocus' && panel === 'bag') {
    focusSlot = null
    refreshPanel()
    return true
  }
  if (key === 'left' && panel === 'bag') {
    equip(i, items[G.bag[i].id].slot)
    return true
  }
  if (key === 'options') {
    openPanel('options')
    return true
  }
  if (masterAction(key, i)) return true
  if (key === 'openBranch' && panel === 'skills' && G.level >= 5 && !G.main) {
    openPanel('branch')
    return true
  }
  if (key === 'sortBag' && panel === 'bag') {
    sortBag()
    focusSlot = null
    tone('equip')
    save()
    refreshPanel()
    return true
  }
  if (key === 'storeAll' && panel === 'bank') {
    storeAll(n)
    return true
  }
  if (key === 'barLock') {
    G.opts.barLock = G.opts.barLock === false
    paintBar()
    barStatus()
    tone('equip')
    save()
    toast(G.opts.barLock ? 'Büyü barı kilitli.' : 'Büyü barının kilidi açık.')
    return true
  }
  if (panel !== 'skills') return false
  if (key === 'quick') {
    quickAction()
    return true
  }
  if (key === 'leaf') {
    if (!Number.isInteger(i) || i < 0 || i >= schools.length) return true
    leaf = i
    chosen = firstInChapter(i)
    confirmPage = null
  } else if (key === 'choose') {
    if (groupSkills(leaf).includes(i)) chosen = i
  } else if (key === 'assign') {
    bindKey(i)
    return true
  } else return false
  skillWindow()
  return true
}
// Depocu: tür tür hepsini koy. Kilitli eşyalar çantada kalır.
function storeAll(kind) {
  const pick = G.bag.filter((o) => !o.kilit && (kind === 'mat' ? isMatter(o.id) : scrolls.includes(o.id)))
  let moved = 0
  for (const o of pick) if (addStacks(G.bank, 48, o.id, o.n)) { G.bag.splice(G.bag.indexOf(o), 1); moved++ }
  vaultPick = null
  if (moved) tone('equip')
  save()
  merchant()
  panelNote(!pick.length ? 'Çantada depolanacak ' + (kind === 'mat' ? 'malzeme' : 'parşömen') + ' yok.' : moved < pick.length ? 'Depoda yer kalmadı. ' + (pick.length - moved) + ' yuva çantada kaldı.' : moved + ' yuva depoya kondu.')
}
function station(i) {
  return (
    '<div class="counter" style="background-position:' +
    (i % 2) * 100 +
    '% ' +
    floor(i / 2) * 100 +
    '%"></div>'
  )
}

function settingsWindow() {
  const opt = G.opts
  const slider = (k, label, val, lo = 0, hi = 100) =>
    `<div class="controlRow"><label for="opt-${k}">${label}</label><input id="opt-${k}" data-pref="${k}" type="range" min="${lo}" max="${hi}" value="${val}"><output>${val}%</output></div>`
  let b = `<div class="preferences"><div class="row">Görünüm ${lookButtons()}</div>
 ${slider('hud', 'Oyun arayüzü', opt.hud, 60, 160)}
 ${slider('panes', 'Pencereler', opt.panes, 60, 130)}
 ${slider('text', 'Yazı boyutu', opt.text, 60, 130)}
 ${slider('opacity', 'Günlük opaklığı', opt.opacity)}
 <div class="row">${action('scaleReset', 'Boyutları sıfırla')}${action('layoutReset', 'Arayüzü Sıfırla')}</div>
 ${slider('view', 'Görüş genişliği', round(G.view * 100), cameraPreset.near*100, cameraPreset.far*100)}
 ${slider('elevation','Kamera yüksekliği',G.elevation)}
 <div class="row"><span>Çizim kalitesi</span><select data-pref="quality">${['Performans', 'Dengeli', 'Yüksek'].map((n, i) => '<option value="' + i + '" ' + (i === opt.quality ? 'selected' : '') + '>' + n + '</option>').join('')}</select></div>
 ${[
   ['numbers', 'Hasar ve iyileşme sayıları'],
   ['names', 'Tüm yaratık adları'],
 ]
   .map(
     ([k, n]) =>
       `<label class="row">${n}<input type="checkbox" data-pref="${k}" ${opt[k] ? 'checked' : ''}></label>`,
   )
   .join('')}
 <div class="row"><span>Karakter üstü can ve mana</span><select data-pref="vitals">${['Her zaman', 'Savaşta', 'Gizle'].map((name, i) => `<option value="${i}" ${opt.vitals === i ? 'selected' : ''}>${name}</option>`).join('')}</select></div>
 ${diagonal}
 ${slider('sound', 'Efekt sesi', opt.sound)}
 ${slider('steps', 'Adım sesi', opt.steps)}
 ${slider('wind', 'Ortam sesi', opt.wind)}
 <label class="row">Tüm sesleri kapat<input type="checkbox" data-pref="silent" ${G.silent ? 'checked' : ''}></label>
 ${diagonal}<div class="row">${action('menu', 'Menü')}${action('close', 'Oyuna dön')}</div></div>`
  drawPanel('Görüntü ve ses', b)
}
$('panels').addEventListener('input', (e) => {
  let t = e.target,
    k = t.dataset.pref
  if (panel !== 'options' || !k) return
  let v = t.type === 'checkbox' ? t.checked : Number(t.value)
  if (k === 'cevre') return void setScenery(v)
  if (t.type === 'range') t.nextElementSibling.textContent = v + '%'
  if (k === 'view') {
    G.view = zoom = v / 100
    aimCamera(true)
  } else if (k === 'elevation') {
    G.elevation = v
    aimCamera(true)
  } else if (k === 'silent') G.silent = v
  else G.opts[k] = v
  if (k === 'opacity') renderFeed()
  if (k === 'silent' || k === 'sound') soundMix()
  if (['hud', 'text', 'panes'].includes(k)) syncScale()
  if (k === 'quality') resize()
  needsFrame = true
  save()
  updateHud(true)
})


const ico = (n) =>
  '<span class="ico" style="--u:' + (n % 6) * 20 + '%;--v:' + (floor(n / 6) * 100) / 3 + '%"></span>'
const action = (act, text, css = '', hint = '') =>
  '<button class="btn ' +
  css +
  '" data-act="' +
  act +
  '" ' +
  (hint ? 'data-hint="' + hint + '"' : '') +
  '>' +
  text +
  '</button>'
const tile = (act, i, k, hint) =>
  '<button class="tile" data-act="' +
  act +
  '" data-hint="' +
  hint +
  '">' +
  ico(i) +
  '<mark></mark><kbd>' +
  k +
  '</kbd><i hidden></i><b hidden></b></button>'
// Çanta gözünün rengi iksir türünü gösterir.
const tint=id=>items[id]?.kind==='hp'?' khp':items[id]?.kind==='mp'?' kmp':''
const coins=(n,css='')=>'<span class="kgold '+css+'">'+money(n).replace(' coin','')+'</span>'
const kwin=(title,body,css='')=>'<section class="kwin '+css+'">'+topRibbon(title)+closeX+body+'</section>'
const diagonal = '<div class="barline"></div>',
  money=n=>{
    const [value,suffix]=n>=1e8?[1e8,' GB']:n>=1e7?[1e6,'M']:[1,'']
    return (n/value).toLocaleString('tr-TR',{maximumFractionDigits:3})+suffix+(value===1e8?'':' coin')
  }
function log(s) {
  toast(s)
}
function toast(s, life = 1.84) {
  noticeTime = now + life
  $('message').textContent = s
  $('message').style.opacity = 1
}
const icons = {
  sound: 'M2 9H7L13 4V20L7 15H2Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  silent: 'M2 9H7L13 4V20L7 15H2Z M17 9L23 15 M23 9L17 15',
  menu: 'M3 6H21 M3 12H21 M3 18H21',
  rest: 'M5 21V4 M5 14H18V21 M5 17H18',
  combat:
    'M3 3L7 4L19 16L16 19L4 7Z M13 21L21 13 M17 17L22 22 M14 8L18 4L21 3L20 7L17 10 M4 14L10 20 M8 16L2 22',
}
function symbol(n) {
  return (
    '<svg width="100%" height="100%" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    icons[n] +
    '"/></svg>'
  )
}
function refreshLook() {
  const style = G.opts.look || 0
  $('hud').dataset.look = ['classic', 'raven', 'slate', 'blend'][style] || 'classic'
}
function timeLabel() {
  const t = floor((((G.clock + 900) % 5400) * 1440) / 5400),
    h = floor(t / 60)
  return (
    (h >= 6 && h < 18 ? '☀  Gündüz' : '☾  Gece') +
    '  ·  ' +
    String(h).padStart(2, '0') +
    ':' +
    String(t % 60).padStart(2, '0')
  )
}
function createUI() {
  refreshLook()
  paintBar()
  $('tools').innerHTML =
    tile('character', 0, 'U', 'Karakter · U') +
    tile('skills', 11, 'K', 'Büyü kitabı · K') +
    tile('bag', 8, 'I', 'Çanta · I') +
    tile('map', 10, 'M', 'Bölge haritası · M')
  $('controls').innerHTML =
    '<button class="circle" data-act="menu" data-hint="Oyun menüsü · Esc">' +
    symbol('menu') +
    '</button><button class="circle" data-act="help" data-hint="Kontroller · H">?</button><button class="circle" id="soundB" data-act="sound"></button>'
  $('misc').innerHTML =
    '<button class="btn" data-act="rest" data-hint="Dinlen veya ayağa kalk · C">Dinlen <kbd>C</kbd></button>'
}
function showText(node, value) {
  const s = String(value)
  if (node.textContent !== s) node.textContent = s
}
// Aynı içerik yeniden yazılmaz. Tarayıcı arayüzü boşuna çizmez.
const lastHTML = new WeakMap()
function setHTML(node, html) {
  if (lastHTML.get(node) === html) return
  lastHTML.set(node, html)
  node.innerHTML = html
}
function meter(id, v, limit, txt) {
  $(id).style.width = (100 * v) / limit + '%'
  showText($(txt), ceil(v) + ' / ' + limit)
}
function updateHud(force = false) {
  if (!force && hudTime > now && !paused) return
  if (paused && !force) return
  hudTime = now + 0.06
  if (panel === 'loot' && $('lootLeft'))
    $('lootLeft').textContent = max(0, ceil((panData.until - Date.now()) / 1000)) + ' sn'
  meter('hp', G.hp, st.hp, 'hv')
  meter('mp', G.mp, st.mp, 'mv')
  showText($('lvl'), G.level)
  $('progress').firstElementChild.style.width = (need() ? (G.xp / need()) * 100 : 100) + '%'
  const clock = timeLabel()
  if ($('skyTime').textContent !== clock) $('skyTime').textContent = clock
  showText($('xpLabel'), need() ? 'EXP   %' + floor((G.xp * 1000) / need()) / 10 : 'EXP   •   MAKS.')
  $('progress').dataset.hint = need()
    ? 'Seviye ' + G.level + ' · ' + G.xp + ' / ' + need() + ' EXP'
    : 'Seviye ' + TOPLEVEL + ' · Seviye sınırı'
  if (force) $('location').innerHTML = '<strong>' + area().name + '</strong><div>' + area().sub + '</div>'
  $('enemy').hidden = !target
  $('location').hidden = false
  if (target)
    setHTML($('enemy'),
      target.name + (target.load&&connected(target).length?'  ⚡ '+target.load+'/3':'') +
      ' <small> · Sv. ' +
      target.level +
      (target.active ? '' : ' · Pasif') +
      '</small><div class="meter"><span style="width:' +
      (100 * target.hp) / target.maxhp +
      '%"></span><b>' +
      target.hp +
      ' / ' +
      target.maxhp +
      '</b></div>' + afflictionIcons(target))
  let t = townTime
    ? 'Town  ·  T / Esc ile iptal'
    : cast && cast.i !== 5
      ? spells[cast.i].n
      : voltage?'Voltaj':breath?'Ejder Nefesi':rest
        ? 'Dinleniyorsun'
        : ''
  $('power').hidden = !t
  if (t) {
    $('powerText').textContent = t
    $('powerBar').style.background = cast
      ? 'linear-gradient(90deg,#1b202e,' + spells[cast.i].c + ',#fff3cf)'
      : ''
    $('powerBar').style.width =
      100 *
        (townTime
          ? 1 - (townTime - now) / 2.5
          : cast
            ? (now - cast.t) / (cast.end - cast.t)
            : voltage?(now-voltage.start)/1.5:breath?1-(now-breath.start)/FLAME.breath.max:G.hp / st.hp) +
      '%'
  }
  $('message').style.opacity = noticeTime > now ? 1 : 0
  barStatus()
  for (let j = 0; j < 2; j++) {
    let b = $('tools').children[j].querySelector('b'),
      a = j ? (G.level >= 5 && !G.main ? '!' : '') : G.points && '+' + G.points
    b.hidden = !a
    if (a) showText(b, a)
  }

  $('tools').children[2].classList.toggle('nearlyFull',G.bag.length>=24)
  $('misc').children[0].classList.toggle('sel', rest)
  if (force || !$('soundB').children.length) {
    $('soundB').innerHTML = symbol(G.silent ? 'silent' : 'sound')
    $('soundB').dataset.hint = G.silent ? 'Sesi aç' : 'Sesi kapat'
  }
  if (force || now >= (updateHud.radarNext || 0)) {
    mapDraw(radar, 288, 288)
    updateHud.radarNext = now + 0.12
  }
}
// Hedefteki etkiler simge ve kalan süreyle görünür.
const afflictionList = [['fire', 7, 'Yanıyor'], ['freeze', 20, 'Dondu'], ['root', 17, 'Hapis'], ['stun', 24, 'Sersem'], ['slow', 14, 'Yavaş']]
function afflictionIcons(m) {
  const on = afflictionList.filter(([k]) => m[k] > now)
  return on.length ? '<div class="ills">' + on.map(([k, i, n]) => '<span title="' + n + '">' + rune(i) + '<b>' + ceil(m[k] - now) + '</b></span>').join('') + '</div>' : ''
}
function hintHTML(key) {
  let [k, x] = key.split(':')
  if (k === 'rune') return runeTip(+x)
  if (k === 'item') return gearTip(x, tipPos?.worn, tipPos?.lock)
  if(k==='spell')return runeTip(+x)
  return key.replaceAll('|', '<br>')
}
function tipAt(e) {
  let a = e.target.closest('[data-hint]'),
    t = $('tip')
  if (!a?.dataset.hint || dragging?.ghost || tradeChoice) {
    t.hidden = true
    tipPos = null
    return
  }
  tipPos = {
    clientX: e.clientX,
    clientY: e.clientY,
    worn: a.dataset.act?.startsWith('worn:'),
    sell: a.dataset.act?.startsWith('inspect:'),
    lock: !!a.querySelector?.('.kkilit'),
  }
  // Yeni eşya işareti, üzerine gelince söner.
  if (a.classList.contains('kyeni')) { const o = slotStack(a); if (o) delete o.yeni; a.classList.remove('kyeni') }
  t.hidden = false
  t.className = a.dataset.hint.startsWith('item:') ? 'itemHint' : ''
  t.innerHTML = hintHTML(a.dataset.hint)
  const mx = e.clientX / ui,
    my = e.clientY / ui,
    width = innerWidth / ui,
    height = innerHeight / ui
  t.style.left =
    clamp(
      mx + t.offsetWidth + 28 > width ? mx - t.offsetWidth - 18 : mx + 18,
      7,
      width - t.offsetWidth - 9,
    ) + 'px'
  // Sağdaki çantada kart yuvaların üstüne değil, pencerenin soluna açılır.
  const pack = panel === 'bag' && a.closest('.kpack')
  if (pack) t.style.left = max(7, pack.getBoundingClientRect().left / ui - t.offsetWidth - 6) + 'px'
  t.style.top = clamp(my - 23, 6, height - t.offsetHeight - 8) + 'px'
}
function openPanel(p, data = {}) {
  if(forging)return
  stopRehearsal()
  aiming = null
  if (gameOver && p !== 'death') return
  keys.clear()
  tradeChoice = null
  basket = null
  statPick = -1
  statDraft.fill(0)
  vaultPick = null
  focusSlot = null
  confirmPage = null
  if (p === 'skills' && data.action === 'skills') p = 'master' // Büyü Ustası yalnız sıfırlar
  if (p === 'skills') {
    leaf = G.main
    chosen = firstInChapter(leaf)
  }
  const wasBook = panel === 'skills'
  panel = p
  if (wasBook && p !== 'skills') paintBar()
  paused = !['loot', 'map', 'skills', 'bag', 'character', 'branch', 'sosyal', 'kapi'].includes(panel)
  panData = p === 'forge' ? {} : data // örs her açılışta boştur, meydandaki örse bir şey yazılmaz
  needsFrame = true
  mode = ''
  $('panels').hidden = false
  $('tip').hidden = true


  refreshPanel()
  panelAudio(p)
}
function closePanel() {
  if(forging)return
  stopRehearsal()
  confirmPage = null
  tradeChoice = null
  basket = null
  panel = ''
  paintBar()
  paused = false
  keys.clear()
  $('panels').hidden = true
  $('panels').replaceChildren()
  $('tip').hidden = true
  panData = {}
  focusSlot = null
}
function togglePanel(name) {
  panel === name ? closePanel() : openPanel(name)
}
function drawPanel(title, body, cls = '') {
  let root = $('panels')
  root.className = cls
  root.innerHTML =
    (panel === 'death' ? '' : '<button data-act="close" class="close" aria-label="Kapat">×</button>') +
    '<h2>' +
    title +
    '</h2><div class="rule">◆</div>' +
    body
}
// Yuva numarası, sürükleyip bırakmanın hedefidir.
const inCell = (html, k) => html.replace(/^<(button|span)/, '<$1 data-cell="' + k + '"')
// Eşyanın ne işe yaradığını köşede gösteren küçük işaretler.
const marks97 = {
  coin: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.6" fill="#e2a93a" stroke="#4d3008" stroke-width="1.4"/><circle cx="8" cy="8" r="4.3" fill="none" stroke="#8a5b14" stroke-width="1"/><path d="M8 4.9v6.2M6.2 6.6h3.6M6.2 9.4h3.6" stroke="#5d3a0a" stroke-width="1.2"/></svg>',
  anvil: '<svg viewBox="0 0 16 16"><path d="M1 4h14v2.4c-2.6 0-4 1-4.4 2.8l1.6 3.3H3.8l1.6-3.3C4.9 7.6 3.6 6.3 1 6.1z" fill="#c9ced6" stroke="#16181c" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 16 16"><path d="M1 6h14v2.2c-2.6 0-4 1-4.4 2.5l1.6 3H3.8l1.6-3C4.9 9.3 3.6 8.2 1 8z" fill="#c9ced6" stroke="#16181c" stroke-width="1.2" stroke-linejoin="round"/><path d="M8 .4l1.3 2.4 2.7.4-2 1.9.5 2.7L8 6.5 5.500 7.800 6 5.100 4 3.200l2.700-.400z" fill="#ffd45e" stroke="#4d3008" stroke-width=".9"/></svg>',
  better: '<svg viewBox="0 0 16 16"><path d="M8 1.500 14.200 8H10.500v6.300h-5V8H1.800z" fill="#6fdc7a" stroke="#0f2c12" stroke-width="1.400" stroke-linejoin="round"/></svg>',
  barred: '<svg viewBox="0 0 16 16"><path d="M4.500 7V5a3.500 3.500 0 0 1 7 0v2" fill="none" stroke="#ff7566" stroke-width="1.800"/><rect x="2.800" y="7" width="10.400" height="7.300" fill="#c23a2c" stroke="#2c0805" stroke-width="1.200"/></svg>',
}
const lockBadge = '<span class="kkilit"><svg viewBox="0 0 16 16"><path d="M4.500 7V5a3.500 3.500 0 0 1 7 0v2" fill="none" stroke="#f3dca4" stroke-width="1.900"/><rect x="2.800" y="7" width="10.400" height="7.300" fill="#d9aa55" stroke="#2f1d08" stroke-width="1.200"/></svg></span>'
const purpose = (id) => {
  const v = items[id]
  const k = isMatter(id) ? 'coin' : id === 'trina' ? 'star' : scrolls.includes(id) ? 'anvil' : v.slot < 0 ? '' : !meets(v) ? 'barred' : betterThanWorn(id) ? 'better' : ''
  return k ? '<span class="kmark">' + marks97[k] + '</span>' : ''
}
const stackMarks = (o) => (o ? purpose(o.id) + (o.kilit ? lockBadge : '') : '')
// Yuvadaki yığını bulur: çanta, depo, satış ve örs aynı ızgarayı kullanır.
function slotStack(node) {
  const cell = node.closest('[data-list] [data-cell]')
  if (!cell) return null
  const list = cell.closest('[data-list]').dataset.list
  return seat(G[list], list === 'bank' ? 48 : 28)[+cell.dataset.cell] || null
}
// Alt + tık: kilitli eşya satılmaz, atılmaz, örse konmaz.
function toggleLock(node) {
  const worn = /^worn:(\d+)$/.exec(node.dataset.act || '')
  if (worn && G.worn[+worn[1]]) G.wlock[+worn[1]] = G.wlock[+worn[1]] ? 0 : 1
  else {
    const o = slotStack(node)
    if (!o) return false
    if (o.kilit) delete o.kilit
    else {
      o.kilit = 1
      basket?.delete(o)
    }
  }
  focusSlot = vaultPick = null
  tone('equip')
  save()
  refreshPanel()
  return true
}
function slot(id, i, worn = false, n = 1) {
  let focus = focusSlot?.w === worn && focusSlot.i === i,
    def = items[id]
  if (!def) return '<span class="slot">' + (worn ? gearSlots[i] : '') + '</span>'
  return (
    '<button data-act="' +
    (worn ? 'worn:' : 'bagSlot:') +
    i +
    '" data-hint="item:' +
    id +
    '" class="slot ' +
    (focus ? 'on' : '') + tint(id) + (!worn && G.bag[i]?.yeni ? ' kyeni' : '') +
    '" style="' +
    '--grade:' +
    qualities[def.grade] +
    ';' +
    (focus ? '' : 'border-color:' + qualities[def.grade] + '88') +
    '">' +
    relic(id) + plusBadge(id) +
    (worn ? (G.wlock[i] ? lockBadge : '') : stackMarks(G.bag[i])) +
    (n > 1 ? '<i>' + n + '</i>' : '') +
    '</button>'
  )
}
function itemRow(id, n, action, text = '') {
  let v = items[id]
  return (
    '<button class="listing" data-act="' +
    action +
    '" data-hint="item:' +
    id +
    '">' +
    relic(id) +
    '<span style="color:' +
    qualities[v.grade] +
    '">' +
    v.name +
    (n > 1 ? ' × ' + n : '') +
    '</span><small class="money">' +
    text +
    '</small></button>'
  )
}
function selected() {
  return focusSlot ? (focusSlot.w ? G.worn[focusSlot.i] : G.bag[focusSlot.i]?.id) : null
}
function refreshPanel() {
  $('tip').hidden = true

  switch (panel) {
    case 'character':
      characterPanel()
      break
    case 'kapi':
      gateWindow()
      break
    case 'bag':
      bagWindow()
      break
    case 'loot': {
      let b = panData
      if (!b.goods.length) {
        G.boxes = G.boxes.filter((z) => z !== b)
        save()
        closePanel()
        return
      }
      drawPanel(
        'Ganimet · <span id="lootLeft">' + ceil((b.until - Date.now()) / 1000) + ' sn</span>',
        '<div class="stack">' +
          b.goods.map((g, i) => itemRow(g.id, g.n, 'loot:' + i, 'Al')).join('') +
          '</div>' +
          action('lootAll', 'Tümünü al  ·  F'),
        'side compact',
      )
      break
    }
    case 'forge': return forgeWindow()
    case 'master': return masterWindow()
    case 'branch': return branchWindow()
    case 'scrolls':
    case 'shop':
    case 'bank':
      merchant()
      break
    case 'skills':
      skillWindow()
      break
    case 'options':
      settingsWindow()
      break
    case 'map':
      showMap()
      break
    case 'guide':
      drawPanel('Muhafız',station(3)+'<p class="center">Yeni büyücüler batı kapısından çıkar: batı yakası 1–10. seviye içindir. Doğu yakası 11. seviyeden sonra güvenlidir. 20. seviyede Lanetli Çöl’deki tapınak seni bekler. Büyü Ustası’nda stat ve becerilerini sıfırlayabilirsin.</p>'+action('map','Av alanları · M'),'compact')
      break
    case 'menu':
      drawPanel(
        'Velmora',
        '<div class="stack">' +
          action('close', 'Oyuna dön') +
          action('help', 'Kontroller') +
          action('options', 'Görüntü ve ses') +
          action('resetView', 'Yüksek kameraya dön · Home') +
          action('sound', G.silent ? 'Sesi aç' : 'Sesi kapat') +
          action('save', 'Şimdi kaydet') +
          action('export', 'Kaydı indir') +
          action('import', 'Kayıt dosyası aç') +
          action('new', 'Yeni oyun', 'warn') +
          '</div>' +
          diagonal +
          '<div class="center"><small>v0.9.7 · İki Yaka<br>' +
          (saveOk ? 'Bu tarayıcıda otomatik kayıt' : 'Kalıcı kayıt kapalı · Kaydını indir') +
          '</small></div>',
        'compact',
      )
      break
    case 'help':
      drawPanel(
        'Kontroller',
        '<div class="stack keys">' +
          [
            ['Yürü', 'W A S D  /  Sol tık'],
            ['Hedef değiştir', 'Z'],
            ['Düz vuruş', 'R'],
            ['Ana beceriler · Zemin için sol tık', '1 – 8'],
            ['Ek beceriler', 'Alt + 1–5　·　Ctrl + 1–5　·　F1 – F4'],
            ['Nişanı iptal et', 'Sağ tık / Esc'],
            ['Asa atışı, hedef değişmeden', 'Yaratığa sağ tık'],
            ['Stat puanı', '+ ile 1　·　Ctrl + tık ile 10'],
            ['Kuşan veya çıkar','Eşyaya sağ tık'],
            ['Eşyayı kilitle','Alt + tık'],
            ['Eşyanın yerini değiştir','Yuvadan yuvaya sürükle'],
            ['Pencereyi taşı','Başlığından tutup sürükle'],
            ['Hareket büyüsü', 'Space  ·  imlece doğru'],
            ['Büyüyü hızlı diz', 'Kitapta büyüyü basılı tut + tuşa bas'],
            ['Can ve mana iksirleri', 'Q  /  E  ·  Çantadan sürükle'],
            ['Ganimet', 'Kutuya tıkla · F ile tümünü al'],
            ['Çanta  /  Karakter', 'I  /  U'],
            ['Büyü kitabı', 'K'],
            ['Ekipman kıyası', 'Üzerine gel + Ctrl'],
            ['Harita', 'M'],
            ['Şehre dön / İptal', 'T  /  T veya Esc'],
            ['Dinlen', 'C'],
            ['Görüş genişliği', 'Tekerlek'],
            ['Kamera yüksekliği', 'Shift + tekerlek'],
            ['Yüksek / Eski kamera', 'Home / End'],
            ['Klasik / Yeni çevre', 'V'],
            ['Seçimi kaldır / Menü', 'Esc'],
          ]
            .map((r) => '<div class="row">' + r[0] + '<kbd>' + r[1] + '</kbd></div>')
            .join('') +
          '</div>' +
          diagonal +
          '<small>Yön ve zemin büyüsü için simgeye tıkla. Sol tıkla at, sağ tıkla iptal et.<br>Stat için U · Yükseltme için meydandaki yeşil örs · Av malzemeleri çantana girer, Potçu satın alır.</small>',
      )
      break
    case 'new':
      drawPanel(
        'Yeni oyun',
        '<p>Yalnızca bu sürümdeki kayıt sıfırlanacak. Güncellemeden önceki kaydın korunur. İstersen önce kaydını indir.</p><div class="stack">' +
          action('export', 'Kaydı indir') +
          action('restart', 'Kaydı sıfırla ve başla', 'warn') +
          action('menu', 'Vazgeç') +
          '</div>',
        'compact',
      )
      break
    case 'importcheck':
      drawPanel(
        'Kaydı yükle',
        '<p>Mevcut oyunun yerine ' +
          panData.level +
          '. seviyedeki büyücü yüklenecek.</p><div class="stack">' +
          action('accept', 'Yükle') +
          action('menu', 'Vazgeç') +
          '</div>',
        'compact',
      )
      break
    case 'death':
      drawPanel(
        'Yenildin',
        '<p>Velmora meydanında iyileşerek uyanacaksın. ' + (lostXP ? lostXP.toLocaleString('tr-TR') + ' EXP kaybettin.' : 'EXP kaybetmedin.') + '</p>' +
          action('revive', 'Meydana dön'),
        'compact',
      )
      break
    case 'won':
      if (G.finalBoss) {
        drawPanel(
          'Kızıl Hükümdar düştü',
          '<p>Kara Surlar artık sessiz. Hükümdarın sandığını süre dolmadan aç.</p>' +
            action('close', 'Ganimete dön'),
          'compact',
        )
        break
      }
      drawPanel(
        'Kül Yele düştü',
        '<p>Kuzey Ormanı’nın yolları yeniden güvenli. Kül Yele’nin sandığı seni bekliyor.</p>' +
          action('close', 'Ganimete dön'),
        'compact',
      )
      break
  }
}
function actionDo(id) {
  if(forging)return
  let [key, n] = id.split(':'),
    i = +n
  if (gameOver && key !== 'revive') return
  if (key === 'loot' || key === 'lootAll') {
    expireLoot()
    if (panel !== 'loot' || !G.boxes.includes(panData)) return
  }
  if (key === 'town' && townTime) {
    cancelTown()
    return
  }
  if (workshopAction(key,n))return
  if (shortcutAction(key, i)) return
  if (tradeAction(key, i) || feedAction(key, i)) return
  if (windowAction(key, n, i)) return
  if (['help', 'menu', 'map', 'bag', 'character', 'skills', 'new'].includes(key)) {
    togglePanel(key)
    return
  }
  if (
    paused &&
    ![
      'revive',
      'close',

      'save',
      'sound',
      'import',
      'export',
      'restart',
      'accept',
      'march',
      'halt',
      'store',
      'collect',
      'bankGold',
      'pickPotion',
      'qty',
      'resetView',
      'stat',
      'talent',
      'wear',
      'bagSlot',
      'worn',
      'unequip',
      'right',
      'buy',
      'buyCancel',
      'drink',
    ].includes(key)
  )
    return
  switch (key) {
    case 'close':
      closePanel()
      break
    case 'resetView':
      closePanel()
      setCameraPreset()
      break
    case 'town':
      town()
      break
    case 'rest':
      restToggle()
      break
    case 'revive':
      revive()
      break
    case 'dash':
      dash()
      break
    case 'skill':
      arm(i)
      break
    case 'hp':
    case 'mp':
      potion(G.quickPot[key==='hp'?0:1])
      break
    case 'drink':
      closePanel()
      potion(n)
      break
    case 'march': {
      if (panel !== 'map' || !itinerary?.length) return
      let to = landmark
      closePanel()
      target = null

      stopPath()
      if ((to.kind === 'person' && dst(G, to) < 207) || (to.kind === 'gate' && dst(G, to) < 300)) clickObject(to)
      else {
        rest = false
        path = journey96(to)
        go = to.kind === 'person' || to.kind === 'gate' ? to : null
      }
      break
    }
    case 'halt':
      stopPath()

      closePanel()
      break
    case 'stat':
      if (G.points > 0 && panel==='character' && stats[i]) {
        // Puan önce taslağa yazılır. Onayla denene kadar harcanmaz.
        const more = min(draftLeft(), ctrlHeld ? 10 : 1)
        if (more < 1) return
        statDraft[i] += more
        pointSound()
        refreshPanel()
      }
      break
    case 'statUndo':
      statDraft.fill(0)
      refreshPanel()
      break
    case 'statApply': {
      const spent = G.points - draftLeft()
      if (panel !== 'character' || spent < 1 || spent > G.points) return
      statDraft.forEach((n, k) => (G.base[k] += n))
      G.points -= spent
      statDraft.fill(0)
      updateStats()
      tone('equip')
      save()
      updateHud(true)
      refreshPanel()
      break
    }
    case 'worn':
    case 'bagSlot': {
      const w = key === 'worn'
      if (panel === 'bag' && focusSlot && focusSlot.w === w && focusSlot.i === i) {
        if (w) takeOff(i)
        else if (items[selected()].slot !== -1) equip(i)
        else if (isPot(selected())) actionDo('drink:' + selected())
        return
      }
      focusSlot = { w, i }
      refreshPanel()
      break
    }
    case 'unequip':
      takeOff(i)
      break
    case 'wear':
    case 'right':
      equip(i, key === 'right' ? items[G.bag[i].id].slot + 1 : undefined)
      break
    case 'pickPotion':
    case 'qty':
    case 'buy':
    case 'buyCancel':
    case 'store':
    case 'collect':
    case 'bankGold':
      shopAction(key, n, i)
      break
    case 'lootAll': {
      if (panel !== 'loot') return
      const taken = panData.goods.slice()
      panData.goods = panData.goods.filter((v) => !lootStack(v))
      const groups = new Set()
      for (const o of taken) if (!panData.goods.includes(o)) groups.add(pickupKind(o.id))
      let delay = 0
      for (const k of groups) {
        playFX(k, 1, 0.32, delay)
        delay += 0.095
      }
      save()
      refreshPanel()
      if (panel === 'loot') panelNote('Çantaya sığmayanlar kutuda kaldı.')
      break
    }
    case 'loot': {
      let o = panData.goods[i]
      if (!o) return
      if (!lootStack(o)) return panelNote('Çanta dolu.')
      panData.goods.splice(i, 1)
      pickupFX(o.id)

      save()
      refreshPanel()
      break
    }
    case 'sound':
      G.silent = !G.silent
      soundMix()
      updateHud(true)
      tone('ui')
      save()
      if (panel === 'menu') refreshPanel()
      break
    case 'export':
      exportGame()
      break
    case 'import':
      $('loadfile').click()
      break
    case 'accept':
      resetState(panData)
      break
    case 'restart':
      resetState(fresh())
      break
    case 'save':
      save()
      panelNote(saveOk ? 'Kayıt güncellendi.' : 'Kayıt dosyası indir.')
      break
  }
}
function panelNote(msg) {
  let a = $('panels').querySelector('.feedback')
  if (!a) {
    a = document.createElement('div')
    a.className = 'feedback center money'
    a.style.marginTop = '9px'
    $('panels').append(a)
  }
  a.textContent = msg
}
function merchant() {
  const bank = panel === 'bank', shop = panel === 'shop', selling = shop && !!basket
  const cell = (o, i, act) =>
    !o ? '<span class="slot"></span>'
      : '<button class="slot ' + ((act === 'inspect' && basket?.has(o)) || vaultPick?.object === o ? 'picked' : '') + tint(o.id) +
        '" data-act="' + (bank ? 'pick' + act : act) + ':' + i + '" data-hint="item:' + o.id + '" style="--grade:' + qualities[items[o.id].grade] + '">' +
        relic(o.id) + plusBadge(o.id) + stackMarks(o) + (o.n > 1 ? '<i>' + o.n + '</i>' : '') + '</button>'
  const grid = (arr, n, act) => '<div class="kgrid' + (n > 28 ? ' kwide' : '') + '" data-list="' + (arr === G.bank ? 'bank' : 'bag') + '">' + seat(arr, n).map((o, k) => inCell(cell(o, arr.indexOf(o), act), k)).join('') + '</div>'
  const root = $('panels')
  root.className = 'codex ' + (bank ? 'kbank' : 'kshop')
  const pack = kwin('Çanta',
    grid(G.bag, 28, bank ? 'store' : 'inspect') +
      (bank && G.reserve.length ? action('recover', 'Bekleyen eşyaları al · ' + G.reserve.reduce((n, o) => n + o.n, 0)) : '') +
      (bank ? '<div class="kall">' + action('storeAll:mat', 'Malzemeleri depola', 'kplain') + action('storeAll:scroll', 'Parşömenleri depola', 'kplain') + '</div>' : '') +
      '<div class="kfoot">' + coins(G.gold) + '<small>' + G.bag.length + ' / 28</small></div>',
    'kpack')
  if (bank) {
    root.innerHTML = kwin('Depo',
      grid(G.bank, 48, 'collect') +
        '<div class="kfoot">' + coins(G.balance) + '<small>' + G.bank.length + ' / 48</small></div>' +
        '<div class="kvault"><label for="amount">Altın</label><input id="amount" type="number" min="1" value="10" max="9007199254740991">' +
        action('bankGold:in', 'Yatır', 'kplain') + action('bankGold:out', 'Çek', 'kplain') +
        (vaultPick ? action('transfer', vaultPick.key === 'store' ? 'Depoya koy · F' : 'Çantaya al · F', 'kgo')
          : '<small>Sürükle veya seçip F’ye bas</small>') + '</div>',
      'kdepot') + pack
    return
  }
  const scroll = root.querySelector('.klist')?.scrollTop || 0
  const row = (id, n, act, on, sub, price) =>
    '<button class="krow ' + (on ? 'on' : '') + '" data-act="' + act + '" data-hint="item:' + id + '"><span class="slot' + tint(id) + '" style="--grade:' + qualities[items[id].grade] + '">' +
    relic(id) + plusBadge(id) + (n > 1 ? '<i>' + n + '</i>' : '') + '</span><span class="kname"><b style="color:' + (items[id].grade ? qualities[items[id].grade] : '') + '">' + items[id].name.replace(/ \+\d+$/, '') +
    '</b><span><small>' + sub + '</small><em>' + price + '</em></span></span></button>'
  const plain = (n) => money(n).replace(' coin', '')
  let list, foot
  if (selling) {
    const spare = G.bag.some((o) => isMatter(o.id) && !o.kilit && !basket.has(o))
    list = G.bag.map((o, i) => o.id === 'gold' || o.kilit ? '' : row(o.id, o.n, 'inspect:' + i, basket.has(o), isPot(o.id) ? 'İksir' : isMatter(o.id) ? 'Av malzemesi' : items[o.id].slot < 0 ? 'Örs malzemesi' : ranks[items[o.id].grade], plain(o.n * priceFor(o.id)))).join('')
    foot = '<div class="ktotal"><span>' + (basket.size ? basket.size + ' yuva seçildi' : 'Satılacak eşyaları seç') + '</span><span>Toplam ' + coins(basketSum()) + '</span></div>' +
      '<div class="kbuy">' + (spare ? action('pickMatter', 'Av malzemelerini seç', 'kplain') : '<small>Satışı bir sonraki adımda onaylarsın.</small>') + (basket.size ? action('sellMany', 'Sat', 'kgo') : '<button class="btn kgo" disabled>Sat</button>') + '</div>'
  } else {
    const shopList = shop ? potions : scrolls, id = mode, v = items[id], q = panData.qty || 1, sum = v ? v.price * q : 0, poor = sum > G.gold
    list = shopList.map((k) => row(k, count(k), 'pickPotion:' + k, k === id, items[k].value ? '<span class="' + items[k].kind + '">' + items[k].value + ' ' + items[k].kind.toUpperCase() + '</span>' : items[k].desc, plain(items[k].price))).join('')
    foot = '<div class="ktotal"><span class="' + (poor ? 'worse' : '') + '">' + (!v ? 'Almak için bir ürün seç' : poor ? 'Paran yetmiyor' : v.name) + '</span><span>Toplam ' + coins(sum, poor ? 'worse' : '') + '</span></div>' +
      (!v ? '<div class="kbuy"><button class="btn kgo" disabled>Satın al</button></div>' : '<div class="kbuy">' + action('qty:-1', '−', 'kplain') + '<b class="kqty">' + q + '</b>' + action('qty:1', '+', 'kplain') + action('qty:10', '+10', 'kplain') +
      action('buyCancel', 'İptal', 'kplain') +
      '<button class="btn kgo" data-act="buy:' + id + '" ' + (poor ? 'disabled' : '') + '>Satın al</button></div>')
  }
  root.innerHTML = kwin(shop ? 'Potçu' : 'Parşömenci',
    (shop ? '<nav class="ktabs"><button data-act="shopTab:0" class="' + (selling ? '' : 'on') + '">Satın al</button><button data-act="shopTab:1" class="' + (selling ? 'on' : '') + '">Sat</button></nav>' : '') +
      '<div class="klist ' + (shop ? '' : 'kone') + '">' + list + '</div><div class="kcut"></div>' + foot,
    'kstore' + (shop ? '' : ' kscroll')) + pack
  root.querySelector('.klist').scrollTop = scroll
}
function shopAction(key, n, i) {
  if (panel === 'shop'||panel==='scrolls') {
    if (key === 'buyCancel') {
      mode = ''
      panData = { qty: 1 }
      return merchant()
    }
    if (key !== 'qty' && !(panel==='shop'?potions:scrolls).includes(n)) return
    if (key === 'pickPotion') {
      mode = n
      panData = { qty: 1 }
      return merchant()
    }
    if (key === 'qty') {
      panData = { qty: clamp((panData.qty || 1) + i, 1, 999) }
      return merchant()
    }
    if (key === 'buy') {
      if(n!==mode)return
      let q = panData.qty || 1,
        price = q * items[n].price
      if (price > G.gold) return panelNote('Yeterli altının yok.')
      // Önce yer kontrolü. Çanta doluysa para kesilmez, eşya eklenmez.
      if (!put(n, q)) return panelNote('Çantada yeterli yer yok. Para kesilmedi.')
      G.gold -= price

      panData = { qty: 1 }
      tone('coins')
      save()
      merchant()
      panelNote(q + ' × ' + items[n].name + ' alındı.')
      return
    }
  }
  if (panel !== 'bank') return
  if (key === 'bankGold') {
    let q = Number($('amount').value),
      f = n === 'in' ? 'gold' : 'balance',
      t = n === 'out' ? 'gold' : 'balance'
    if (!Number.isSafeInteger(q) || q < 1 || q > G[f]) return panelNote('Geçerli bir altın miktarı gir.')
    G[f] -= q
    G[t] += q
  } else if (key === 'collect' || key === 'store') {
    let src = key === 'store' ? G.bag : G.bank,
      dst = key === 'store' ? G.bank : G.bag,
      o = src[i]
    if (!o) return
    if(!addStacks(dst,dst===G.bank?48:28,o.id,o.n))return panelNote('Aktarmak için boş yuva gerekli.')
    if(o.kilit)(dst.findLast(v=>v.id===o.id)||{}).kilit=1
    src.splice(i, 1)
    vaultPick = null
    pickupFX(o.id)
  }
  if (key !== 'store' && key !== 'collect') tone('coins')
  save()
  merchant()
}

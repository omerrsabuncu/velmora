// Parti, zar, sohbet, arkadaşlar. Kararlar sunucudadır; burası gösterir ve eşyayı çantaya koyar.
let party = null, friendList = [], chatWith = 'genel', whisperTo = ''
const inParty = (id) => !!party?.uyeler.some((v) => v.id === id && id !== NET.id)
const closeTo = (ad) => friendList.some((f) => f.ad === ad) || !!party?.uyeler.some((v) => v.ad === ad)
const node = (cls, text, tag = 'div') => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n }
const press = (text, run, cls = '') => { const b = node('btn ' + cls, text, 'button'); b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); b.blur(); run() }; return b }
const say16 = (s, c) => record(16, s, c)
const tones = { genel: '#eadfc6', parti: '#9fe8a6', fisilti: '#e2a8ff', bilgi: '#d9b66a' }

// ---- Susturma, bu bilgisayarda tutulur
let muted = []
try { muted = JSON.parse(localStorage.getItem('Velmora:sustur:' + NET.ad)) || [] } catch {}
const isMuted = (ad) => muted.includes(ad)
function toggleMute(ad) {
  muted = isMuted(ad) ? muted.filter((v) => v !== ad) : [...muted, ad].slice(-100)
  try { localStorage.setItem('Velmora:sustur:' + NET.ad, JSON.stringify(muted)) } catch {}
  say16(ad + (isMuted(ad) ? ' susturuldu.' : ' artık susturulmuş değil.'), tones.bilgi)
  if (panel === 'sosyal') socialWindow()
}

// ---- Mesajlar
const validStack = (o) => o && typeof o.id === 'string' && Object.hasOwn(items, o.id) && Number.isInteger(o.n) && o.n > 0 && o.n < 1e7
const itemWord = (o) => items[o.id].name + (o.n > 1 ? ' × ' + o.n : '')
const _receive2 = receive
receive = (m) => {
  if (m.t === 'parti') { party = m.p; if (panel === 'sosyal') socialWindow(); partyBox() }
  else if (m.t === 'bilgi') { say16(String(m.s), m.c === 'parti' ? tones.parti : tones.bilgi); toast(String(m.s), 2.4) }
  else if (m.t === 'davet') invited(m)
  else if (m.t === 'cagri') called(m)
  else if (m.t === 'duello' || m.t === 'dvur' || m.t === 'dsay') duelNews(m)
  else if (m.t === 'gel') arrive(m)
  else if (m.t === 'odul') {
    const q = byKey(m.k)
    if (!q || gameOver) return
    rewardKill(q, { goods: Array.isArray(m.l) && m.l.every(validStack) && m.l.length ? m.l.map(({ id, n }) => ({ id, n })) : null, share: clamp(+m.e || 0, 0, 1) })
  } else if (m.t === 'altin') { if (Number.isInteger(m.n) && m.n > 0) { put('gold', m.n); record(8, '+' + money(m.n), '#ffda87'); save(); refreshCarry() } }
  else if (m.t === 'esya') {
    const got = validStack(m) && lootStack({ id: m.id, n: m.n })
    post({ t: 'esya', no: m.no, v: got ? 1 : 0 })
    if (got) { pickupFX(m.id); if (isPrized(m.id) && finite(m.x, m.y)) prizeFX(m, prizeGrade(m.id)); save(); pushSave(true); refreshCarry() }
  } else if (m.t === 'aldi') { if (m.ad !== NET.ad && validStack(m)) record(8, m.ad + ' · ' + itemWord(m) + ' aldı', qualities[items[m.id].grade]) }
  else if (m.t === 'kutu') { if (Array.isArray(m.g) && m.g.every(validStack) && finite(m.x, m.y)) { dropBox(m, m.g); toast('Çantalar dolu. Eşya yere düştü.', 3); save() } }
  else if (m.t === 'zar') diceCard(m)
  else if (m.t === 'zarbitti') document.getElementById('zar' + m.no)?.remove()
  else if (m.t === 'zars') {
    if (!validStack(m) || !Array.isArray(m.r) || !m.r.length) return
    say16('Zar · ' + itemWord(m) + ': ' + m.r.map(([a, n]) => a + ' ' + n).join(', '), tones.bilgi)
    toast(m.r[0][0] + ' kazandı · ' + itemWord(m), 3)
    playFX('rise', 1.1, 0.3)
  } else if (m.t === 'soz') heard(m)
  else if (m.t === 'dost') { friendList = Array.isArray(m.l) ? m.l : []; if (panel === 'sosyal') socialWindow() }
  else _receive2(m)
  if (m.t === 'selam' && linked) fetchFriends()
}
// Çanta açıkken gelen eşya hemen görünsün; sürükleme veya onay sırasında dokunma.
function refreshCarry() { if (panel === 'bag' && !dragging && !tradeChoice) refreshPanel() }

// ---- Yan kartlar: davet ve zar
const stackBox = node('', null)
stackBox.id = 'yan'
const showStack = () => { if (!stackBox.isConnected && session) $('hud').append(stackBox) }
function sideCard(id, seconds, done) {
  showStack()
  const n = node('yankart'), bar = node('yansure'), end = tick() + seconds * 1000
  n.id = id
  bar.append(node('', null, 'i'))
  bar.firstChild.style.animationDuration = seconds + 's'
  const t = setInterval(() => { if (!n.isConnected) return clearInterval(t); if (tick() > end) { clearInterval(t); n.remove(); done?.() } }, 300)
  n.append(bar)
  stackBox.append(n)
  return n
}
function invited(m) {
  const ad = String(m.ad).slice(0, 14), reply = (e, sessiz) => post({ t: 'parti', v: 'cevap', no: m.no, e, sessiz })
  if (isMuted(ad)) return reply(0, 1)
  const n = sideCard('davet' + m.no, min(30, +m.s || 30))
  n.prepend(node('yanbas', 'Parti daveti'), node('yanad', ad + ' · Seviye ' + (m.lv | 0)))
  const row = node('yanrow')
  row.append(press('Kabul et', () => { reply(1); n.remove() }, 'kgo'), press('Geç', () => { reply(0); n.remove() }))
  n.append(row)
  tone('target')
}
// ---- Dost Çağır
let callWho = ''
const mates = () => (party?.uyeler || []).filter((v) => v.id && v.ad !== NET.ad)
summonReady = () => {
  const list = mates()
  if (!list.length) { toast(party ? 'Partideki arkadaşların çevrimdışı.' : 'Önce bir arkadaşınla parti kur.'); return false }
  if (list.length === 1) callWho = list[0].ad
  else if (!list.some((v) => v.ad === callWho) || !callReady) { pickMate(list); return false }
  callReady = false
  return true
}
let callReady = false
function pickMate(list) {
  closeMenu()
  menuEl = node('')
  menuEl.id = 'kisimenu'
  menuEl.append(node('yanad', 'Kimi çağıracaksın?'))
  for (const v of list) menuEl.append(press(v.ad + ' · ' + v.lv, () => { closeMenu(); callWho = v.ad; callReady = true; skill(40); callReady = false }, 'kplain'))
  $('hud').append(menuEl)
  menuEl.style.left = (innerWidth / ui - menuEl.offsetWidth) / 2 + 'px'
  menuEl.style.top = (innerHeight / ui) * 0.62 - menuEl.offsetHeight + 'px'
}
summonNow = () => { if (callWho) post({ t: 'parti', v: 'cagir', ad: callWho }) }
function called(m) {
  const ad = String(m.ad).slice(0, 14), n = sideCard('cagri' + m.no, clamp(+m.s || 20, 1, 30)), row = node('yanrow')
  n.prepend(node('yanbas', 'Dost Çağır'), node('yanad', ad + ' seni yanına çağırıyor'))
  row.append(press('Yanına git', () => { post({ t: 'parti', v: 'gel', no: m.no, e: gameOver ? 0 : 1 }); n.remove() }, 'kgo'), press('Geç', () => { post({ t: 'parti', v: 'gel', no: m.no, e: 0 }); n.remove() }))
  n.append(row)
  playFX('bell', 1.1, 0.4)
}
function arrive(m) {
  if (gameOver || forging || duel || !finite(m.x, m.y)) return
  const q = nearest(stepAt(pos(m.x, m.y), rnd(0, T), 85)), p = onFloor(null, m.x, m.y) ? (() => { for (let i = 0; i < 12; i++) { const a = stepAt(pos(m.x, m.y), rnd(0, T), rnd(60, 110)); if (onFloor(null, a.x, a.y) && walkLine(pos(m.x, m.y), a)) return a } return pos(m.x, m.y) })() : cell(q)
  asMine(() => { effect('impact', G, '#79d8ff', 0.7, 100, { i: 4 }); burst(G, '#79d8ff', 24, 140, 50) })()
  enter(zoneAt(p.x, p.y), p.x, p.y)
  asMine(() => { effect('impact', G, '#79d8ff', 0.9, 120, { i: 4 }); burst(G, '#79d8ff', 34, 160, 50) })()
  spellSound(40, true)
}
function diceCard(m) {
  if (!validStack(m)) return
  const n = sideCard('zar' + m.no, clamp(+m.s || 20, 1, 60)), v = items[m.id]
  const head = node('yaneslesme'), art = node('slot')
  art.innerHTML = relic(m.id) + plusBadge(m.id) + purpose(m.id)
  art.dataset.hint = 'item:' + m.id
  const t = node('')
  const name = node('yanad', itemWord(m)); name.style.color = qualities[v.grade]
  t.append(name, node('yanalt', kindLine(m.id) || ''))
  head.append(art, t)
  n.prepend(node('yanbas', 'Zar at'), head)
  const row = node('yanrow'), answer = (yes) => { post({ t: 'zar', no: m.no, v: yes ? 1 : 0 }); row.replaceChildren(node('yanalt', yes ? 'Zardasın, diğerleri bekleniyor…' : 'Geçtin.')); if (!yes) setTimeout(() => n.remove(), 900) }
  row.append(press('İstiyorum', () => answer(true), 'kgo'), press('Geç', () => answer(false)))
  n.append(row)
  if (finite(m.x, m.y)) prizeFX(m, prizeGrade(m.id))
}

// ---- Sol üstte parti listesi
partyBox = () => {
  if (!session) return
  if (!stackBox.isConnected) showStack()
  if (!partyEl.isConnected) $('hud').append(partyEl)
  const list = [], warn = (s) => list.push(node('ouyari', s))
  if (NET.over) warn(NET.over + (/sonra$/.test(NET.over) ? ' oyunu kapatıp yeniden gir.' : ' Oyunu kapatıp yeniden gir.'))
  else if (!linked) warn(lost ? 'Bağlantı koptu, yeniden deneniyor. Dönünce karakterin kaydedilir, oyunu kapatma.' : 'Sunucuya bağlanılıyor…')
  if (NET.yeni) list.push(node('oyeni', 'Yeni sürüm hazır. Oyunu kapatıp açınca gelir.'))
  if (NET.broken && !NET.over) warn('Kayıt açılamadı. Eski kaydın korunuyor, bu oturum saklanmaz.')
  for (const v of party?.uyeler || []) {
    if (v.ad === NET.ad) continue
    const p = peers.get(v.id), far = p?.snaps.length ? dst(G, p.look) : 1e9
    const box = node('okisi' + (!p || far > 1700 ? ' uzak' : ''))
    box.dataset.ad = v.ad
    const name = node('oad'); if (party.lider === v.ad) name.append(node('otac', '♛', 'span')); name.append(v.ad + ' · ' + (p ? p.look.level : v.lv))
    const bars = ['hp', 'mp'].map((k) => { const b = node('ocan ' + k), i = node('', null, 'i'); i.style.width = 100 * (p?.[k] || 0) + '%'; b.append(i); return b })
    const where = !p ? 'Bağlantısı koptu · ' + ceil((v.bekle || 0) / 60000) + ' dk' : !p.snaps.length ? 'Geliyor…' : p.dead ? 'Öldü' : far < 700 ? 'Yanında' : areas[p.look.zone].name + ' · ' + winds[(round(atan2(p.look.y - G.y, p.look.x - G.x) / (PI / 4)) + 8) % 8]
    box.append(name, ...bars, node('oyer', where))
    list.push(box)
  }
  if (party && party.lider === NET.ad) list.push(node('osen', '♛ Parti lideri sensin'))
  if (linked) list.push(node('olag', (peers.size + 1) + ' oyuncu çevrimiçi · Gecikme ' + round(lag) + ' ms'))
  const key = list.map((n) => n.outerHTML).join('')
  if (key !== partyEl.last) { partyEl.last = key; partyEl.replaceChildren(...list) }
}
partyEl.addEventListener('contextmenu', (e) => e.preventDefault())
partyEl.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.okisi')
  if (b && session) { e.preventDefault(); e.stopPropagation(); personMenu(b.dataset.ad, e.clientX, e.clientY) }
})

// ---- Oyuncuya sağ tık menüsü
let menuEl = null
const closeMenu = () => { menuEl?.remove(); menuEl = null }
function personMenu(ad, x, y) {
  closeMenu()
  const mate = party?.uyeler.some((v) => v.ad === ad), chief = party?.lider === NET.ad, friend = friendList.some((f) => f.ad === ad)
  menuEl = node('')
  menuEl.id = 'kisimenu'
  const add = (text, run) => menuEl.append(press(text, () => { closeMenu(); run() }, 'kplain'))
  menuEl.append(node('yanad', ad))
  if (!mate) add('Partiye davet et', () => invite(ad))
  add('Düelloya davet et', () => askDuel(ad))
  add('Fısılda', () => openChat('fisilti', ad))
  add(friend ? 'Arkadaşlıktan çıkar' : 'Arkadaş ekle', () => post({ t: 'dost', v: friend ? 'sil' : 'ekle', ad }))
  add(isMuted(ad) ? 'Susturmayı kaldır' : 'Sustur', () => toggleMute(ad))
  if (mate && chief) { add('Lider yap', () => post({ t: 'parti', v: 'lider', ad })); add('Partiden çıkar', () => post({ t: 'parti', v: 'at', ad })) }
  if (mate && learnable(40)) add('Yanına çağır', () => { callWho = ad; callReady = true; skill(40); callReady = false })
  if (mate) add('Partiden ayrıl', () => post({ t: 'parti', v: 'cik' }))
  $('hud').append(menuEl)
  menuEl.style.left = min(x / ui, innerWidth / ui - menuEl.offsetWidth - 6) + 'px'
  menuEl.style.top = min(y / ui, innerHeight / ui - menuEl.offsetHeight - 6) + 'px'
}
const invite = (ad) => post({ t: 'parti', v: 'davet', ad })
function peerAt(x, y) {
  return seen().filter((p) => inView(p.look)).map((p) => ({ p, q: screenPoint(p.look) }))
    .filter(({ q }) => abs(x - q.x) < 40 * camera.k + 6 && y > q.y - 165 * camera.k && y < q.y + 14).sort((a, b) => hypot(x - a.q.x, y - a.q.y + 62 * camera.k) - hypot(x - b.q.x, y - b.q.y + 62 * camera.k))[0]?.p
}
window.addEventListener('pointerdown', (e) => {
  if (menuEl && !e.target.closest?.('#kisimenu')) closeMenu()
  if (e.button !== 2 || e.target !== cv || aiming !== null || gameOver || !session) return
  const p = peerAt(e.clientX, e.clientY)
  if (!p || hitTest(e.clientX, e.clientY)?.species) return
  e.stopImmediatePropagation(); e.preventDefault()
  personMenu(p.ad, e.clientX, e.clientY)
}, true)

// ---- Sohbet
const channelName = { genel: 'Genel', parti: 'Parti', fisilti: 'Fısıltı' }
function heard(m) {
  const ad = String(m.ad).slice(0, 14), text = String(m.m).slice(0, 200)
  if (ad !== NET.ad && isMuted(ad)) return
  if (m.k === 'fisilti') {
    say16(m.a ? '→ ' + m.a + ': ' + text : ad + ' fısıldıyor: ' + text, tones.fisilti)
    if (!m.a) { whisperTo = ad; tone('target') }
  } else say16('[' + (channelName[m.k] || 'Genel') + '] ' + ad + ': ' + text, tones[m.k] || tones.genel)
}
const chatForm = node('', null, 'form'), chatInput = node('', null, 'input'), chatPick = press('Genel', () => setChannel({ genel: 'parti', parti: whisperTo ? 'fisilti' : 'genel', fisilti: 'genel' }[chatWith]), 'kanal')
chatForm.id = 'sozform'
chatInput.maxLength = 200; chatInput.autocomplete = 'off'; chatInput.spellcheck = false; chatInput.setAttribute('aria-label', 'Sohbet')
chatPick.tabIndex = -1
chatForm.append(chatPick, chatInput)
function setChannel(k) {
  if (k === 'parti' && !party) k = whisperTo && chatWith !== 'fisilti' ? 'fisilti' : 'genel'
  chatWith = k
  chatPick.textContent = k === 'fisilti' ? whisperTo : channelName[k]
  chatPick.style.color = tones[k]
  if (chatForm.isConnected) chatInput.focus()
}
function openChat(k, to) {
  if (gameOver || !linked) return
  if (to) whisperTo = to
  if (!G.opts.feed) { G.opts.feed = true }
  closeMenu()
  renderFeed(true)
  $('log').append(chatForm)
  $('log').classList.add('yaziyor')
  keys.clear()
  chatInput.placeholder = 'Yaz ve Enter’a bas   ·   /p parti   ·   /f isim mesaj'
  setChannel(k || chatWith)
}
function closeChat() { chatInput.value = ''; chatForm.remove(); $('log').classList.remove('yaziyor') }
chatForm.addEventListener('submit', (e) => {
  e.preventDefault()
  let text = chatInput.value.trim(), k = chatWith, a = whisperTo
  const party_ = /^\/p\s+(.+)/i.exec(text), all = /^\/g\s+(.+)/i.exec(text), one = /^\/f\s+(.+)/i.exec(text)
  if (party_) { k = 'parti'; text = party_[1] } else if (all) { k = 'genel'; text = all[1] }
  else if (one) {
    // İsimde boşluk olabilir: çevrimiçi veya listedeki en uzun eşleşme alınır.
    const names = [...new Set([...[...peers.values()].map((p) => p.ad), ...friendList.map((f) => f.ad)])].sort((x, y) => y.length - x.length)
    const low = one[1].toLocaleLowerCase('tr'), hit = names.find((n) => low.startsWith(n.toLocaleLowerCase('tr') + ' '))
    a = hit || one[1].split(' ')[0]; text = one[1].slice(a.length).trim(); k = 'fisilti'; whisperTo = a
  }
  if (text) { post({ t: 'soz', k, a, m: text }); if (k !== chatWith) chatWith = k }
  closeChat()
})
chatInput.addEventListener('keydown', (e) => {
  e.stopPropagation()
  if (e.key === 'Escape') { e.preventDefault(); closeChat() }
  if (e.key === 'Tab') { e.preventDefault(); chatPick.click() }
})
chatInput.addEventListener('keyup', (e) => e.stopPropagation())
// Günlük yeniden kurulunca yazı kutusu kaybolmasın.
const _renderFeed = renderFeed
renderFeed = (rebuild) => { const open = chatForm.isConnected; _renderFeed(rebuild); if (open && G.opts.feed && !chatForm.isConnected) { $('log').append(chatForm); chatInput.focus() } }
window.addEventListener('keydown', (e) => {
  if (!session || e.target.matches?.('input,textarea,select')) return
  if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && !e.ctrlKey && !e.altKey && !forging && !tradeChoice && !$('panels').querySelector('.veil')) {
    e.preventDefault(); e.stopImmediatePropagation(); openChat()
  } else if (e.code === 'KeyO' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !gameOver && !forging && !tradeChoice && !dragging) {
    e.preventDefault(); e.stopImmediatePropagation(); togglePanel('sosyal')
  }
}, true)

// ---- Arkadaşlar ve parti penceresi (O)
const fetchFriends = () => post({ t: 'dost' })
setInterval(() => { if (panel === 'sosyal' && linked) fetchFriends() }, 5000)
let draftName = ''
function socialWindow() {
  const root = $('panels'), typing = root.querySelector('#kisiad') === document.activeElement
  root.className = 'codex ksosyal'
  root.innerHTML = kwin('Arkadaşlar', '<form class="kisiekle"><input id="kisiad" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Oyuncu adı" aria-label="Oyuncu adı"></form><h3>Parti</h3><div class="kparti"></div><h3>Arkadaş listesi</h3><div class="kdost"></div>', 'kdostlar')
  const input = root.querySelector('#kisiad'), form = input.form
  input.value = draftName
  input.oninput = () => { draftName = input.value }
  input.onkeydown = (e) => { if (e.key !== 'Escape') e.stopPropagation() }
  const withName = (f) => () => { const ad = input.value.trim(); if (!ad) return input.focus(); f(ad); draftName = input.value = '' }
  form.onsubmit = (e) => { e.preventDefault(); withName(invite)() }
  form.append(press('Davet et', withName(invite), 'kplain'), press('Arkadaş ekle', withName((ad) => post({ t: 'dost', v: 'ekle', ad })), 'kplain'))
  const pbox = root.querySelector('.kparti'), dbox = root.querySelector('.kdost')
  if (!party) pbox.append(node('kbos', 'Partide değilsin. Bir oyuncuya sağ tıkla ya da adını yazıp davet et. En fazla 4 kişi olur.'))
  else {
    for (const v of party.uyeler) {
      const r = node('kisi' + (v.id ? '' : ' kapali'))
      r.append(node('', (party.lider === v.ad ? '♛ ' : '') + v.ad, 'b'), node('', v.id ? 'Seviye ' + (v.ad === NET.ad ? G.level : v.lv) : 'Bağlantısı koptu', 'small'))
      if (party.lider === NET.ad && v.ad !== NET.ad) r.append(press('Çıkar', () => post({ t: 'parti', v: 'at', ad: v.ad }), 'kplain'))
      pbox.append(r)
    }
    pbox.append(press('Partiden ayrıl', () => post({ t: 'parti', v: 'cik' }), 'kplain'))
  }
  const sorted = friendList.slice().sort((a, b) => b.acik - a.acik || a.ad.localeCompare(b.ad, 'tr'))
  if (!sorted.length) dbox.append(node('kbos', 'Listen boş. Adını yazıp Arkadaş ekle de.'))
  for (const f of sorted) {
    const r = node('kisi' + (f.acik ? '' : ' kapali'))
    r.append(node('', f.ad, 'b'), node('', 'Seviye ' + f.lv + ' · ' + (f.acik ? areas[clamp(f.z | 0, 0, areas.length - 1)].name : 'Çevrimdışı'), 'small'))
    if (f.acik) { r.append(press('Fısılda', () => { closePanel(); openChat('fisilti', f.ad) }, 'kplain')); if (!party?.uyeler.some((v) => v.ad === f.ad)) r.append(press('Davet', () => invite(f.ad), 'kplain')) }
    r.append(press('Sil', () => post({ t: 'dost', v: 'sil', ad: f.ad }), 'kplain'))
    dbox.append(r)
  }
  if (muted.length) {
    dbox.append(node('', 'Susturulanlar', 'h3'))
    for (const ad of muted) { const r = node('kisi kapali'); r.append(node('', ad, 'b'), press('Kaldır', () => toggleMute(ad), 'kplain')); dbox.append(r) }
  }
  applyLayout()
  if (typing) { input.focus(); input.setSelectionRange(99, 99) }
}
const _refreshPanel = refreshPanel, _createUI = createUI, _openPanel = openPanel, _drawPanel2 = drawPanel
refreshPanel = () => { if (panel === 'sosyal') { $('tip').hidden = true; socialWindow() } else _refreshPanel() }
openPanel = (p, data) => { if (chatForm.isConnected) closeChat(); closeMenu(); _openPanel(p, data); if (p === 'sosyal' && panel === p) fetchFriends() }
createUI = () => {
  _createUI()
  const b = node('circle', null, 'button')
  b.innerHTML = '<svg width="100%" height="100%" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.600"/><path d="M2.500 20c.4-4.300 2.900-6.500 6.500-6.500s6.100 2.200 6.500 6.500M15.500 5a3.400 3.400 0 0 1 0 6.300M18 14.200c2.100.9 3.300 2.800 3.500 5.800"/></svg>'
  b.dataset.hint = 'Arkadaşlar ve parti · O'
  b.onclick = (e) => { e.stopPropagation(); b.blur(); togglePanel('sosyal') }
  $('controls').append(b)
}
drawPanel = (title, body, cls) => _drawPanel2(title, title === 'Kontroller' ? body.replace("</div>" + diagonal, ['<div class="row">Sohbet<kbd>Enter</kbd></div>', '<div class="row">Arkadaşlar ve parti<kbd>O</kbd></div>', '<div class="row">Oyuncu menüsü, düello<kbd>Oyuncuya sağ tık</kbd></div>'].join('') + '</div>' + diagonal) : body, cls)

const socialStyle = document.createElement('style')
socialStyle.textContent = `#hud #ortak{pointer-events:none}#hud #ortak .olag{white-space:nowrap;width:max-content}#hud #ortak .okisi{pointer-events:auto;cursor:pointer;border-left-color:#5fae68;padding:6px 14px 7px 10px}#hud #ortak .okisi .oad{color:#c4f0c8}#hud #ortak .okisi.uzak{opacity:.6}#ortak .otac,#ortak .osen{color:#f0c65c}#ortak .otac{margin-right:5px}#ortak .osen{padding:2px 12px 3px;font-size:13px}
#ortak .ocan.hp{height:7px;margin:4px 0 3px}#ortak .ocan.mp{height:4px;margin:3px 0 4px}#ortak .ocan.mp i{background:var(--k-mp) left center/360px 100%}
#hud #yan{position:absolute;right:16px;top:236px;width:286px;display:flex;flex-direction:column;gap:10px;z-index:60;pointer-events:none}
#yan .yankart{pointer-events:auto;padding:12px 16px 14px;border:1px solid transparent;border-image:var(--k-thin) 32 fill/16px/4px round;background:linear-gradient(#110e0c,#110e0c) center/calc(100% - 8px) calc(100% - 8px) no-repeat;font:500 15px/1.3 Plex,serif;color:#d9ccb4}
#yan .yanbas{font:400 16px/1.2 Caps,serif;letter-spacing:.06em;color:#dccaa6;margin-bottom:7px}#hud .yanad{font-size:17px;color:#f0e4cb}#hud .yanalt{font-size:14px;color:#a99a83}
#yan .yaneslesme{display:flex;gap:12px;align-items:center}#yan .slot{position:relative;width:54px;height:54px;flex:none}#yan .slot .ico{width:100%;height:100%}
#yan .yanrow{display:flex;gap:8px;margin-top:10px}#yan .btn,#kisimenu .btn,#hud .ksosyal .btn{min-height:36px;padding:3px 13px 6px;border:1px solid transparent;border-image:var(--k-small) 16 24 fill/8px 12px stretch;background:none;color:#dfc79c;font:500 15px/1.2 Plex,serif;cursor:pointer}#yan .btn{flex:1}#yan .btn.kgo{border-image:var(--k-btn) 24 40 fill/10px 16px stretch;color:#ffe9c4}#yan .btn:hover,#kisimenu .btn:hover{color:#fff0d2;filter:brightness(1.2)}
#yan .yansure{height:4px;margin-top:10px;background:#070504}#yan .yansure i{display:block;height:100%;background:#c98f3e;transform-origin:left;animation:yansure linear forwards}@keyframes yansure{to{transform:scaleX(0)}}
#hud #kisimenu{position:absolute;z-index:80;width:206px;display:flex;flex-direction:column;gap:3px;padding:12px;border:1px solid transparent;border-image:var(--k-thin) 32 fill/16px/4px round;background:linear-gradient(#110e0c,#110e0c) center/calc(100% - 8px) calc(100% - 8px) no-repeat}#kisimenu .yanad{padding:0 4px 5px;text-align:center}
#hud #log .sekler{display:flex;gap:4px;padding:4px 9px 0}#hud #log .sekler .btn.sek{opacity:.6;padding:0 9px;min-width:0;font:400 15px/22px Caps,serif;letter-spacing:.03em;color:#a89a84}#hud #log .sekler .btn.sek.lit{opacity:1;color:#f0dcae;box-shadow:inset 0 -2px #8d2c1b}
#hud #log #entries p.soz{white-space:normal;overflow-wrap:anywhere}#hud #sozform{position:relative;z-index:2;display:flex;align-items:center;gap:6px;margin:3px 7px 7px;background:#080605;box-shadow:0 0 0 1px #6b5136}#hud #sozform input{flex:1;min-width:0;height:32px;padding:0 8px;border:0;background:none;color:#f3e8d0;font:500 15px Plex,serif;outline:0}#hud #sozform .kanal{max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 0 0 9px;font:500 14px Plex,serif}#hud #sozform input::placeholder{color:#75695a;font-size:13px}
#hud #panels.ksosyal{left:50%;top:46%}#hud .kdostlar{width:520px;padding-bottom:18px}#hud .kisiekle{display:flex;gap:8px;margin:6px 0 4px}#hud .kisiekle input{flex:1;min-width:0;height:36px;padding:0 11px;border:1px solid #4a392c;background:#0b0807;color:#f0e4cb;font:500 16px Plex,serif}#hud .kisiekle input:focus-visible{outline:1px solid #c99a55}
#hud #panels .kdostlar h3{margin:13px 0 5px;font:400 18px Caps,serif;color:#dccaa6;text-align:left}#hud .kdost{max-height:270px;overflow:auto}#hud .kisi{display:flex;align-items:center;gap:8px;min-height:42px;padding:2px 4px 2px 10px;border-bottom:1px solid #2b1f18}#hud .kisi b{flex:1;font-weight:500;color:#efe3c8}#hud .kisi small{font-size:14px;color:#a99a83}#hud .kisi.kapali b{color:#8d8171}#hud .kbos{padding:8px 10px;color:#a99a83;font-size:15px}#hud .kparti>.btn{margin-top:8px}`
document.head.append(socialStyle)
if (!window.VELMORA_DENEME) connectNet()

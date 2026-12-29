// Ortak oyun, son parça: diğer oyuncuları gösterir. Var olan çizim işlevlerini sarar, kaynak modülleri değiştirmez.
const peers = new Map(), tick = () => performance.now()
let link = null, linked = false, outbox = [], mine = false, quiet = 1, lag = 0, sentSave = 0, savedText = '', lost = 0, drawnPeer = null
const finite = (...a) => a.every((v) => typeof v === 'number' && Number.isFinite(v) && abs(v) < 1e6)
const post = (o) => { if (linked && link.readyState === 1 && link.bufferedAmount < 200000) { link.send(JSON.stringify(o)); return true } }
const r1 = (v) => round(v * 10) / 10

function connectNet() {
  link = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/bag')
  const own = link
  own.onopen = () => own.send(JSON.stringify({ t: 'gir', sid: NET.sid }))
  own.onmessage = (e) => { try { receive(JSON.parse(e.data)) } catch (x) { console.error(x) } }
  own.onclose = () => {
    if (own !== link || NET.over) return
    if (linked) lost = tick()
    linked = false
    peers.clear()
    partyBox()
    setTimeout(connectNet, 2000)
  }
}
const makePeer = (id, ad) => ({ id, ad: String(ad).slice(0, 14), snaps: [], player: { step: 0, walk: 0, hit: 0, seed: 0, len: 0 }, cast: null, dead: false,
  look: { kind: 'peer', x: 0, y: 0, d: 0, worn: [], zone: 0, hurt: 0, level: 1, get opts() { return mainG().opts } } })
let realG = null
const mainG = () => realG || G
function receive(m) {
  if (m.t === 'surum') { if (m.no !== window.VELMORA_NO) { NET.yeni = m.no; record(8, 'Oyunun yeni sürümü hazır.', '#ffda4d'); partyBox() } return }
  if (m.t === 'yazildi') { storedAt = tick(); return }
  if (m.t === 'q') { lag = lag ? lag * 0.7 + (tick() - m.n) * 0.3 : tick() - m.n; return }
  if (m.t === 'yok') { NET.over = String(m.n || 'Oturumun kapandı.').slice(0, 80); partyBox(); return }
  if (m.t === 'selam') {
    linked = true; NET.id = m.id
    peers.clear()
    for (const v of m.kisiler) peers.set(v.id, makePeer(v.id, v.ad))
    if (lost) { lost = 0; record(8, 'Sunucuyla bağlantı yeniden kuruldu.', '#9ed8a0') }
    sentSave = 0; pushSave(true)
  } else if (m.t === 'geldi') {
    peers.set(m.id, makePeer(m.id, m.ad))
    log(m.ad + ' oyuna girdi.'); record(8, m.ad + ' oyuna girdi.', '#9ecbff')
  } else if (m.t === 'gitti') {
    const p = peers.get(m.id)
    if (p) { record(8, p.ad + ' oyundan ayrıldı.', '#b9ab95'); peers.delete(m.id) }
  } else if (m.t === 'p') return snapshot(m)
  else if (m.t === 'f') return peerEvents(m)
  partyBox()
}
function snapshot(m) {
  const p = peers.get(m.id)
  if (!p || !finite(m.x, m.y, m.d, m.h, m.m, m.l, m.z, m.c)) return
  const o = p.look
  p.snaps.push({ at: tick(), x: m.x, y: m.y, d: clamp(m.d | 0, 0, 7) })
  if (p.snaps.length > 40) p.snaps.shift()
  if (p.snaps.length === 1) { o.x = m.x; o.y = m.y }
  o.worn = (Array.isArray(m.w) ? m.w : []).slice(0, 2).reduce((a, id, k) => { a[k ? 3 : 0] = typeof id === 'string' && Object.hasOwn(items, id) ? id : null; return a }, [])
  o.level = clamp(m.l | 0, 1, 35)
  o.zone = clamp(m.z | 0, 0, areas.length - 1)
  p.hp = clamp(m.h, 0, 1); p.mp = clamp(m.m, 0, 1)
  p.rest = !!m.r; p.shield = !!m.s; p.town = !!m.o
  if (m.k && !p.dead) p.player.died = now
  p.dead = !!m.k
  // Gün saati odaya ilk giren oyuncuya uyar.
  if (m.id < NET.id && [...peers.keys()].every((i) => i >= m.id)) {
    const far = abs(((m.c - G.clock + 8100) % 5400) - 2700)
    if (far > 2 && m.c >= 0 && m.c < 5400) G.clock = m.c
  }
}
const hue = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffe496')
const kinds = ['impact', 'missile', 'bolt', 'ring', 'nova', 'quake', 'level', 'strikeFlash']
function peerEvents(m) {
  const p = peers.get(m.id)
  if (!p || paused || document.hidden || !Array.isArray(m.e)) return
  const near = dst(G, p.look) < 2600
  for (const e of m.e.slice(0, 60)) {
    if (!Array.isArray(e)) continue
    if (e[0] === 'c' && spells[e[1]] && finite(e[2], e[3], e[4])) {
      const prep = clamp(e[4], 0, 4)
      Object.assign(p.player, { hit: now, casting: e[1], prep, len: prep + 0.19 })
      p.cast = { i: e[1], to: pos(e[2], e[3]), t: now, end: now + max(0.01, prep) }
    } else if (!near) continue
    else if (e[0] === 'e' && kinds.includes(e[1]) && finite(e[2], e[3], e[5], e[6])) {
      const x = e[7] || {}, extra = {}
      for (const k of ['i', 'kind']) if (spells[x[k]]) extra[k] = x[k]
      for (const k of ['a', 'lvl']) if (finite(x[k])) extra[k] = x[k]
      if (x.fade) extra.fade = true
      for (const k of ['to', 'end']) if (x[k] && finite(x[k].x, x[k].y)) extra[k] = { x: x[k].x, y: x[k].y, size: finite(x[k].size) ? clamp(x[k].size, 0, 4) : 0 }
      if ((e[1] === 'missile' && (!extra.to || extra.kind == null)) || (e[1] === 'bolt' && !extra.end) || (e[1] === 'impact' && extra.i == null)) continue
      if (effects.length < 160) _effect(e[1], pos(e[2], e[3]), hue(e[4]), clamp(e[5], 0.05, 4), clamp(e[6], 0, 600), extra)
    } else if (e[0] === 'b' && finite(e[1], e[2], e[4], e[5], e[6]) && sparks.length < 500) _burst(pos(e[1], e[2]), hue(e[3]), clamp(e[4], 0, 40), clamp(e[5], 0, 400), clamp(e[6], 0, 400))
    else if (e[0] === 's' && spells[e[1]] && voices[e[1]] && dst(G, p.look) < 1500) {
      quiet = 0.5 * (1 - dst(G, p.look) / 1700)
      try { _spellSound(e[1], !!e[2], finite(e[3]) ? clamp(e[3], 0, 2) : 0) } finally { quiet = 1 }
    }
  }
}

// ---- Kendi büyülerimizin görüntüsünü karşıya aktar. Yaratıkların etkileri gönderilmez.
const asMine = (fn) => (...a) => {
  const before = new Set(due), was = mine
  mine = true
  try { return fn(...a) } finally {
    mine = was
    for (const d of due) if (!before.has(d)) d.run = asMine(d.run)
  }
}
const tell = (e) => { if (linked && peers.size && outbox.length < 60) outbox.push(e) }
const _effect = effect, _burst = burst, _spellSound = spellSound, _playFX = playFX
effect = (type, p, c, life, r, extra = {}) => {
  if (mine) {
    const x = {}
    for (const k of ['i', 'kind', 'a', 'lvl', 'fade']) if (extra[k] != null) x[k] = extra[k]
    for (const k of ['to', 'end']) if (extra[k]) x[k] = { x: r1(extra[k].x), y: r1(extra[k].y), size: extra[k].size }
    tell(['e', type, r1(p.x), r1(p.y), c, life, r, x])
  }
  return _effect(type, p, c, life, r, extra)
}
burst = (p, c, n, vel, h) => { if (mine) tell(['b', r1(p.x), r1(p.y), c, n, vel, h]); return _burst(p, c, n, vel, h) }
let nested = 0
spellSound = (i, hit = false, delay = 0) => {
  if (mine && !nested) tell(['s', i, hit ? 1 : 0, delay])
  nested++
  try { return _spellSound(i, hit, delay) } finally { nested-- }
}
playFX = (n, rate, vol = 0.38, ...rest) => _playFX(n, rate, vol * quiet, ...rest)
release = asMine(release)
xp = asMine(xp)
const _skill = skill
skill = (i, at) => {
  const was = cast, hit = player.hit
  _skill(i, at)
  if (player.hit !== hit || (cast && cast !== was)) {
    const to = cast?.to || cast?.aim || G
    tell(['c', i, r1(to.x), r1(to.y), player.prep])
  }
}

// ---- Çizim
function movePeers() {
  const at = tick() - 140, dt = min(frameTime, 0.1)
  for (const p of peers.values()) {
    const s = p.snaps, o = p.look
    while (s.length > 2 && s[1].at <= at) s.shift()
    if (!s.length) continue
    const a = s[0], b = s[1] || a
    let k = b.at > a.at ? clamp((at - a.at) / (b.at - a.at), 0, 1) : 1
    // Işınlanma kayarak değil bir anda görünür.
    if (dst(a, b) > 160) k = k < 1 ? 0 : 1
    const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, moved = dst(o, pos(x, y))
    o.x = x; o.y = y; o.d = k < 0.5 ? a.d : b.d
    p.player.step += min(moved, 60) / 156
    p.pace = (p.pace || 0) * 0.7 + (dt ? moved / dt : 0) * 0.3
    p.player.walk = p.pace > 25 && moved < 160 ? 1 : 0
    if (p.cast && p.cast.end <= now) p.cast = null
  }
}
// Aynı büyücü çizimi kullanılır: çizim süresince oyuncu değişkenleri arkadaşınkiyle değiştirilir.
function asPeer(p, run) {
  const keep = [G, player, cast, gameOver, rest, shield, guardEnd, target, hover]
  realG = G
  G = p.look; player = p.player; cast = p.cast; gameOver = p.dead; rest = p.rest && !p.player.walk
  shield = p.shield ? 1 : 0; guardEnd = now + 1; target = hover = null
  drawnPeer = p
  try { return run() } finally {
    [G, player, cast, gameOver, rest, shield, guardEnd, target, hover] = keep
    realG = drawnPeer = null
  }
}
const seen = () => [...peers.values()].filter((p) => p.snaps.length)
const _drawWorld = drawWorld, _castShadows = castShadows, _castOne = castOne, _drawUnit = drawUnit, _channel = channel, _drawLabels = drawLabels, _lightWorld = lightWorld, _mapDraw = mapDraw, _chartPaint = chartPaint
drawWorld = () => { movePeers(); _drawWorld() }
castShadows = (list) => {
  for (const p of seen()) if (inView(p.look)) { p.look.peer = p; list.push(p.look) }
  list.sort((a, b) => a.y - b.y)
  _castShadows(list)
}
castOne = (c, o, contact) => (o.kind === 'peer' && !drawnPeer ? asPeer(o.peer, () => _castOne(c, o, contact)) : _castOne(c, o, contact))
drawUnit = (o) => (o.kind === 'peer' && !drawnPeer ? asPeer(o.peer, () => _drawUnit(o)) : _drawUnit(o))
channel = () => {
  _channel()
  for (const p of seen()) if (p.cast && inView(p.look)) asPeer(p, _channel)
}
drawLabels = () => {
  _drawLabels()
  const u = (ui * sizeUnit.text * G.opts.text) / 100
  for (const p of seen()) if (inView(p.look)) {
    const q = screenPoint(p.look), y = q.y - camera.k * 152, w = round(66 * u)
    label(q.x, y - 7 * u, p.ad + '  ·  ' + p.look.level, p.dead ? '#a59a8c' : '#a9dcff', 15 * u, true)
    ctx.fillStyle = '#0c0806'; ctx.fillRect(q.x - w / 2 - 1, y - 1, w + 2, 5 * u + 2)
    ctx.fillStyle = '#341817'; ctx.fillRect(q.x - w / 2, y, w, 5 * u)
    ctx.fillStyle = '#d8483c'; ctx.fillRect(q.x - w / 2, y, w * (p.hp || 0), 5 * u)
  }
}
lightWorld = () => {
  _lightWorld()
  const night = clamp((cos(((G.clock - 4500) * T) / 5400) + 0.48) * 0.73, 0, 1)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const p of seen()) if (inView(p.look)) {
    glow(p.look.x, p.look.y - 40, 192, '#ffcb80', 0.055 + night * 0.16)
    if (p.cast) glow(p.look.x, p.look.y - 45, 214, spells[p.cast.i].c, 0.3)
  }
  ctx.restore()
}
mapDraw = (c, w, h) => {
  _mapDraw(c, w, h)
  const k = w / 2520
  for (const p of seen()) {
    const dx = (p.look.x - G.x) * k, dy = (p.look.y - G.y) * k, r = hypot(dx, dy), edge = w * 0.43, f = r > edge ? edge / r : 1
    c.beginPath()
    c.arc(w / 2 + dx * f, h / 2 + dy * f, r > edge ? 7 : 8.5, 0, T)
    c.fillStyle = '#7cc4ff'; c.fill()
    c.lineWidth = 2.5; c.strokeStyle = '#0b1420'; c.stroke()
  }
}
chartPaint = () => {
  _chartPaint()
  const canvas = $('mapcanvas')
  if (!canvas) return
  const c = canvas.getContext('2d')
  for (const p of seen()) {
    const q = project96(p.look)
    c.save()
    c.beginPath(); c.arc(q.x, q.y, 13, 0, T)
    c.fillStyle = '#7cc4ff'; c.shadowColor = '#2f8fff'; c.shadowBlur = 14; c.fill()
    c.shadowBlur = 0; c.lineWidth = 4; c.strokeStyle = '#0b1420'; c.stroke()
    c.font = 'bold 26px Plex,serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#0a0a0c'
    c.strokeText(p.ad, q.x, q.y - 22); c.fillStyle = '#c9e8ff'; c.fillText(p.ad, q.x, q.y - 22)
    c.restore()
  }
}

// ---- Arkadaş kutusu
const party = document.createElement('div')
party.id = 'ortak'
const winds = ['doğuda', 'güneydoğuda', 'güneyde', 'güneybatıda', 'batıda', 'kuzeybatıda', 'kuzeyde', 'kuzeydoğuda']
function partyBox() {
  if (!party.isConnected && session) $('hud').append(party)
  const line = (cls, text) => { const n = document.createElement('div'); n.className = cls; n.textContent = text; return n }
  const list = []
  if (NET.over) list.push(line('ouyari', NET.over + ' Oyunu kapatıp yeniden gir.'))
  else if (!linked) list.push(line('ouyari', lost ? 'Bağlantı koptu, yeniden deneniyor. Dönünce karakterin kaydedilir, oyunu kapatma.' : 'Sunucuya bağlanılıyor…'))
  if (NET.yeni) list.push(line('oyeni', 'Yeni sürüm hazır. Oyunu kapatıp açınca gelir.'))
  if (NET.broken) list.push(line('ouyari', 'Kayıt açılamadı. Eski kaydın korunuyor, bu oturum saklanmaz.'))
  for (const p of [...peers.values()].sort((a, b) => dst(G, a.look) - dst(G, b.look)).slice(0, 4)) {
    const box = document.createElement('div'), far = dst(G, p.look)
    box.className = 'okisi'
    box.append(line('oad', p.ad + ' · ' + p.look.level))
    const bar = line('ocan', ''); bar.append(document.createElement('i')); bar.firstChild.style.width = 100 * (p.hp || 0) + '%'
    box.append(bar)
    box.append(line('oyer', !p.snaps.length ? 'Geliyor…' : p.dead ? 'Öldü' : far < 700 ? 'Yanında' : areas[p.look.zone].name + ' · ' + winds[(round(atan2(p.look.y - G.y, p.look.x - G.x) / (PI / 4)) + 8) % 8]))
    list.push(box)
  }
  if (linked) list.push(line('olag', (peers.size + 1) + ' oyuncu çevrimiçi · Gecikme ' + round(lag) + ' ms'))
  party.replaceChildren(...list)
}
const partyStyle = document.createElement('style')
partyStyle.textContent = `#hud #ortak{position:absolute;left:14px;top:186px;width:236px;font:500 15px/1.25 Plex,serif;color:#d9ccb4;text-shadow:0 0 3px #000,0 1px 2px #000;pointer-events:none}
#ortak .okisi{padding:7px 14px 8px 10px;margin-bottom:6px;background:linear-gradient(90deg,#0b0807d9,#0b080700);border-left:2px solid #6fa8d0}
#ortak .oad{color:#b9e0ff;font-size:16px}#ortak .ocan{height:7px;margin:4px 0;background:#1a0f0d;box-shadow:0 0 0 1px #0a0605,0 0 0 2px #3d2f25;width:170px}
#ortak .ocan i{display:block;height:100%;background:var(--k-hp) left center/360px 100%}#ortak .oyer{font-size:14px;color:#b7a88e}
#ortak .olag{padding:3px 12px 4px;font-size:13px;color:#b7a88e;background:linear-gradient(90deg,#0b0807b0,#0b080700)}#ortak .oyeni{padding:6px 12px;margin-bottom:6px;color:#f0d89a;background:linear-gradient(90deg,#1a1408e0,#1a140800);border-left:2px solid #c99a55}#ortak .ouyari{padding:7px 12px;margin-bottom:6px;color:#ffbd9c;background:linear-gradient(90deg,#1d0b08e0,#1d0b0800);border-left:2px solid #b4442c}`
document.head.append(partyStyle)

// ---- Kayıt sunucuya gider
// Kayıt düğmesi yoktur: karakter kendiliğinden sunucuda saklanır.
const _drawPanel = drawPanel
let storedAt = 0
drawPanel = (...a) => {
  const out = _drawPanel(...a)
  if (panel !== 'menu') return out
  for (const act of ['save', 'export', 'import', 'new']) for (const n of $('panels').querySelectorAll('[data-act="' + act + '"]')) n.remove()
  const note = $('panels').querySelector('.center small')
  if (note) note.textContent = (window.VELMORA_NO ? 'Sürüm ' + window.VELMORA_NO + ' · ' : '') + (NET.over || NET.broken ? 'Bu oturum saklanmıyor. Oyunu kapatıp yeniden gir.' : !linked ? 'Bağlantı bekleniyor. Dönünce karakterin kaydedilir.' : 'Karakterin kendiliğinden kaydediliyor' + (storedAt ? ' · ' + max(1, round((tick() - storedAt) / 1000)) + ' sn önce' : ''))
  return out
}
const _save = save, _commit = commitForge, _reset = resetState
function pushSave(force = false) {
  if (NET.broken || !session || (!force && tick() - sentSave < 3000)) return
  const text = JSON.stringify(G)
  if (text !== savedText && post({ t: 'kayit', kayit: text, an: Date.now() })) { savedText = text; sentSave = tick() }
}
save = () => { _save(); pushSave() }
commitForge = (...a) => { _commit(...a); pushSave(true) }
resetState = (s) => { NET.broken = false; _reset(s); pushSave(true) }
window.addEventListener('pagehide', () => {
  if (session && !NET.broken && !NET.over) navigator.sendBeacon('/kaydet', JSON.stringify({ sid: NET.sid, kayit: JSON.stringify(G), an: Date.now() }))
})

setInterval(() => {
  if (!linked || !session) return
  if (outbox.length) post({ t: 'f', e: outbox.splice(0, 40) })
}, 45)
setInterval(() => {
  if (!linked || !session) return
  post({ t: 'p', x: r1(G.x), y: r1(G.y), d: G.d, w: [G.worn[0], G.worn[3]], l: G.level, z: G.zone, h: round((1000 * G.hp) / st.hp) / 1000, m: round((1000 * G.mp) / st.mp) / 1000, r: rest ? 1 : 0, s: shield > 0 && guardEnd > now ? 1 : 0, k: gameOver ? 1 : 0, o: townTime ? 1 : 0, v: awake() ? 1 : 0, c: round(G.clock) })
}, 80)
setInterval(() => { post({ t: 'q', n: tick() }) }, 2000)
setInterval(() => {
  if (!session) return
  const tag = document.querySelector('#hud .pname')
  if (tag && tag.textContent !== NET.ad) tag.textContent = NET.ad
  partyBox()
}, 400)

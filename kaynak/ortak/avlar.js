// Ortak av: her yaratığı tek oyuncu yönetir (sunucudaki sahip listesi). Yaratık yöneticisine saldırır.
// Diğer ekranlar durumu izler; vuruşları yöneticiye gider, can ve ölüm kararını yalnız o verir.
const owners = {}, asked = {}, sigs = new Map()
let hits = [], worldKnown = false, refreshAt = 0
const together = () => linked && peers.size > 0
const isMine = (m) => !together() || owners[m.key] === NET.id
const awake = () => !paused && !document.hidden && !gameOver && !!session
const awakePeers = () => seen().filter((p) => p.awake && !p.dead)
const left = (t) => (t > now ? r1(t - now) : 0)
const byKey = (k) => (monsters[k]?.key === k ? monsters[k] : null)
const afflictions = (m) => {
  const s = (m.slows || []).filter((v) => v.end > now).sort((a, b) => b.amount - a.amount)[0]
  const a = [left(m.fire), left(m.freeze), left(m.stun), left(m.root || 0), s ? s.amount : 0, s ? left(s.end) : 0, r1(m.burn || 0)]
  return a[0] || a[1] || a[2] || a[3] || a[5] ? a : 0
}
function afflict(m, a) {
  if (!Array.isArray(a) || !finite(...a.slice(0, 7)) || a.length < 7) return
  const cap = (v) => clamp(v, 0, 12)
  if (a[0]) { if (!(m.fire > now)) m.tick = now + 1; m.fire = max(m.fire || 0, now + cap(a[0])); m.burn = max(0, a[6]) }
  if ((a[1] && now + a[1] > m.freeze + 0.15) || (a[2] && now + a[2] > m.stun + 0.15)) if (m.kind !== 3 || !m.pending?.heavy) m.pending = null
  for (const [k, v] of [['freeze', a[1]], ['stun', a[2]], ['root', a[3]]]) if (v) m[k] = max(m[k] || 0, now + cap(v))
  if (a[5]) {
    m.slows = (m.slows || []).filter((v) => v.end > now && v.amount !== a[4])
    m.slows.push({ amount: clamp(a[4], 0, 0.9), end: now + cap(a[5]) })
    m.slow = max(...m.slows.map((v) => v.end))
  }
}

// ---- Sahiplik
function claims() {
  if (!linked || !session || !worldKnown || !awake() || !G.zone) return
  const want = [], drop = [], t = tick()
  for (const m of monsters) {
    if (m.dead) continue
    const o = owners[m.key], d = dst(G, m)
    if (!o && d < 1500 && !(asked[m.key] > t)) { want.push(m.key); asked[m.key] = t + 900 }
    else if (o === NET.id && !m.active && d > 1800) drop.push(m.key)
  }
  if (want.length) post({ t: 'al', k: want })
  if (drop.length) letGo(drop)
}
function letGo(keys) {
  sendStates(keys.map(byKey).filter(Boolean), true)
  for (const k of keys) delete owners[k]
  post({ t: 'birak', k: keys })
}
function give(m, id) {
  const p = peers.get(id)
  if (!p || !p.awake || p.dead) return
  m.gave = now
  sendStates([m], true)
  owners[m.key] = id
  post({ t: 'ver', k: m.key, id, h: m.threat || {} })
}
function owned(k, id, threat) {
  const m = byKey(k), had = owners[k] === NET.id
  if (id) owners[k] = id; else delete owners[k]
  delete asked[k]
  if (!m || m.dead) return
  if (id === NET.id && !had) {
    m.threat = threat || m.threat || {}
    m.cool = max(m.cool || 0, now + 0.35)
    m.specialAt = max(m.specialAt || 0, now + 1.4)
    m.gave = now
    m.slows ||= []
    if (m.net) { delete m.net }
    // Dövüşen biri ayrıldıysa ve ona hiç vurmadıysak yaratık evine döner.
    if (m.active && !threat && !(m.struck > now - 40)) { m.active = false; m.wander = m.home; m.recoverAt = now + 2; m.roam = now + 9 }
    sigs.delete(k)
  }
  const w = m.waiting
  m.waiting = null
  if (w && id) for (const h of w) id === NET.id ? applyHit(m, h[1], NET.id, h[2]) : hits.push(h)
}

// ---- Durum yayını
function stateOf(m) {
  const s = [m.key, round(m.x), round(m.y), m.d, ceil(m.hp), m.active ? 1 : 0, afflictions(m)]
  // Hasar payları da taşınır: yönetici ayrılırsa kimin ne kadar vurduğu kaybolmaz.
  if (m.active) s.push(m.maxhp, Object.fromEntries(Object.entries(m.threat || {}).map(([k, v]) => [k, round(v)])))
  return s
}
function sendStates(list, force = false) {
  const out = []
  for (const m of list) {
    if (!m || m.dead || !isMine(m)) continue
    const s = stateOf(m), a = s[6]
    const sig = [s[1] >> 1, s[2] >> 1, s[4], s[5], a ? a.slice(0, 6).map((v, k) => (k === 4 ? v : v > 0 ? 1 : 0)).join('') : 0].join()
    if (!force && sigs.get(m.key) === sig) continue
    sigs.set(m.key, sig)
    out.push(s)
  }
  for (let i = 0; i < out.length; i += 70) post({ t: 'm', s: out.slice(i, i + 70) })
}
let stateTurn = 0
setInterval(() => {
  if (!together() || !session || !awake()) return
  stateTurn++
  const near = seen(), all = tick() > refreshAt
  if (all) { refreshAt = tick() + 3000; sigs.clear() }
  sendStates(monsters.filter((m) => owners[m.key] === NET.id && !m.dead && (m.active || all || stateTurn % 3 === 0) && near.some((p) => dst(p.look, m) < 2600)))
}, 95)
setInterval(() => { if (hits.length) post({ t: 'h', e: hits.splice(0, 60) }) }, 40)
setInterval(claims, 250)

function applyState(s, from) {
  if (!Array.isArray(s) || !finite(...s.slice(0, 6))) return
  const m = byKey(s[0])
  if (!m || (owners[m.key] === NET.id)) return
  owners[m.key] = from
  if (m.dead) {
    if (now - (m.died ?? -9) < 1) return
    Object.assign(m, monster(spawn[m.key], m.key), { dead: false, died: null, threat: {}, struck: 0, unseen: 0, net: null })
    G.resp[m.key] = 0
  }
  if (m.kind === 3) { m.base ||= m.maxhp; m.maxhp = finite(s[7]) ? clamp(s[7], m.base, m.base * 20) : m.base }
  if (s[8] && typeof s[8] === 'object') m.threat = Object.fromEntries(Object.entries(s[8]).filter(([, v]) => finite(v))); else m.threat = {}
  const hp = clamp(s[4], 1, m.maxhp), drop = round(m.hp - hp)
  if (drop > 0 && !paused) {
    // Kendi vuruşumuzun sayısı zaten görünmüştü; kalanı arkadaşındır.
    const own = min(drop, m.unseen || 0), other = drop - own
    m.unseen = (m.unseen || 0) - own
    if (other > 0 && inView(m)) { floating(m, '−' + other, '#bcd6ea', creatureHeight(m) + 12); m.hurt = now + 0.085 }
  }
  m.hp = hp
  m.active = !!s[5]
  m.net = { x: s[1], y: s[2], d: clamp(s[3] | 0, 0, 7) }
  if (dst(m, m.net) > 260) { m.x = s[1]; m.y = s[2] }
  const a = s[6]
  if (Array.isArray(a) && a.length === 7 && finite(...a)) { m.fire = a[0] ? now + a[0] : 0; m.freeze = a[1] ? now + a[1] : 0; m.stun = a[2] ? now + a[2] : 0; m.root = a[3] ? now + a[3] : 0; m.slows = a[5] ? [{ amount: a[4], end: now + a[5] }] : []; m.slow = a[5] ? now + a[5] : 0; m.burn = a[6] }
  else { m.fire = m.freeze = m.stun = m.root = m.slow = 0; m.slows = [] }
}

// ---- Vuruş
const _hurt = hurt, _kill = kill, _think = think, _enter = enter, _receive = receive, _snapshot = snapshot, _drawCreature = drawCreature
const threaten = (m, id, v) => { m.threat ||= {}; m.threat[id] = (m.threat[id] || 0) + v; crowd(m) }
// Boss, savaşan her ek kişi için %60 daha fazla cana sahip olur. Vuruşu değişmez.
function crowd(m) {
  if (m.kind !== 3) return
  m.base ||= m.maxhp
  const n = Object.values(m.threat || {}).filter((v) => v >= m.base * 0.01).length, want = round(m.base * (1 + 0.6 * max(0, n - 1)))
  if (want > m.maxhp && m.hp > 0) { m.hp += want - m.maxhp; m.maxhp = want }
}
// Yaratık evine dönünce hasar hesabı ve boss güçlenmesi sıfırlanır.
function calm(m) {
  m.threat = {}; m.finisher = 0
  if (m.base && m.maxhp !== m.base) { m.hp = (m.hp / m.maxhp) * m.base; m.maxhp = m.base }
}
hurt = (m, amount, c, source = -1) => {
  if (m.dead) return
  const h = m.hp
  if (isMine(m)) {
    m.finisher = NET.id; m.struck = now
    _hurt(m, amount, c, source)
    if (!m.dead) threaten(m, NET.id, h - m.hp)
    return
  }
  // Sahibi başkası: etki ve sayı hemen görünür, can yöneticinin cevabıyla düşer.
  const act = m.active
  m.hp = 1e9
  _hurt(m, amount, c, source)
  const v = 1e9 - m.hp
  m.hp = h; m.active = act; m.struck = now
  m.unseen = (m.unseen || 0) + v
  const e = [m.key, v, afflictions(m)]
  if (owners[m.key]) hits.push(e); else (m.waiting ||= []).push(e)
}
function applyHit(m, v, from, a) {
  if (m.dead || !(v > 0)) return
  const was = m.active
  if (!was) m.specialAt = now + (m.kind === 3 ? 1.8 : 1.15)
  afflict(m, a)
  threaten(m, from, min(v, m.hp)); m.finisher = from
  if (from !== NET.id && inView(m)) floating(m, '−' + v, '#bcd6ea', creatureHeight(m) + 12)
  m.hp = max(0, m.hp - v)
  m.active = true
  m.hurt = now + 0.085
  if (!m.hp) return kill(m)
  if (from === NET.id) return
  const mineT = m.threat[NET.id] || 0
  if (!was || (m.threat[from] > mineT * 1.25 + m.maxhp * 0.04 && now - (m.gave || 0) > 2.5)) give(m, from)
}
// Ölüm: sahibi ganimeti çeker, kimin ne alacağına sunucu karar verir ('odul', 'esya', 'zar' mesajları).
const rollLoot = (m) => lootFor(m).map((g) => ({ ...g, c: g.id === 'gold' ? 0 : isPrized(g.id) ? 2 : 1 }))
kill = (m) => {
  if (!linked || (!together() && !party)) { post({ t: 'd', k: m.key, r: rebirthDelay(m) }); delete owners[m.key]; _kill(m); m.threat = {}; return }
  const h = { ...m.threat }, boss = m.kind === 3
  if (m.finisher && !h[m.finisher]) h[m.finisher] = 1
  post({ t: 'd', k: m.key, r: rebirthDelay(m), x: round(m.x), y: round(m.y), h, b: boss ? 1 : 0, l: Array.from({ length: boss ? clamp(Object.keys(h).length, 1, 10) : 1 }, () => rollLoot(m)) })
  delete owners[m.key]
  fell(m)
}
function fell(m) {
  slay(m)
  m.threat = {}; m.finisher = 0; m.struck = 0; m.unseen = 0; m.waiting = null; m.net = null
}

// ---- İzlenen yaratık
think = (m, dt) => {
  if (!together()) return _think(m, dt)
  if (m.dead) {
    // Doğacağı yerde kimse durmasın; iki ekran aynı anda karar versin.
    if (G.resp[m.key] <= Date.now() && awakePeers().some((p) => dst(p.look, m.home) <= 160)) return
    _think(m, dt)
    if (!m.dead) { m.threat = {}; m.struck = m.unseen = 0; m.net = null }
    return
  }
  if (isMine(m)) {
    const guard = m.guard, was = m.active
    _think(m, dt)
    if (m.dead) return
    if (was && !m.active) calm(m)
    if ((m.pending || null) !== (m.told || null)) tellWindup(m)
    if (m.guard > guard && m.guard > now) post({ t: 'w', k: m.key, g: left(m.guard) })
    return
  }
  m.walk = 0
  if (m.net && !(m.stun > now || m.freeze > now)) {
    const d = dst(m, m.net)
    if (d > 2) {
      const k = 1 - Math.exp(-dt * 9), x = (m.net.x - m.x) * k, y = (m.net.y - m.y) * k
      m.x += x; m.y += y
      m.step += hypot(x, y / ratio) / (130 * m.size)
      m.walk = d > 7
    }
    m.d = m.net.d
  }
  const p = m.pending
  if (p && now >= p.end) {
    m.pending = null
    m.hit = now
    m.len = 0.37
    if (p.heavy && !gameOver) {
      const { x, y, hp } = m
      resolveSpecial(m, p)
      m.x = x; m.y = y; m.hp = hp
    }
  }
}
function tellWindup(m) {
  const p = m.told = m.pending
  if (!p) { if (m.hit < now - 0.05) post({ t: 'w', k: m.key, x: 0 }); return }
  post({ t: 'w', k: m.key, p: [round(p.x), round(p.y), round(p.radius), p.heavy ? 1 : 0, r1(p.end - now), p.type || ''] })
}
drawCreature = (m, x, y) => {
  // Yaratık, kendisini yöneten oyuncuya doğru saldırır.
  const o = together() && !isMine(m) && peers.get(owners[m.key])
  if (!o || !o.snaps.length) return _drawCreature(m, x, y)
  const keep = G
  G = Object.create(G, { x: { value: o.look.x }, y: { value: o.look.y } })
  try { _drawCreature(m, x, y) } finally { G = keep }
}

// ---- Dünya eşitleme
function adoptWorld(w) {
  for (const k of Object.keys(owners)) delete owners[k]
  for (const [k, id] of w.o || []) owners[k] = id
  worldKnown = true
  if (w.ilk) return post({ t: 'basla', d: monsters.filter((m) => m.dead).map((m) => [m.key, max(0, (G.resp[m.key] || 0) - Date.now())]) })
  const dead = new Map(w.d || [])
  for (const m of monsters) {
    if (dead.has(m.key)) { G.resp[m.key] = Date.now() + dead.get(m.key); if (!m.dead) { m.dead = true; m.died = -99; m.pending = null } }
    else if (m.dead) G.resp[m.key] = 0
  }
}
enter = (id, x, y, initial = false) => {
  if (linked && session) {
    const mineKeys = monsters.filter((m) => owners[m.key] === NET.id).map((m) => m.key)
    if (mineKeys.length) letGo(mineKeys)
  }
  // Herkes meydanın aynı noktasında üst üste durmasın.
  if (id === 0 && x === HOME.x && y === HOME.y) for (let i = 0; i < 12; i++) {
    const p = stepAt(HOME, rnd(0, T), rnd(50, 170))
    if (onFloor(null, p.x, p.y) && walkLine(HOME, p)) { x = p.x; y = p.y; break }
  }
  _enter(id, x, y, initial)
  for (const m of monsters) { m.net = null; m.waiting = null; m.unseen = 0 }
  if (linked && session) post({ t: 'iste' })
}
snapshot = (m) => { _snapshot(m); const p = peers.get(m.id); if (p) p.awake = m.v === 1 }
receive = (m) => {
  const mon = Number.isInteger(m.k) ? byKey(m.k) : null
  if (m.t === 'selam') { _receive(m); sigs.clear(); if (m.w) adoptWorld(m.w) }
  else if (m.t === 'dunya') adoptWorld(m.w)
  else if (m.t === 'geldi' || m.t === 'iste') { sigs.clear(); refreshAt = 0; if (m.t === 'geldi') _receive(m) }
  else if (m.t === 's') for (const k of m.k) owned(k, m.id, m.h)
  else if (m.t === 'm') { if (peers.has(m.id)) for (const s of m.s) applyState(s, m.id) }
  else if (m.t === 'h') { for (const [k, v, a] of m.e) { const q = byKey(k); if (q && finite(v)) applyHit(q, clamp(round(v), 1, 1e6), m.id, a) } }
  else if (m.t === 'w') {
    if (!mon || mon.dead || isMine(mon) || paused || document.hidden) return
    if (Array.isArray(m.p) && finite(...m.p.slice(0, 5))) {
      const [x, y, radius, heavy, duration, type] = m.p, dur = clamp(duration, 0.05, 3)
      mon.pending = { x, y, radius: clamp(radius, 0, 500), heavy: !!heavy, duration: dur, end: now + dur, type: String(type) }
      if (heavy && mon.kind === 3 && inView(mon)) tone('warn')
    } else if (finite(m.g)) { mon.guard = now + clamp(m.g, 0, 3); if (inView(mon)) effect('ring', mon, '#e8cb87', 1.65, 74) }
    else mon.pending = null
  } else if (m.t === 'd') {
    if (!mon) return
    delete owners[mon.key]
    if (mon.dead) return
    if (finite(m.x, m.y)) { mon.x = m.x; mon.y = m.y }
    mon.hp = 0
    fell(mon)
  } else _receive(m)
}

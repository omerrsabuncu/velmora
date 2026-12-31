// 3B modelden çizilmiş, 8 yönlü canlı yaratıklar. Yalnız görüntüdür: hasar, hız, süre, ganimet ve ağ mesajlarına dokunmaz.
// Yeni yaratık eklemek: art/<ön ad>_{idle,walk,attack,<özel>,death,shade}.webp + canli/<ön ad>.json (atlas ve ayarlar). Başka kod gerekmez.
// Ayarlar: species, zone (renklerin hazırlandığı bölge), gait (yürüyüş ritmi), stride (bir adımın metre boyu), world (karenin metre boyu),
// special (özel saldırının türü), dying (düşüşün süresi), linger (cesedin kalma süresi), turns (16 yönlü çizilmiş klipler; yoksa 8), cells (klip: [gölge atlasındaki ilk satır, kare sayısı]), sheets.
const canliTurler = {}
const canliIste = n => Object.values(canliTurler).some(a => a.optional(n))
// Dev sayfa ekran kartına hiç gitmez: görünen her poz bir kez küçük resme kesilir, sırayla eskiyenler atılır.
const canliParca = new Map()
let canliTezgah = null
function canliKes(n, sx, sy, w, h) {
  const id = n + '|' + sx + '|' + sy
  let t = canliParca.get(id)
  if (t) { canliParca.delete(id); canliParca.set(id, t); return t }
  if (!canliTezgah) { canliTezgah = document.createElement('canvas'); canliTezgah.getContext('2d', {willReadFrequently: true}) }
  canliTezgah.width = w; canliTezgah.height = h
  canliTezgah.getContext('2d').drawImage(images[n], sx, sy, w, h, 0, 0, w, h)
  t = toTexture(canliTezgah)
  if (t === canliTezgah) canliTezgah = null
  if (canliParca.size >= 720) { const k = canliParca.keys().next().value; canliParca.get(k).close?.(); canliParca.delete(k) }
  canliParca.set(id, t)
  return t
}
function canliYaratik({prefix, species, zone: home, gait, stride, world, special, dying = 0.44, linger = 2.1, turns = {}, cells, sheets}) {
  const ids = Object.keys(cells)
  const tile = 288, small = 56, pivot = 0.5 + 0.26 / world, shade = prefix + '_shade'
  const total = ids.reduce((n, k) => max(n, cells[k][0] + cells[k][1]), 0)
  // w: çizilmiş en ince yön (N yönden biri). Kaba çizilmiş klip ve 16 yönlü gölge en yakınını kullanır.
  const N = max(8, ...Object.values(turns)), fine = N > 8, cols = fine ? 16 : 8, shadeOf = a => fine ? round(a.w * 16 / N) % 16 : a.d, dirsOf = k => turns[k] || 8
  const face = a => dirsOf(a.key) > 8 ? a.w : a.d
  const rect = a => sheets[a.key].coords[a.row * dirsOf(a.key) + face(a)]
  const memory = new WeakMap(), crops = new Map()
  const optional = n => n === shade || ids.some(k => prefix + '_' + k === n)
  const exists = (im, w, h) => im && im.width === w && im.height === h
  function ready() {
    return api.enabled && exists(images[shade], cols * 2 * small, total * small) &&
      ids.every(k => exists(images[prefix + '_' + k], sheets[k].w, sheets[k].h))
  }
  // Bir adım, oyunun yürüyüş ritminin bir turuna denk gelir: ayak kaymaz.
  const side = m => world * (130 / (cadence[gait] * stride)) * m.size
  const cycle = (v, n) => floor((v - floor(v)) * n)
  // Gövde hedef yöne ağır ağır döner; yön yürüdüğü gerçek yoldan okunur, titremez.
  function turn(m, state) {
    const t8 = (m.d || 0) * PI / 4, dt = state.time === undefined ? 0 : clamp(now - state.time, 0, .1)
    if (state.yaw === undefined || now - state.time > .6) { state.yaw = t8; state.vx = state.vy = 0; state.px = m.x; state.py = m.y }
    if (dt > 0) {
      const k = Math.exp(-dt * 9)
      state.vx = state.vx * k + (m.x - state.px); state.vy = state.vy * k + (m.y - state.py) / ratio
      state.px = m.x; state.py = m.y
      if (!m.dead && !(m.freeze > now || m.stun > now)) {
        const busy = m.pending || m.len && now - m.hit < .34, goal = !busy && m.walk && hypot(state.vx, state.vy) > 1.2 ? atan2(state.vy, state.vx) : t8
        const gap = atan2(sin(goal - state.yaw), cos(goal - state.yaw)), rate = (busy ? 14 : 4.6) * min(1, .25 + abs(gap) * 3) * dt
        state.yaw += clamp(gap, -rate, rate)
      }
    }
    // Sınırda iki yön arasında gidip gelmesin diye küçük pay
    const u = state.yaw / (T / N)
    if (state.w === undefined || abs(atan2(sin((u - state.w) * T / N), cos((u - state.w) * T / N))) > PI / N * 1.2) state.w = (round(u) % N + N) % N
    return state.w
  }
  // İki çizilmiş yön arasındaki açı: resim zeminle birlikte o kadar döndürülür, dönüş kesintisiz akar.
  function lean(c, m, a, x, y, base) {
    if (!fine || dirsOf(a.key) < 9) return
    const st = memory.get(m); if (!st || st.yaw === undefined) return
    const r = clamp(atan2(sin(st.yaw - base), cos(st.yaw - base)), -.28, .28), s = .643, h = side(m) / world * .3
    c.translate(x, y - h); c.transform(cos(r), sin(r) * s, -sin(r) / s * (.25 + .6 * abs(sin(st.yaw))), cos(r), 0, 0); c.translate(-x, h - y)
  }
  function sample(m) {
    let state = memory.get(m)
    if (!state || m.home !== state.home || (state.dead && !m.dead) || state.time > now) {
      state = {home: m.home}
      memory.set(m, state)
    }
    let w = fine ? turn(m, state) : -1, d = fine ? round(w * 8 / N) % 8 : (round(m.d || 0) % 8 + 8) % 8
    if (fine && (m.pending || m.len && now - m.hit < .34)) d = (round(m.d || 0) % 8 + 8) % 8
    let key = 'idle', row = cycle(now / 2 + m.seed, cells.idle[1])
    const hold = !m.dead && (m.freeze > now || m.stun > now)
    const pending = m.pending
    if (m.dead) {
      key = 'death'
      row = clamp(floor((now - (m.died ?? now)) / dying * cells.death[1] + 1e-6), 0, cells.death[1] - 1)
      state.wind = null
    } else if (hold) {
      if (!pending) state.wind = null
      if (state.last && (pending || state.last.key === 'idle' || state.last.key === 'walk')) {
        key = state.last.key; row = state.last.row; d = state.last.d; w = state.last.w
      }
    } else if (pending && pending.duration > 0) {
      key = pending.heavy && pending.type === special ? special : 'attack'
      if (key === special && Number.isFinite(pending.x) && Number.isFinite(pending.y)) d = dir(ang(m, pending))
      const hitRow = (cells[key][1] - 1) / 2
      // Keep the contact frame out of the telegraph, including a late packet.
      row = clamp(floor(hitRow * (1 - (pending.end - now) / pending.duration)), 0, hitRow - 1)
      state.wind = {key, end: pending.end, d}
    } else if (m.len && m.hit > 0 && now >= m.hit && now - m.hit < .34) {
      const wind = state.wind
      key = wind && Math.abs(wind.end - m.hit) < .13 ? wind.key : 'attack'
      if (key === special) d = wind.d
      const hitRow = (cells[key][1] - 1) / 2
      row = hitRow + round(hitRow * (now - m.hit) / .34)
    } else {
      state.wind = null
      if (m.walk) {
        key = 'walk'
        row = cycle(walkPhase(m, gait), cells.walk[1])
      }
    }
    state.dead = m.dead
    state.time = now
    if (dirsOf(key) === 8) w = d * N / 8
    state.last = {key, d, w, row, strip: cells[key][0] + row}
    return state.last
  }
  function shadow(c, m, contact) {
    if (!ready()) return false
    const a = sample(m), u = side(m)
    if (m.dead) {
      if (contact) return true
      const age = now - m.died
      c.globalAlpha *= clamp((linger - .1 - age) * .85, 0, 1)
      if (m.lastEl === 2) c.globalAlpha *= clamp(1 - age / .4, 0, 1)
    }
    c.save(); lean(c, m, a, 0, 0, shadeOf(a) * PI / 8)
    c.drawImage(canliKes(shade, (shadeOf(a) + (contact ? cols : 0)) * small, a.strip * small, small, small),
      -u / 2, -u * pivot, u, u)
    c.restore()
    return true
  }
  // Default habitat is already graded by S13's dressBeast at bake time.
  // Crops are needed only for status effects or a different zone.
  function crop(a, zone) {
    const id = prefix + '/' + zone + '/' + a.strip + '/' + face(a)
    if (crops.has(id)) return crops.get(id)
    const b = document.createElement('canvas')
    b.width = b.height = tile
    const c = b.getContext('2d', {willReadFrequently: true})
    const [sx, sy, w, h, dx, dy] = rect(a)
    c.drawImage(images[prefix + '_' + a.key], sx, sy, w, h, dx, dy, w, h)
    if (zone !== home) {
      const px = c.getImageData(0, 0, tile, tile)
      settlePixels(px.data, tile, tile, soilOf(min(zone, 11)), {reach: 0, tint: .08, light: zone === 8 ? .80 : 1})
      c.putImageData(px, 0, 0)
    }
    const entry = {id, img: toTexture(b)}
    if (crops.size >= 40) crops.delete(crops.keys().next().value)
    crops.set(id, entry)
    return entry
  }
  function draw(m, x, y) {
    if (!ready()) return false
    const a = sample(m), info = artIndex[m.species], z = info.skin || G.zone
    const u = side(m), age = now - m.died, mode = m.hurt > now ? (m.hurt - now > .04 ? 2 : 1) :
      m.freeze > now || m.slow > now ? 3 : 0
    const how = m.dead ? endOf(m, info.gait, info.frame) : ''
    const broken = how === 'buz' || how === 'kir'
    const local = broken ? {...a, row: 0, strip: cells.death[0]} : a
    const part = mode || broken || how === 'yan' || z !== home ? crop(local, z) : null
    ctx.save()
    if (m.dead) ctx.globalAlpha *= clamp(linger - age, 0, .6) / .6
    if (broken) {
      const ice = how === 'buz' ? contactFrame(part.img, part.id, 3) : part.img
      shatter(ice, x, y - u * pivot, u, 1, age, m, how)
      ctx.restore()
      return true
    }
    lean(ctx, m, a, x, y, a.w * T / N)
    // drawUnit already applies recoil. The GLB carries the entire lunge and fall.
    if (part) {
      ctx.drawImage(mode ? contactFrame(part.img, part.id, mode) : part.img, x - u / 2, y - u * pivot, u, u)
    } else {
      const k = u / tile, put = q => { const [sx, sy, w, h, dx, dy] = rect(q); ctx.drawImage(canliKes(prefix + '_' + q.key, sx, sy, w, h), x - u / 2 + dx * k, y - u * pivot + dy * k, w * k, h * k) }
      put(a)
    }
    if (how === 'yan') {
      ctx.globalAlpha *= clamp(age * 2.6, 0, .92)
      ctx.drawImage(contactFrame(part.img, part.id, 4), x - u / 2, y - u * pivot, u, u)
    }
    ctx.restore()
    const sz = m.size
    if (how === 'yan') {
      const k = clamp(age * 5, 0, 1) * clamp((1.7 - age) * 1.6, 0, 1)
      for (let i = 0; i < 5; i++) flameTongue(x + (i - 2) * 22 * sz, y + (i % 2 ? 7 : -5) * sz, (44 + 12 * sin(i * 4)) * sz * k, 8 * sz, i, .92)
    } else if (how === 'simsek' && age < .7) {
      for (let i = 0; i < 3; i++) lightningPath(x - 44 * sz + i * 30 * sz, y - 8 - i * 9, x - 8 * sz + i * 28 * sz, y - 46 * sz * (1 - age / .7), i, .45 * (1 - age / .7))
    }
    const rate = (now - m.hit) / .34
    if (a.key === 'attack' && !m.pending && m.hit > 0 && m.len && rate >= 0 && rate < .6 &&
      !(m.dead || m.freeze > now || m.stun > now)) slashMark(m, x, y, a.d * PI / 4, rate, info.gait, sz)
    return true
  }
  const api = {enabled: true, linger, names: () => [shade, ...ids.map(k => prefix + '_' + k)], ready, optional, sample, draw, shadow, side}
  return (canliTurler[species] = api)
}
const Araneus = canliYaratik(CANLI.ara)
for (const k in CANLI) if (k !== 'ara') canliYaratik(CANLI[k])

// Resimleri büyük olduğu için yalnız yakındaki türlerinki bellekte durur: yaklaşınca yüklenir, uzaklaşınca bırakılır.
let canliSaat = 0
// Çözme işi arka planda yapılır, oyun donmaz.
const canliAc = names => Promise.all(names.map(async n => {
  if (images[n]) return [n, images[n]]
  try { return [n, await createImageBitmap(await (await fetch(DATA[n])).blob())] } catch { return [n, await openImage(n, DATA[n]).catch(() => null)] }
}))
const canliDurum = {}
function canliBakim() {
  const t = performance.now()
  if (t < canliSaat) return
  canliSaat = t + 400
  for (const k in canliTurler) {
    let near = Infinity
    for (const m of monsters) if (m.species === k) near = min(near, dst(m, G))
    const names = canliTurler[k].names()
    if (near < 4200 && !canliDurum[k]) {
      canliDurum[k] = 'geliyor'
      canliAc(names).then(L => { for (const [n, im] of L) if (im) images[n] = im; canliDurum[k] = 'hazir' })
    } else if (near > 6200 && canliDurum[k] === 'hazir') {
      for (const n of names) { images[n]?.close?.(); delete images[n] }
      for (const [id, t] of canliParca) if (names.includes(id.split('|')[0])) { t.close?.(); canliParca.delete(id) }
      canliDurum[k] = ''
    }
  }
}

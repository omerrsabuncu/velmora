// 3B modelden çizilmiş, 8 yönlü canlı yaratıklar. Yalnız görüntüdür: hasar, hız, süre, ganimet ve ağ mesajlarına dokunmaz.
// Yeni yaratık eklemek: art/<ön ad>_{idle,walk,attack,<özel>,death,shade}.webp + canli/<ön ad>.json (atlas ve ayarlar). Başka kod gerekmez.
// Ayarlar: species, zone (renklerin hazırlandığı bölge), gait (yürüyüş ritmi), stride (bir adımın metre boyu), world (karenin metre boyu),
// special (özel saldırının türü), cells (klip: [gölge atlasındaki ilk satır, kare sayısı]), sheets.
const canliTurler = {}
const canliIste = n => Object.values(canliTurler).some(a => a.optional(n))
function canliYaratik({prefix, species, zone: home, gait, stride, world, special, cells, sheets}) {
  const ids = Object.keys(cells)
  const tile = 288, small = 56, pivot = 0.5 + 0.26 / world, shade = prefix + '_shade'
  const total = ids.reduce((n, k) => max(n, cells[k][0] + cells[k][1]), 0)
  const rect = a => sheets[a.key].coords[a.row * 8 + a.d]
  const memory = new WeakMap(), crops = new Map()
  const optional = n => n === shade || ids.some(k => prefix + '_' + k === n)
  const exists = (im, w, h) => im && im.width === w && im.height === h
  function ready() {
    return api.enabled && exists(images[shade], 16 * small, total * small) &&
      ids.every(k => exists(images[prefix + '_' + k], sheets[k].w, sheets[k].h))
  }
  // Bir adım, oyunun yürüyüş ritminin bir turuna denk gelir: ayak kaymaz.
  const side = m => world * (130 / (cadence[gait] * stride)) * m.size
  const cycle = (v, n) => floor((v - floor(v)) * n)
  function sample(m) {
    let state = memory.get(m)
    if (!state || m.home !== state.home || (state.dead && !m.dead) || state.time > now) {
      state = {home: m.home}
      memory.set(m, state)
    }
    let d = (round(m.d || 0) % 8 + 8) % 8
    let key = 'idle', row = cycle(now / 2 + m.seed, cells.idle[1])
    const hold = !m.dead && (m.freeze > now || m.stun > now)
    const pending = m.pending
    if (m.dead) {
      key = 'death'
      row = clamp(floor((now - (m.died ?? now)) * 25 + 1e-6), 0, 10)
      state.wind = null
    } else if (hold) {
      if (!pending) state.wind = null
      if (state.last && (pending || state.last.key === 'idle' || state.last.key === 'walk')) {
        key = state.last.key; row = state.last.row; d = state.last.d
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
    state.last = {key, d, row, strip: cells[key][0] + row}
    return state.last
  }
  function shadow(c, m, contact) {
    if (!ready()) return false
    const a = sample(m), u = side(m)
    if (m.dead) {
      if (contact) return true
      const age = now - m.died
      c.globalAlpha *= clamp(1.7 - age * .85, 0, 1)
      if (m.lastEl === 2) c.globalAlpha *= clamp(1 - age / .4, 0, 1)
    }
    c.drawImage(images[shade], (a.d + (contact ? 8 : 0)) * small, a.strip * small, small, small,
      -u / 2, -u * pivot, u, u)
    return true
  }
  // Default habitat is already graded by S13's dressBeast at bake time.
  // Crops are needed only for status effects or a different zone.
  function crop(a, zone) {
    const id = prefix + '/' + zone + '/' + a.strip + '/' + a.d
    if (crops.has(id)) return crops.get(id)
    const b = document.createElement('canvas')
    b.width = b.height = tile
    const c = b.getContext('2d', {willReadFrequently: zone !== home})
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
    if (m.dead) ctx.globalAlpha *= clamp(2.1 - age, 0, .6) / .6
    if (broken) {
      const ice = how === 'buz' ? contactFrame(part.img, part.id, 3) : part.img
      shatter(ice, x, y - u * pivot, u, 1, age, m, how)
      ctx.restore()
      return true
    }
    // drawUnit already applies recoil. The GLB carries the entire lunge and fall.
    if (part) {
      ctx.drawImage(mode ? contactFrame(part.img, part.id, mode) : part.img, x - u / 2, y - u * pivot, u, u)
    } else {
      const [sx, sy, w, h, dx, dy] = rect(a), k = u / tile
      ctx.drawImage(images[prefix + '_' + a.key], sx, sy, w, h, x - u / 2 + dx * k, y - u * pivot + dy * k, w * k, h * k)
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
  const api = {enabled: true, ready, optional, sample, draw, shadow, side}
  return (canliTurler[species] = api)
}
const Araneus = canliYaratik(CANLI.ara)

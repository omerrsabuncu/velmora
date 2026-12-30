// Flame dalının özel büyüleri: Tutuşturma (28), Ejder Nefesi (30), Alev Duvarı (29), Lav Kırığı (10), Alev Sütunu (11).
// Kurallar üstte, çizim altta. Hasar yalnız burada ve magic.js launch içinde verilir; çizim hasar üretmez.
const FLAME = {
  ignite: { first: 0.4, ticks: 5 }, // ilk vuruşun payı, sonra saniyede bir yanma
  breath: { max: 4, tick: 0.4, turn: 7, half: 0.42, mana: 9, rest: 5.5, move: 0.7 },
  wall: { life: 6, tick: 0.5, half: 195 },
  rift: { speed: 1100, wide: 80, life: 2.1 },
  pillar: { burst: 0.5, bonus: 1.35 }, // yanan mobda sütun büyür ve 1,35 kat vurur
}
// Temel atışlar Flame'de 10. seviyenin gücünde kalır; sonrasında yerlerini dal büyüleri alır.
const tempo = (l) => 26 + 5.2 * l + 0.009 * l * l
const fading = (i) => [0, 1, 2].includes(i) && G.main === 1 && G.level > 10
const fadeOf = (i) => (fading(i) ? tempo(10) / tempo(G.level) : 1)
const along = (o, a, q) => {
  const dx = q.x - o.x, dy = (q.y - o.y) / ratio
  return { far: dx * cos(a) + dy * sin(a), side: abs(dy * cos(a) - dx * sin(a)) }
}
let hitBy = null // küçük yanma vuruşunun büyüsü; yalnız Deneme alanındaki hasar ölçümü okur
const later = (delay, run) => due.push({ at: now + delay, run })

// launch içinden çağrılır. strike(q, pay) hasarı ve Kor Yüreği yanmasını uygular.
function flameCast(i, m, from, a, strike) {
  const s = spells[i], origin = pos(G.x, G.y)
  if (i === 8) {
    // Delmez: hattaki ilk mobda durur.
    const hit = foes().filter((q) => !q.dead).map((q) => ({ q, ...along(origin, a, q) }))
      .filter((v) => v.far >= -10 && v.far <= s.range + 18 && v.side <= 34 + v.q.size * 27).sort((u, v) => u.far - v.far)[0]
    const far = hit ? max(20, hit.far) : s.range, q = hit?.q, to = q ? { x: q.x, y: q.y, size: q.size } : { ...stepAt(origin, a, far), size: 0 }, time = clamp(far / 1250, 0.05, 0.55)
    effect('missile', from, s.c, time, 19, { to, kind: i })
    if (q) later(time, () => {
      if (q.dead) return
      strike(q, 1)
      effect('impact', q, s.c, 0.62, 88 * q.size, { i, a, own: true }); burst(q, s.c, 16, 130, 30); spellSound(i, true)
    })
    return true
  }
  if (i === 28) {
    const { first, ticks } = FLAME.ignite, mark = (m.ignite = { end: now + ticks + 0.1 })
    effect('impact', m, s.c, 0.7, 70, { i }); burst(m, s.c, 18, 120, 34); spellSound(i, true)
    strike(m, first)
    for (let k = 1; k <= ticks; k++) later(k, () => {
      if (m.dead || m.ignite !== mark) return
      strike(m, (1 - first) / ticks, true)
      effect('impact', m, s.c, 0.5, 46, { i, lvl: 1 })
    })
    return true
  }
  if (i === 29) {
    const { life, tick, half } = FLAME.wall, n = round(life / tick), way = a + PI / 2, mid = pos(m.x, m.y)
    effect('alan', mid, s.c, life + 0.7, half, { i, a: way })
    spellSound(i, true)
    for (let k = 0; k < n; k++) later(0.2 + k * tick, () => {
      const hits = foes().filter((q) => { if (q.dead) return false; const v = along(mid, way, q); return abs(v.far) <= half + 14 && v.side <= 34 + q.size * 24 })
      for (const q of hits) strike(q, spread(1, hits.length) / n, true)
      if (k % 3 === 2) spellSound(i, true)
    })
    return true
  }
  if (i === 10) {
    const { speed, wide, life } = FLAME.rift
    effect('alan', origin, s.c, life, s.range, { i, a })
    effect('quake', stepAt(origin, a, 34), '#ff8b3a', 0.36, 74)
    spellSound(i, true)
    const hits = foes().filter((q) => { if (q.dead) return false; const v = along(origin, a, q); return v.far >= -24 && v.far <= s.range + 20 && v.side <= wide + q.size * 22 })
    const share = spread(1, hits.length)
    for (const q of hits) later(clamp(along(origin, a, q).far, 0, s.range) / speed + 0.06, () => { if (!q.dead) { strike(q, share); burst(q, s.c, 14, 150, 24) } })
    return true
  }
  if (i === 11) {
    const big = m.ignite?.end > now, f = big ? FLAME.pillar.bonus : 1, { burst: part } = FLAME.pillar
    effect('alan', m, s.c, 1.7, big ? 104 : 70, { i, on: m, lvl: big ? 1 : 0 })
    later(0.16, () => {
      if (m.dead) return
      strike(m, f * part); burst(m, s.c, big ? 40 : 24, 210, 40); spellSound(i, true)
      if (big) floating(m, 'Alevlendi', '#fff0b0', creatureHeight(m) + 62)
    })
    for (let k = 1; k <= 4; k++) later(0.16 + k * 0.25, () => { if (!m.dead) strike(m, (f * (1 - part)) / 4, true) })
    return true
  }
  return false
}

// ---- Ejder Nefesi: tuş basılı kaldıkça alev, imlece doğru.
let breath = null, lastBreath = null, heldBreath = null
const breathAim = () => (breath?.point ? ang(G, breath.point) : cursorGround() && dst(G, cursorGround()) > 24 ? ang(G, cursorGround()) : null)
function startBreath(point, strike) {
  const a = (point ? ang(G, point) : null) ?? (G.d * PI) / 4
  breath = { start: now, a, next: now + 0.08, tell: 0, sound: 0, point, strike, trail: [[now, a]] }
}
function stopBreath() {
  heldBreath = null
  if (!breath) return
  const used = clamp((now - breath.start) / FLAME.breath.max, 0, 1)
  breath.end = now
  lastBreath = breath
  breath = null
  cd[30] = now + 1.5 + (FLAME.breath.rest - 1.5) * used
  locks = max(locks, now + 0.12)
}
function breathStep(dt) {
  if (!breath) return
  const { max: most, tick, turn, half, mana } = FLAME.breath, s = spells[30], age = now - breath.start
  if (gameOver || !G.zone || stunned > now || age >= most || (!breath.point && !heldBreath && age > 0.35)) return stopBreath()
  if (G.mp < mana * dt) { toast('Mana bitti.', 0.8); return stopBreath() }
  G.mp -= mana * dt
  const want = breathAim()
  if (want != null) {
    const gap = atan2(sin(want - breath.a), cos(want - breath.a))
    breath.a += clamp(gap, -turn * dt, turn * dt)
  }
  G.d = dir(breath.a)
  rest = false
  combatUntil = max(combatUntil, now + 0.5)
  breath.trail.push([now, breath.a])
  if (breath.trail.length > 60) breath.trail.shift()
  if (now >= breath.tell) { breath.tell = now + 0.15; effect('nefes', G, s.c, 0.3, s.range, { i: 30, a: breath.a, own: true }) }
  if (now >= breath.sound) { breath.sound = now + 0.42; spellSound(30, true) }
  if (now < breath.next) return
  breath.next += tick
  const hits = foes().filter((q) => {
    if (q.dead) return false
    const v = along(G, breath.a, q)
    return v.far >= -10 && v.far <= s.range + 16 && v.side <= 26 + v.far * Math.tan(half) + q.size * 20
  })
  for (const q of hits) breath.strike(q, (spread(1, hits.length) * (1 - (0.33 * clamp(along(G, breath.a, q).far, 0, s.range)) / s.range)) / round(most / tick), true)
}

// ---- Çizim. Yerden yükselen her alev kendi derinliğinde çizilir; mobların arkasında ve önünde doğru durur.
const jag = (k) => sin(k * 127.1) * 0.5 + sin(k * 311.7) * 0.5
function flameUnits() {
  const out = [], rich = G.opts.quality > 0
  const add = (x, y, draw) => out.push({ kind: 'alev', x, y, draw })
  spearUnits(add)
  for (const z of effects) {
    if (z.type === 'nefes') { if (!z.own) puffs(add, { x: z.x, y: z.y }, () => z.a, z.t - 1, null, sin(PI * clamp((now - z.t) / z.life, 0, 1)), z.r); continue }
    if (z.type !== 'alan' || !inView(z, 700)) continue
    const t = now - z.t, left = z.life - t
    if (z.i === 29) {
      const n = rich ? 21 : 13, die = clamp(left / 0.7, 0, 1)
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1), grow = clamp((t - u * 0.4) * 5, 0, 1) * die
        if (grow <= 0.03) continue
        const o = stepAt(z, z.a, (u * 2 - 1) * z.r + jag(k) * 7), steep = abs(sin(z.a)), y = o.y + jag(k + 40) * 11, h = (104 + 34 * jag(k + 9) + 13 * sin(now * 6 + k * 2.1)) * grow
        // Dikine duran duvar da kalın görünsün: alevler iki yana dağılır.
        add(o.x + (k % 2 ? 1 : -1) * 21 * steep, y, () => { flameTongue(0, 6, h, 17, k + 0.37 * k, 0.96); if (rich) flameTongue(jag(k + 3) * (12 + 26 * steep), 9, h * 0.6, 13, k * 3 + 1, 0.9) })
      }
    } else if (z.i === 10) {
      const n = rich ? 13 : 9
      for (let k = 0; k <= n; k++) {
        const d = 46 + (k / n) * (z.r - 46), age = t - d / FLAME.rift.speed
        if (age < 0 || age > 0.8) continue
        const o = stepAt(z, z.a, d), side = jag(k + 5) * 34, x = o.x - sin(z.a) * side, y = o.y + cos(z.a) * side * ratio, q = age / 0.8, up = sin(PI * min(1, q * 1.15)) ** 0.7
        add(x, y, () => {
          if (k % 2 === 0) blast(0, -22, 50, q * 1.1, k, 0.95)
          flameTongue(-14, 4, 150 * up, 18, k, 1); flameTongue(17, 8, 108 * up, 14, k * 2 + 1, 0.95)
          for (let j = 0; j < 3; j++) boulder(jag(k * 3 + j) * 70 * q, -(110 + 60 * jag(j + k)) * 4 * q * (1 - q), 5 + 3 * abs(jag(j + 2 * k)), q * 8 + j, clamp((1 - q) * 3, 0, 1))
        })
      }
    } else if (z.i === 11) {
      if (z.on && !z.on.dead) { z.x = z.on.x; z.y = z.on.y }
      const up = clamp((t - 0.1) * 6, 0, 1), die = clamp(left / 0.45, 0, 1), big = !!z.lvl, R = z.r, H = (big ? 390 : 285) * up
      if (up <= 0) continue
      for (const half of [-1, 1]) add(z.x, z.y + half * 3, () => {
        const n = rich ? 30 : 18
        for (let k = 0; k < n; k++) {
          const l = ((k / n + now * 0.9) % 1), a = now * 5.5 + k * 2.4, sd = sin(a)
          if (sd * half < 0) continue
          const d = R * (0.5 + 0.2 * sin(l * 9 + now * 4)) * (1 - 0.25 * l), h = (74 + 60 * (1 - l)) * (big ? 1.2 : 1) * die
          ctx.save(); ctx.translate(cos(a) * d, sd * d * 0.36 - l * H); ctx.rotate(-cos(a) * 0.28)
          flameTongue(0, 0, h, 17, k, (1 - l * 0.55) * die); ctx.restore()
        }
        if (half > 0) {
          blast(0, -30, R * 1.15, clamp(t * 1.25 - 0.1, 0, 0.99), 1, die)
          for (let k = 0; k < 7; k++) glow(0, -H * (0.06 + k * 0.13), R * (big ? 0.95 : 0.72) * (1 - k * 0.075), k < 4 && big ? '#fff0c0' : '#ffb04a', (big ? 0.5 : 0.36) * die)
          if (big) flash(0, -40, 150 * (1 - clamp(t - 0.1, 0, 1)), '#fff0c0', 1 - clamp((t - 0.1) * 2, 0, 1))
        } else for (let k = 0; k < 7; k++) { const a = (k * T) / 7 + 0.3; if (sin(a) < 0.2) flameTongue(cos(a) * R, sin(a) * R * ratio, 62 * up * die, 12, k, die) }
      })
      add(z.x, z.y + 24, () => { for (let k = 0; k < 6; k++) { const a = (k * T) / 6 + 0.2; if (sin(a) >= -0.1) flameTongue(cos(a) * R, sin(a) * R * ratio - 24, 56 * up * die, 12, k + 9, die) } })
    }
  }
  for (const b of [breath, lastBreath]) if (b && (!b.end || now < b.end + 0.55)) puffs(add, G, (at) => { const l = b.trail; let v = l[0]; for (const e of l) { if (e[0] > at) break; v = e } return v[1] }, b.start, b.end, 1, spells[30].range)
  return out
}
// Alev bulutları asanın ucundan çıkar, ilerledikçe büyüyüp yere iner. Her bulut çıktığı andaki yönü korur; dönünce alev savrulur.
function puffs(add, o, turn, from, to, alpha, range) {
  const life = 0.52, n = G.opts.quality > 0 ? 30 : 18, tip = o === G ? orbAt(G.d, 27, true) : pos(o.x, o.y - 62)
  const dx = tip.x - o.x, up = o.y - tip.y
  for (let k = 0; k < n; k++) {
    const u = (now / life + k / n + jag(k) * 0.02) % 1, born = now - u * life
    if (born < from || (to && born > to)) continue
    const a = turn(born) + jag(k + floor(now / life + k / n) * 7) * 0.34, d = 34 + (range - 24) * u ** 0.86, g = stepAt(o, a, d), mix = clamp(u * 1.7, 0, 1)
    const x = o.x + dx + (g.x - o.x - dx) * mix, h = up * (1 - mix) + 26 * mix, r = 15 + 66 * u, y = o.y + (g.y - o.y) * clamp(u * 1.3, 0, 1)
    add(x, y + (sin(a) > 0.25 ? 6 : 0), () => {
      if (u > 0.55 && k % 3 === 0) mist(0, -h - 26, r * 0.8, u * 0.8, '#4c3a34', k, 0.4 * alpha)
      blast(0, -h, r, 0.13 + u * 0.56, k, alpha * 0.92)
      if (u < 0.5) glow(0, -h, r * 1.5, '#ff7a22', 0.3 * alpha)
    })
  }
}
// Yerdeki yanık, kor ve yarıklar: mobların altında kalır.
function flameGround() {
  spearGround()
  for (const z of effects) {
    if (z.type !== 'alan' || !inView(z, 700)) continue
    const t = now - z.t, left = z.life - t
    ctx.save()
    if (z.i === 29) {
      const show = clamp(t * 4, 0, 1) * clamp(left / 0.7, 0, 1)
      for (let k = 0; k < 9; k++) {
        const o = stepAt(z, z.a, ((k / 8) * 2 - 1) * z.r)
        ctx.globalAlpha = 0.7 * show; ellipse(o.x, o.y, 48, 25, '#120805', true)
        ctx.globalAlpha = 1; solid(() => glow(o.x, o.y, 64, '#ff5a14', 0.5 * show), 1, 'lighter')
      }
    } else if (z.i === 10) {
      const front = min(z.r, t * FLAME.rift.speed), shut = clamp(left / 0.8, 0, 1), n = 15, hot = clamp(1.5 - t, 0, 1)
      const node = (k) => { const o = stepAt(z, z.a, min(front, (k / n) * z.r)), s = k ? jag(k) * 17 : 0; return [o.x - sin(z.a) * s, o.y + cos(z.a) * s * ratio] }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      const last = ceil((front / z.r) * n)
      for (const [w, c, al, mode] of [[58, '#0d0604', 0.55, 'source-over'], [34, '#1b0a05', 0.95, 'source-over'], [21, '#e23c08', 0.35 + 0.65 * hot, 'lighter'], [10, '#ffb13a', hot, 'lighter'], [4, '#fff3c0', hot, 'lighter']]) solid(() => {
        for (let k = 0; k < last; k++) { const [x, y] = node(k), [u, v] = node(k + 1), taper = (0.55 + 0.45 * sin((k / n) * PI)) * shut; line(x, y, u, v, c, max(0.5, w * taper)) }
        for (let k = 1; k < last; k += 2) for (const s of [-1, 1]) { const [x, y] = node(k), a = z.a + s * (0.8 + 0.3 * jag(k)), e = stepAt(pos(x, y), a, 46 + 26 * jag(k + s)); line(x, y, e.x, e.y, c, max(0.4, w * 0.36 * shut)) }
      }, al * min(1, shut * 1.6), mode)
    } else if (z.i === 11) {
      const show = clamp(t * 7, 0, 1) * clamp(left / 0.5, 0, 1), R = z.r * 1.25
      ctx.globalAlpha = 0.65 * show; ellipse(z.x, z.y, R, R * ratio, '#140805', true); ctx.globalAlpha = 1
      glyph(z.x, z.y, R * 1.12, '#ff6a26', show, now * 1.8)
      solid(() => glow(z.x, z.y, R * 1.6, '#ff6a1c', 0.6 * show), 1, 'lighter')
    }
    ctx.restore()
  }
}
// Gece karanlığını delen ve çevreyi aydınlatan ışıklar: [x, y, yarıçap]
function flameLights() {
  const out = []
  for (const z of effects) {
    if (z.type === 'nefes' && !z.own) { const p = stepAt(z, z.a, 190); out.push([p.x, p.y, 300]) }
    if (spearShot(z)) { const s = spearAt(z, clamp((now - z.t) / z.life, 0, 1)); out.push([s.x, s.y, 240]) }
    if (z.type !== 'alan') continue
    if (z.i === 29) for (const k of [-0.66, 0, 0.66]) { const p = stepAt(z, z.a, k * z.r); out.push([p.x, p.y - 30, 250]) }
    else if (z.i === 10) { const p = stepAt(z, z.a, min(z.r, (now - z.t) * FLAME.rift.speed) * 0.6); out.push([p.x, p.y, 330]) }
    else out.push([z.x, z.y - 90, z.lvl ? 480 : 360])
  }
  if (breath) for (const d of [110, 290]) { const p = stepAt(G, breath.a, d); out.push([p.x, p.y - 20, 260]) }
  return out
}

// ---- Alev Mızrağı (8): ChatGPT ile hazırlanan çizim ve sesler. Ölçüler alev_mizragi.json dosyasındandır; yalnız görüntüdür, hasar ve süre magic.js'tedir.
const SPEAR = {
  charge: { w: 132, h: 144, cols: 5, n: 20, ax: 66, ay: 78.231, W: 174, H: 188.5, a: 0.94, glow: 0.52 },
  flight: { w: 320, h: 156, cols: 4, n: 24, ax: 301.379, ay: 78, W: 398, H: 192.138, a: 1, glow: 0.28 },
  back: { w: 280, h: 236, cols: 4, n: 28, ax: 122.5, ay: 138.322, W: 432, H: 360, a: 1, glow: 0.47 },
  front: { w: 280, h: 236, cols: 4, n: 28, ax: 122.5, ay: 138.322, W: 432, H: 360, a: 0.87, glow: 0.4 },
}
const SPEARHIT = 0.75 // çarpma pakettekinden %25 küçük: mob ve can barı görünür kalsın
// p 0–1 ilerleme. Işık dokusu yarı çözünürlüktedir ve toplanarak çizilir.
function spearArt(name, p, scale, turn = 0, flip = 1, alpha = 1) {
  const s = SPEAR[name], img = images['alev_mizragi_' + name], light = images['alev_mizragi_' + name + '_light']
  if (!img || p < 0 || p >= 1) return
  const i = floor(p * s.n), x = (i % s.cols) * s.w, y = floor(i / s.cols) * s.h, W2 = s.W * scale, H2 = s.H * scale, X = (-s.ax * W2) / s.w, Y = (-s.ay * H2) / s.h
  ctx.save()
  ctx.rotate(turn)
  ctx.scale(flip, 1)
  // Kenardan yarım piksel içeri: komşu kareden renk taşmaz.
  solid(() => ctx.drawImage(img, x + 0.5, y + 0.5, s.w - 1, s.h - 1, X, Y, W2, H2), s.a * alpha)
  if (light) solid(() => ctx.drawImage(light, x / 2 + 0.5, y / 2 + 0.5, s.w / 2 - 1, s.h / 2 - 1, X, Y, W2, H2), s.a * s.glow * alpha, 'lighter')
  ctx.restore()
}
// Asanın ucunda toplanan ateş ve büyücünün üstüne vuran sıcak ışık (drawUnit içinden, ayak noktasına göre).
const warmth = document.createElement('canvas')
warmth.width = warmth.height = 240
function spearCharge(x, y, tip, sprite, idx) {
  const p = clamp((now - cast.t) / max(0.01, cast.end - cast.t), 0, 0.999), img = images[sprite], n = img.width / 10, w = warmth.getContext('2d')
  w.globalCompositeOperation = 'copy'
  w.drawImage(img, (idx % 10) * n, floor(idx / 10) * n, n, n, 0, 0, 240, 240)
  w.globalCompositeOperation = 'source-in'
  const u = tip.x - x + 120, v = tip.y - y + 184, g = w.createRadialGradient(u, v, 6, u, v, 128)
  g.addColorStop(0, '#ffb45a'); g.addColorStop(0.45, '#c2501eaa'); g.addColorStop(1, '#40100000')
  w.fillStyle = g
  w.fillRect(0, 0, 240, 240)
  solid(() => ctx.drawImage(warmth, x - 120, y - 184), 0.25 + 0.55 * p, 'lighter')
  ctx.save()
  ctx.translate(tip.x, tip.y)
  spearArt('charge', p, 0.7 + 0.23 * p)
  ctx.restore()
}
const spearShot = (z) => z.type === 'missile' && z.kind === 8
const spearHit = (z) => z.type === 'impact' && z.i === 8
// Uçuşun o anki yeri. y havadaki nokta, foot onun yerdeki izdüşümüdür.
function spearAt(z, q) {
  const ex = z.to.x, ey = z.to.y - (z.to.size || 1) * 42
  return { x: z.x + (ex - z.x) * q, y: z.y + (ey - z.y) * q, foot: z.y + 68 + (z.to.y - z.y - 68) * q, a: atan2((ey - z.y) * camera.pitch, ex - z.x), run: hypot(ex - z.x, ey - z.y) * q }
}
function spearUnits(add) {
  for (const z of effects) {
    if (spearShot(z)) {
      const q = clamp((now - z.t) / z.life, 0, 0.999), s = spearAt(z, q), e = clamp(q / 0.265, 0, 1), grow = 0.33 + 0.67 * e * e * (3 - 2 * e)
      // Yakın hedefte mızrağın kuyruğu büyücünün arkasına taşmaz.
      const scale = min(grow, max(0.3, (s.run + 70) / 375)), lift = (s.y - s.foot) * camera.pitch
      add(s.x, s.foot, () => {
        const n = G.opts.quality > 0 ? 16 : 8
        for (let k = 0; k < n; k++) {
          // Geride kalan korlar: uçuşun geçtiği yerde asılı kalıp düşer.
          const back = ((k * 0.618) % 1) * 0.42, born = q - back
          if (born < 0) continue
          const o = spearAt(z, born), age = back / 0.42, px = o.x - s.x + jag(k) * 20, py = (o.y - s.y) * camera.pitch + lift + jag(k + 7) * 14 + 40 * age * age
          solid(() => { ctx.fillStyle = k % 3 ? '#ff8a2a' : '#ffd98a'; const r = 3.4 * (1 - age); ctx.fillRect(px - r / 2, py - r / 2, r, r) }, 1 - age, 'lighter')
        }
        ctx.translate(0, lift)
        spearArt('flight', ((now - z.t) / 0.49) % 1, scale, s.a)
      })
    } else if (spearHit(z)) {
      if (!z.seen) {
        z.seen = true
        // Diğer oyuncuların atışında da yanık izi ve darbe tepkisi: ek ağ verisi gerekmez, çarpma olayından çıkar.
        if (!z.own) {
          marks.push({ x: z.x, y: z.y, t: now, el: 1, c: z.c, sz: clamp(z.r / 88, 0.7, 1.6), life: 1.55, seed: z.x % 7 })
          const m = monsters.filter((m) => !m.dead && dst(m, z) < 70).sort((a, b) => dst(a, z) - dst(b, z))[0]
          if (m) { m.recoil = { t: now, dx: cos(z.a || 0) * 14, dy: sin(z.a || 0) * 9 }; m.hurt = now + 0.085 }
        }
      }
      const q = (now - z.t) / z.life, size = clamp(z.r / 88, 0.8, 1.7), y = -42 * size, scale = SPEARHIT * (0.72 + 0.28 * size), a = z.a || 0, left = cos(a) < 0
      add(z.x, z.y - 3, () => { ctx.translate(0, y + 3); spearArt('back', q, 1.12 * scale, 0, left ? -1 : 1) })
      add(z.x, z.y + 3, () => {
        ctx.save(); ctx.translate(0, y - 3); spearArt('front', q, 1.04 * scale, atan2(sin(a) * ratio, cos(a))); ctx.restore()
        // Saçılan kıvılcımlar yere değip bir kez seker.
        const t = now - z.t, n = G.opts.quality > 0 ? 24 : 12, fly = 0.34, fade2 = clamp((1 - q) * 2.4, 0, 1)
        for (let k = 0; k < n; k++) {
          const w = a + jag(k) * 1.9, v = 150 + 190 * abs(jag(k + 11)), rise = 210 + 130 * jag(k + 23), h0 = -y
          let h = h0 + rise * t - 820 * t * t
          if (h < 0) { const land = (rise + sqrt(rise * rise + 4 * 820 * h0)) / 1640, b = t - land; h = max(0, 95 * b - 820 * b * b) }
          const px = cos(w) * v * t * (1 - 0.35 * t), py = sin(w) * v * t * ratio * (1 - 0.35 * t) - h
          solid(() => line(px, py, px - cos(w) * 9, py + (t < fly ? 5 : 1), k % 4 ? '#ff9a3c' : '#fff0b8', 2.2 * fade2), fade2, 'lighter')
        }
      })
    }
  }
}
// Zemine vuran, mızrakla birlikte kayan ışık
function spearGround() {
  for (const z of effects) if (spearShot(z)) {
    const s = spearAt(z, clamp((now - z.t) / z.life, 0, 1)), flick = 0.9 + 0.1 * sin(now * 43)
    ctx.save(); ctx.translate(s.x - cos(s.a) * 60, s.foot); ctx.scale(1.35, 0.6)
    solid(() => glow(0, 0, 150 * flick, '#ff6a1e', 0.5), 1, 'lighter')
    ctx.restore()
  }
}
const spearSound = (part, vol, delay = 0, len = 2.4) => playFX('alev_mizragi_' + part, 1, vol, delay, 0, len)
function prepSound(i) {
  if (i !== 8 || !spearSound('charge', 0.4, 0, castTime(8) + 0.12)) tone('wind')
}

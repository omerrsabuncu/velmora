// Büyü görünümü. Dokular terrain/fx.py ile üretilir (art/fxfire.webp, art/fxcold.webp); kare yerleri oradakiyle aynıdır.
// Alev, buz, sis ve şimşek dünyayla aynı resim tarzındadır. fxPass: 1 yaratığın arkası, 2 önü, 0 hepsi.
let fxPass = 0
const hiddenHalf = (y) => (fxPass === 1 && y > 0) || (fxPass === 2 && y <= 0)
const tints = new Map()
// Beyaz dokuyu (sis, halka, rün, parıltı, iz) büyünün rengine boyar.
const whites = { mist: [0, 0, 1408, 256], wave: [1280, 256, 256, 256], star: [1088, 256, 176, 176], rune: [768, 512, 512, 512], slash: [576, 304, 384, 128] }
function tinted(name, c) {
  const key = name + c
  let t = tints.get(key)
  if (!t) {
    const [x, y, w, h] = whites[name], k = name === 'mist' ? 0.75 : 1
    t = document.createElement('canvas')
    t.width = w * k; t.height = h * k
    const g = t.getContext('2d')
    g.drawImage(images.fxcold, x, y, w, h, 0, 0, w * k, h * k)
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = c
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(images.fxcold, x, y, w, h, 0, 0, w * k, h * k)
    t = toTexture(t)
    if (tints.size > 40) tints.delete(tints.keys().next().value)
    tints.set(key, t)
  }
  return t
}
function solid(run, a = 1, mode = 'source-over') {
  const g = ctx.globalAlpha, o = ctx.globalCompositeOperation
  ctx.globalAlpha = g * clamp(a, 0, 1)
  ctx.globalCompositeOperation = mode
  run()
  ctx.globalAlpha = g
  ctx.globalCompositeOperation = o
}
function flameTongue(x, y, h, w, k = 0, a = 1) {
  if (h < 5 || hiddenHalf(y)) return
  const n = (floor(now * 21) + abs(floor(k * 5))) % 16, H = h * 1.5, B = max(w * 4.4, H * 0.6)
  solid(() => ctx.drawImage(images.fxfire, n * 96, (abs(floor(k)) % 2) * 144, 96, 144, x - B / 2, y - H * 0.95, B, H), a)
}
function blast(x, y, r, q, k = 0, a = 1) {
  if (q < 0 || q >= 1) return
  const n = floor(q * 18), s = r * 2.7
  solid(() => ctx.drawImage(images.fxfire, (n % 9) * 170, 288 + (k % 2) * 340 + floor(n / 9) * 170, 170, 170, x - s / 2, y - s * 0.6, s, s), a)
}
function mist(x, y, r, q, c, k = 0, a = 0.8, flat = 0.8) {
  if (q < 0 || q >= 1 || hiddenHalf(y)) return
  const s = r * 2.6
  solid(() => ctx.drawImage(tinted('mist', c), floor(q * 11) * 96, (abs(floor(k)) % 2) * 96, 96, 96, x - s / 2, y - s * flat * 0.62, s, s * flat), a)
}
function wave(r, c, a = 1, y = 0) {
  if (fxPass === 2 || r < 2) return
  const s = r * 2.3
  solid(() => ctx.drawImage(tinted('wave', c), -s / 2, y - (s * ratio) / 2, s, s * ratio), a, 'lighter')
}
function flash(x, y, r, c, a = 1, turn = 0) {
  if (r < 2 || a <= 0) return
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  solid(() => { ctx.drawImage(tinted('star', c), -r, -r, 2 * r, 2 * r); ctx.drawImage(tinted('star', '#ffffff'), -r * 0.6, -r * 0.6, 1.2 * r, 1.2 * r) }, a, 'lighter')
  ctx.restore()
}
function shardAt(x, y, s, turn, k, a = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  solid(() => ctx.drawImage(images.fxcold, 576 + (abs(floor(k)) % 8) * 48, 256, 48, 48, -s, -s, 2 * s, 2 * s), a)
  ctx.restore()
}
function boulder(x, y, s, turn, a = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  solid(() => ctx.drawImage(images.fxcold, 960, 304, 128, 128, -s, -s, 2 * s, 2 * s), a)
  ctx.restore()
}
// Buz kristali: tabanı (x,y), boyu h, tepesi dx kadar yana yatar.
function crystal(x, y, dx, h, w, c, lit, k) {
  if (hiddenHalf(y) || h < 3) return
  const n = abs(floor(k ?? x * 0.37 + y * 0.11)) % 6, B = max(w * 4.6, h * 0.5)
  ctx.save()
  ctx.translate(x, y)
  ctx.transform(1, 0, -clamp(dx / h, -1.1, 1.1), 1, 0, 0)
  solid(() => ctx.drawImage(images.fxcold, n * 96, 256, 96, 176, -B / 2, -h * 1.06, B, h * 1.1))
  ctx.restore()
}
// Kıvılcımlar: merkezden savrulup yükselir.
function embers(n, r, h, q, c, seed = 0) {
  if (fxPass === 1) return
  if (!G.opts.quality) n = ceil(n * 0.6)
  for (let j = 0; j < n; j++) {
    const a = j * 2.4 + seed, d = r * (0.25 + 0.75 * ((j * 0.618) % 1)) * (1 - (1 - q) ** 2), v = h * (0.4 + 0.6 * ((j * 0.37) % 1)), x = cos(a) * d, y = sin(a) * d * ratio - v * 4 * q * (1 - q * 0.8), s = (1 - q) * (2 + (j % 3))
    line(x, y, x - cos(a) * 9 * (1 - q), y + 10 * (0.5 - q), c, s)
  }
}
function glyph(x, y, size, c, a, theta) {
  if (size < 3) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, 0.54)
  ctx.rotate(theta * 0.5)
  solid(() => ctx.drawImage(tinted('rune', c), -size * 1.03, -size * 1.03, size * 2.06, size * 2.06), a, 'lighter')
  ctx.restore()
}
function channel() {
  if (!cast || cast.i === 5) return
  let t = clamp((now - cast.t) / (cast.end - cast.t), 0, 1),
    s = spells[cast.i]
  let r = 56 + t * 34 + (s.lvl===35 ? 42 : 0)
  glow(G.x, G.y, r * 1.3, s.c, 0.16 + t * 0.2)
  glyph(G.x, G.y, r, s.c, 0.45 + t * 0.45, -now * 1.6)
  spellCharge(s, t, r)
  if (s.rad) {
    const p = s.range ? cast.to : G
    if (p) glyph(p.x, p.y, s.rad * (0.83 + 0.17 * t), s.c, 0.14 + t * 0.3, now * 0.8)
  }
}
function mysticAura(x, y, tip, c) {
  let q = clamp((now - cast.t) / (cast.end - cast.t), 0, 1)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let j = 0; j < 14; j++) {
    let a = now * 5 + j * 2.39,
      f = (q + j * 0.141) % 1
    let u = x + cos(a) * 58,
      v = y + sin(a) * 27
    let b = sin(PI * f)
    glow(u + (tip.x - u) * f, v + (tip.y - v) * f - b * 32, 3 + 5 * b, c, 0.85)
  }
  flash(tip.x, tip.y, 16 + q * 34, c, 0.5 + q * 0.5, now * 1.4)
  ctx.restore()
}
function statusLight(o, x, y, sz) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  if (o === G && shield > 0 && guardEnd > now) {
    let g = ctx.createRadialGradient(x, y - 65, 38, x, y - 65, 84)
    g.addColorStop(0, '#3971c609')
    g.addColorStop(0.82, '#3a89fe35')
    g.addColorStop(1, '#9ce7ffaa')
    ellipse(x, y - 65, 72, 84, g, true)
    ellipse(x, y - 65, 72, 84, '#92e0ffd6', false, 2)
    for (let i = 0; i < 4; i++) {
      let a = i * 1.571 + now * 1.1
      glow(x + sin(a) * 71, y - 65 + cos(a) * 82, 15, '#6acdff', 0.77)
    }
  }
  if (o.fire > now) {
    const f = clamp((o.fire - now) * 2, 0, 1)
    for (let i = 0; i < 4; i++) flameTongue(x + (i - 1.5) * 21 * sz, y + (i % 2 ? 6 : -4) * sz, (38 + 12 * sin(i * 3 + now * 5)) * sz * f, 7 * sz, i, 0.88)
  }
  if (o.stun > now)
    for (let i = 0; i < 3; i++) {
      const a = now * 2.6 + i * 2.1, b = a + 1.7
      lightningPath(x + cos(a) * 36 * sz, y - 92 * sz + sin(a) * 13, x + cos(b) * 36 * sz, y - 92 * sz + sin(b) * 13, i, 0.4)
    }
  ctx.restore()
}
function streak(z, q) {
  let { x, y, r, c, kind } = z,
    el = spells[kind].el
  let vx = z.to.x - x,
    vy = z.to.y - z.to.size * 42 - y
  let lift = kind === 0 ? 57 : kind === 12 ? 102 : 0
  const at = (t) => pos(x + vx * t, y + vy * t - lift * sin(PI * t)),
    { x: u, y: v } = at(q),
    angle = atan2(vy - lift * PI * cos(q * PI), vx)
  ctx.globalAlpha = 1
  // Kuyruk: ateşte duman ve kor, buzda ayaz, elektrikte kıvılcım bırakır.
  const len = hypot(vx, vy) || 1, count = G.opts.quality === 0 ? 5 : 9
  for (let i = count; i > 0; i--) {
    const back = (i * r * 1.5) / len, t = q - back
    if (t < 0) continue
    const p = at(t), l = i / count
    if (el === 1) { if (i > 2) mist(p.x, p.y - l * 14, r * (0.9 + l), 0.25 + l * 0.6, '#5c4a42', i, 0.38) }
    else if (el === 2) mist(p.x, p.y, r * (0.9 + l * 0.8), 0.2 + l * 0.7, '#bfe9ff', i, 0.6)
    glow(p.x, p.y, r * (1.7 - l), el === 1 ? '#ff6a14' : c, 0.4 * (1 - l))
    if (el < 2) { const s = sin(i * 7.7 + now * 20) * r * l; line(p.x + s, p.y + s * 0.7, p.x + s - cos(angle) * 9, p.y + s * 0.7 - sin(angle) * 9, el ? '#ffc05a' : '#fff0c4', 2 * (1 - l) + 0.6) }
  }
  ctx.translate(u, v)
  ctx.rotate(angle)
  glow(0, 0, r * 3.4, el === 1 ? '#ff6a1c' : c, 0.5)
  if (el === 2) {
    const h = max(46, r * 4.4)
    solid(() => { ctx.rotate(PI / 2); ctx.drawImage(images.fxcold, 0, 256, 96, 176, -h * 0.27, -h * 0.55, h * 0.54, h) })
    flash(0, -h * 0.5, r * 1.6, c, 0.8, now * 5)
  } else if (el === 1) {
    const n = floor(now * 20) % 12, L = r * (kind === 13 ? 7.6 : kind === 8 ? 9 : 7.4), W2 = L * (kind === 8 ? 0.34 : 0.5)
    if (kind === 12) for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { ctx.save(); ctx.rotate(s * (0.95 + j * 0.2 + 0.16 * sin(now * 16))); solid(() => ctx.drawImage(images.fxfire, ((n + j * 3) % 16) * 96, 144, 96, 144, -16, -92 + j * 12, 32, 92 - j * 12), 0.9); ctx.restore() }
    solid(() => ctx.drawImage(images.fxfire, (n % 8) * 176, 968 + floor(n / 8) * 88, 176, 88, -L * 0.82, -W2 / 2, L, W2))
    if (kind === 13) boulder(0, 0, r * 0.92, now * 4)
  } else {
    flash(0, 0, r * 3.6, c, 1, now * 9)
    solid(() => { const g = ctx.createLinearGradient(-r * 9, 0, 0, 0); g.addColorStop(0, c + '00'); g.addColorStop(1, c); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r * 9, 0); ctx.quadraticCurveTo(-r, -r * 0.7, r * 0.4, 0); ctx.quadraticCurveTo(-r, r * 0.7, -r * 9, 0); ctx.fill() }, 0.85, 'lighter')
  }
}
// İki nokta arasında dallanan şimşek. Saniyede birkaç kez biçim değiştirir.
function lightningPath(x, y, X, Y, seed, w = 1) {
  const d = hypot(X - x, Y - y)
  if (d < 2) return
  const t = floor(now * 16) + floor(seed * 3), n = ((t * 5) % 8 + 8) % 8, h = clamp(d * 0.27, 30, 104) * (0.55 + 0.45 * w)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(atan2(Y - y, X - x))
  if (t % 2) ctx.scale(1, -1)
  solid(() => {
    ctx.drawImage(images.fxcold, (n % 2) * 384, 432 + (n >> 1) * 96, 384, 96, 0, -h / 2, d, h)
    if (w >= 0.8) ctx.drawImage(images.fxcold, (n % 2) * 384, 432 + (n >> 1) * 96, 384, 96, 0, -h / 2, d, h)
  }, 1, 'lighter')
  ctx.restore()
}
function spellCharge(s, t, r) {
  ctx.save()
  ctx.translate(G.x, G.y)
  ctx.globalAlpha = 0.3 + 0.7 * t
  let n = 3 + (s.lvl + s.el) % 4
  for (let j = 0; j < n; j++) {
    let a = (T * j) / n + t * (s.el === 2 ? -1 : 1) * 2.1,
      d = (1.1 - t * 0.35) * r
    let x = cos(a) * d,
      y = sin(a) * d * ratio - 6 - t * 16
    if (s.el === 1) flameTongue(x, y, 16 + t * 30, 6, j)
    else if (s.el === 2) crystal(x, y, -cos(a) * 8, 14 + t * 26, 5, 0, 0, j)
    else if (s.el === 3) lightningPath(x, y - 20 * t, cos(a + T / n) * d, sin(a + T / n) * d * ratio - 6 - t * 36, j, 0.42)
    else { ctx.globalCompositeOperation = 'lighter'; line(x, y, x, y - 44 * t, s.c, 2) }
  }
  ctx.restore()
}
function detonate(z, q) {
  const { i, r, c } = z,
    p = sin(PI * q),
    f = 1 - (1 - q) ** 4,
    R = max(1, f * r),
    rest = clamp((1 - q) * 2.2, 0, 1),
    big = G.opts.quality > 0,
    front = fxPass !== 1,
    seed = floor(z.t * 7) % 6,
    spin = (n, run, off = 0) => { for (let j = 0; j < n; j++) { const a = (j * T) / n + off; run(cos(a), sin(a) * ratio, j, a) } }
  ctx.translate(z.x, z.y)
  ctx.globalAlpha = 1
  if (fxPass !== 2) glow(0, -10, min(r, 170) * 1.35, c, 0.34 * rest)
  // Ortak: buz kırığı saçılması
  const splinters = (n, d, h) => { if (front) for (let j = 0; j < n; j++) { const a = j * 2.4 + seed, e = d * (0.4 + 0.6 * ((j * 0.618) % 1)) * f; shardAt(cos(a) * e, sin(a) * e * ratio - h * 4 * q * (1 - q) * (0.4 + (j % 3) * 0.3) - 20 * (1 - q), 5 + (j % 4) * 2, a + q * 7, j, rest) } }
  const sky = (x, n, w = 1) => { if (front && q < 0.55) { lightningPath(x * 1.6 + 60, -620, x, 0, n, w); flash(x, -8, 60 * w * (1 - q), '#d9bcff', 1 - q * 1.6, n) } }
  switch (i) {
    case 0: // Ateş topu
      wave(R * 1.1, '#ff7a2a', 0.75 * rest)
      if (front) { blast(0, -26, r * 0.76, q * 1.3 + 0.06, seed, 0.94); flash(0, -40, r * 1.1 * (1 - q), '#ffb257', 1 - q * 4) }
      if (q > 0.3) spin(6, (x, y, j) => flameTongue(x * r * 0.62, y * r * 0.62, 38 * rest, 7, j + seed, rest), 0.4)
      embers(16, r * 1.15, 74, q, '#ffb347', seed)
      break
    case 1: case 33: // Buz oku, donmuş zemin
      if (i === 33) { wave(R, '#8fdcff', 0.8 * rest); spin(big ? 9 : 6, (x, y, j) => { mist(x * r * 0.7, y * r * 0.7, r * 0.34, q * 0.85, '#c9efff', j, 0.6); crystal(x * r * 0.62, y * r * 0.62, x * 9, (24 + (j % 3) * 14) * min(1, q * 5) * rest, 6, 0, 0, j) }, 0.3) }
      else { mist(0, -14, r * 0.62, q, '#d3f1ff', seed, 0.8); spin(3, (x, y, j) => crystal(x * 26, y * 26 - 1, x * 14, 44 * min(1, q * 6) * rest, 7, 0, 0, j + seed), 0.5) }
      splinters(10, r * 0.85, 46)
      if (front) flash(0, -34, r * 0.8 * (1 - q), c, 1 - q * 2.4)
      break
    case 2: // Yıldırım
      wave(R * 0.8, '#7f4dff', 0.6 * rest)
      sky(0, seed, 1.25)
      if (front) spin(4, (x, y, j) => lightningPath(0, -6, x * R * 0.9, y * R * 0.9, j + seed, 0.45 * rest), q)
      embers(12, r * 0.9, 58, q, '#e2ccff', seed)
      break
    case 3: // Kalkan
      if (!front) break
      ctx.globalAlpha = rest; ctx.globalCompositeOperation = 'lighter'
      for (let j = 0; j < 9; j++) {
        const a = (j * T) / 9 + q * 2,
          x = sin(a) * 70,
          y = cos(a) * 34 - 62 * f
        ctx.beginPath()
        for (let k = 0; k <= 6; k++) ctx.lineTo(x + cos((k * T) / 6) * 23, y + sin((k * T) / 6) * 29)
        ctx.fillStyle = '#5cb5ff36'
        ctx.fill()
        ctx.strokeStyle = '#cbeaff'
        ctx.lineWidth = 1.8
        ctx.stroke()
      }
      flash(0, -60, 90 * p, '#8fd0ff', 0.8)
      break
    case 4: // Sıçrama
      wave((z.fade ? 1 - f : f) * r, '#5ff0d8', 0.8 * rest)
      mist(0, -8, r * 0.75, q, '#8ff5e2', seed, 0.6)
      if (front) { ctx.globalAlpha = rest; ctx.globalCompositeOperation = 'lighter'; for (let j = 0; j < 16; j++) { const a = j * 2.4, d = (z.fade ? 1 - f : f) * r * 0.9, x = cos(a) * d, y = sin(a) * d * ratio; line(x, y, x, y - (40 + 80 * sin(j * 47) ** 2) * p, '#72ffe4', 2) } flash(0, -50, 70 * p, '#8effee', 0.9) }
      break
    case 5: // Asa atışı
      if (front) { flash(0, -44, 44 * (1 - q * 0.4), '#ffe3a0', rest, seed); embers(6, 46, 34, q, '#ffe9af', seed) }
      break
    case 8: // Alev mızrağı
      if (front) {
        const a = atan2(sin(z.a) * ratio, cos(z.a))
        blast(0, -30, r * 0.7, q * 1.1, seed)
        ctx.save(); ctx.translate(0, -44); ctx.rotate(a)
        for (const s of [-0.34, 0, 0.34]) { ctx.save(); ctx.rotate(s); solid(() => ctx.drawImage(images.fxfire, (floor(now * 20) % 8) * 176, 968, 176, 88, R * 0.2, -22 * rest, R * 1.5, 44 * rest), rest); ctx.restore() }
        ctx.restore()
      }
      embers(12, r * 1.2, 40, q, '#ffb552', seed)
      break
    case 9: // Ateş çemberi
      wave(R * 1.05, '#ff6a1e', rest)
      spin(big ? 18 : 12, (x, y, j) => flameTongue(x * R, y * R, (62 + 26 * sin(17 * j)) * min(1, p * 1.5), 13, j, rest))
      embers(14, r, 80, q, '#ffb347', seed)
      break
    case 10: // Lav kırığı
      if (fxPass !== 2) {
        ctx.globalAlpha = rest
        for (let j = 0; j < 9; j++) {
          let x = 0, y = 0
          for (let k = 1; k < 8; k++) {
            const a = (j * T) / 9 + sin(82 * j + 19 * k) * 0.24, u = (cos(a) * R * k) / 7, v = ((sin(a) * R * k) / 7) * ratio
            solid(() => line(x, y, u, v, '#1a0c08', 21 - 2 * k), 0.8)
            ctx.globalCompositeOperation = 'lighter'
            line(x, y, u, v, '#ff4a12', 12 - k * 1.2); line(x, y, u, v, '#ffc04a', 5 - k * 0.55)
            x = u; y = v
          }
        }
        ctx.globalAlpha = 1
      }
      for (let j = 0; j < 9; j++) for (const k of [0.42, 0.86]) { const a = (j * T) / 9 + k * 0.3; flameTongue(cos(a) * R * k, sin(a) * R * k * ratio, (78 - 34 * k) * p, 10, j, rest) }
      if (front) blast(0, -18, r * 0.5, q * 1.3, seed)
      embers(18, r, 120, q, '#ffa040', seed)
      break
    case 11: { // Alev hortumu
      wave(R * 0.8, '#ff6a1e', 0.7 * rest)
      const n = big ? 34 : 20
      for (let j = 0; j < n; j++) {
        const l = j / n, a = now * 9 + l * 15, d = (0.12 + l * 0.27) * r, s = sin(a), h = l * 280 * (0.45 + 0.55 * min(1, p * 1.6))
        if ((fxPass === 1 && s > 0) || (fxPass === 2 && s <= 0)) continue
        ctx.save(); ctx.translate(cos(a) * d + sin(now * 3 + l * 4) * 14 * l, s * d * 0.4 - h); ctx.rotate(-cos(a) * 0.95)
        solid(() => ctx.drawImage(images.fxfire, ((floor(now * 21) + j * 3) % 16) * 96, 144 * (j % 2), 96, 144, -30 - 20 * l, -62 - 34 * l, 60 + 40 * l, 92 + 40 * l), rest * 0.95); ctx.restore()
      }
      embers(20, r, 260, q, '#ffb347', seed)
      break
    }
    case 12: // Anka: alevden kanatlar
      wave(R, '#ff8a32', 0.8 * rest)
      if (front) {
        blast(0, -40, r * 0.55, q * 1.2, seed)
        ctx.save(); ctx.translate(0, -50 - 70 * p)
        for (const s of [-1, 1]) for (let j = 0; j < 8; j++) {
          ctx.save(); ctx.rotate(s * (0.5 + j * 0.2 + 0.22 * sin(q * 13))); const L = max(R, 135 * f) * (1.2 - j * 0.085)
          solid(() => ctx.drawImage(images.fxfire, ((floor(now * 20) + j * 4) % 16) * 96, 144 * (j % 2), 96, 144, -L * 0.2, -L, L * 0.4, L), rest); ctx.restore()
        }
        ctx.restore()
        flameTongue(0, 10, 150 * p, 26, 4, rest); flash(0, -120 - 60 * p, 60 * p, '#ffd98a', rest)
      }
      embers(24, r * 1.2, 160, q, '#ffcf6a', seed)
      break
    case 13: // Göktaşı
      wave(R * 1.15, '#ff7a30', rest); wave(R * 0.75, '#ffc070', 0.7 * rest)
      spin(big ? 12 : 8, (x, y, j) => flameTongue(x * r * 0.7, y * r * 0.7, (90 + 40 * sin(j * 9)) * min(1, p * 1.4), 15, j, rest), 0.2)
      if (front) {
        for (let k = 0; k < 4; k++) blast([-0.42, 0.44, 0.08, 0][k] * r, [-14, -26, -70, -20][k], r * [0.42, 0.44, 0.46, 0.66][k], q * 1.45 - [0.16, 0.1, 0.2, 0][k], k + seed)
        for (let j = 0; j < 9; j++) { const a = j * 2.4 + seed, d = r * (0.6 + (j % 3) * 0.3) * f; boulder(cos(a) * d, sin(a) * d * ratio - (150 + (j % 4) * 46) * 4 * q * (1 - q) * 0.6, 7 + (j % 4) * 4, q * 9 + j, rest) }
        flash(0, -40, r * 1.6 * (1 - q), '#ffd08a', 1 - q * 3)
      }
      embers(30, r * 1.3, 190, q, '#ffb040', seed)
      break
    case 15: case 35: // Buz mızrakları, buz dikeni
      mist(0, -4, r * 0.8, q, '#c4ecff', seed, 0.75)
      spin(i === 35 ? 5 : 7, (x, y, j) => crystal(x * r * 0.5, y * r * 0.5, x * 30, (i === 35 ? 104 : 74) * min(1, q * 6) * (q > 0.7 ? (1 - q) / 0.3 : 1), 11, 0, 0, j), z.a || 0)
      splinters(9, r, 60)
      break
    case 16: // Buz novası
      wave(R * 1.04, '#9fe4ff', rest)
      spin(big ? 14 : 9, (x, y, j) => { mist(x * R * 0.86, y * R * 0.86, r * 0.26, q * 0.9, '#d2f2ff', j, 0.7); crystal(x * R * 0.92, y * R * 0.92, x * 34, (62 + (j % 3) * 18) * p, 12, 0, 0, j) })
      splinters(14, r * 1.1, 70)
      if (front) flash(0, -40, r * 0.7 * (1 - q), '#d8f6ff', 1 - q * 2.5)
      break
    case 17: { // Kristal hapis
      const h = min(1, q * 5) * (q > 0.86 ? (1 - q) / 0.14 : 1)
      mist(0, 6, 92, q, '#c9eeff', seed, 0.7)
      spin(9, (x, y, j) => crystal(x * 60, y * 62, -x * 40, (y > 0 ? 62 : 122) * h + (j % 3) * 16 * h, 15, 0, 0, j), 0.2)
      if (q > 0.8) splinters(10, 90, 60)
      break
    }
    case 18: // Kar fırtınası
      spin(big ? 10 : 6, (x, y, j) => mist(x * r * (0.35 + (j % 3) * 0.25), y * r * (0.35 + (j % 3) * 0.25), r * 0.42, (q * 0.8 + j * 0.13) % 1, '#dff4ff', j, 0.55), q * 2.4)
      if (front) { ctx.globalAlpha = 0.9 * rest; for (let j = 0; j < (big ? 46 : 24); j++) { const a = j * 2.4 + q * 3, d = (0.16 + ((j * 1.732) % 1) * 0.84) * r, h = 1 - ((q * 1.6 + j * 0.17) % 1), x = cos(a) * d + h * 90, y = sin(a) * d * ratio - 230 * h; if (j % 4) line(x, y, x + 13, y - 24, '#f2fbff', 1.6); else shardAt(x, y, 8, 0.5, j, 0.95) } }
      break
    case 19: // Ayaz tacı
      wave(R, '#a5e6ff', 0.8 * rest)
      mist(0, 0, r * 0.7, q, '#cdf0ff', seed, 0.6)
      if (front) { ctx.save(); ctx.translate(0, -104 - 40 * p); for (let j = 0; j < 9; j++) { const a = (j * T) / 9 + now * 1.2; solid(() => ctx.drawImage(images.fxcold, (j % 6) * 96, 256, 96, 176, cos(a) * 62 - 17, sin(a) * 24 - 46 * p, 34, 62 * p), rest) } ctx.restore(); flash(0, -120, 70 * p, '#c8f4ff', 0.8) }
      break
    case 20: // Mutlak sıfır
      wave(R * 1.1, '#8fdcff', rest)
      for (let j = 0; j < (big ? 22 : 14); j++) {
        const a = j * 2.4, d = r * sqrt((j + 0.5) / 22), h = clamp(q * 6 - (d / r) * 1.4, 0, 1) * (q > 0.8 ? (1 - q) / 0.2 : 1)
        crystal(cos(a) * d, sin(a) * d * ratio, cos(a) * 26, (150 - (d / r) * 60 + 26 * sin(j * 5)) * h, 20, 0, 0, j)
        if (j % 3 === 0) mist(cos(a) * d, sin(a) * d * ratio, r * 0.3, q, '#d6f3ff', j, 0.65)
      }
      splinters(16, r * 1.2, 110)
      if (front) flash(0, -70, r * 1.2 * (1 - q), '#e6faff', 1 - q * 3)
      break
    case 22: // Çifte şimşek
      wave(R * 0.8, '#7f4dff', 0.55 * rest)
      sky(-R * 0.34, seed, 0.95); sky(R * 0.34, seed + 3, 0.95)
      embers(10, r, 60, q, '#e2ccff', seed)
      break
    case 23: case 36: case 37: case 38: case 39: case 21: // Zincir, voltaj, süzülme, deşarj
      wave(R * 0.7, '#7544f0', 0.5 * rest)
      if (front) { spin(i === 23 ? 4 : i - 32 > 0 ? i - 32 : 4, (x, y, j) => lightningPath(0, -44, x * R, y * R - (i === 23 ? 40 : 0), j + seed, 0.6 * rest), q * 2); flash(0, -44, R * 0.75 * (1 - q * 0.6), '#cda8ff', rest) }
      embers(9, r, 50, q, '#e2ccff', seed)
      break
    case 24: // Durgun alan
      wave(R, '#8350ff', rest)
      spin(10, (x, y, j, a) => { if (!hiddenHalf(y)) lightningPath(x * R, y * R, cos(a + T / 10) * R, sin(a + T / 10) * R * ratio, j, 0.7) }, q)
      spin(5, (x, y, j) => mist(x * R * 0.6, y * R * 0.6, r * 0.4, q, '#8f6fd8', j, 0.4))
      break
    case 25: // Fırtına bulutu
      if (front) {
        for (let j = 0; j < 9; j++) { const x = cos(j * 2.4 + q) * r * 0.66, y = sin(j * 2.4 + q) * 46 - 250; solid(() => ctx.drawImage(tinted('mist', '#4a4063'), (3 + (j % 3)) * 96, (j % 2) * 96, 96, 96, x - r * 0.52, y - r * 0.36, r * 1.04, r * 0.72), 0.85 * min(1, q * 5) * rest) }
        for (let j = 0; j < 3; j++) { const a = j * 2.1 + floor(q * 5) * 1.3; lightningPath(cos(a) * r * 0.5, -235, cos(a) * r * 0.62, sin(a) * r * 0.5 * ratio, j + seed, 0.95) }
      }
      wave(R * 0.9, '#6c45d8', 0.45 * rest)
      break
    case 26: // Fırtına gözü
      wave(R, '#8350ff', 0.7 * rest)
      if (front) {
        ctx.save(); ctx.translate(0, -121 * p); ctx.globalAlpha = rest; ctx.globalCompositeOperation = 'lighter'
        for (let side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-R * 0.6, 0); ctx.quadraticCurveTo(0, side * R * 0.6, R * 0.6, 0); ctx.strokeStyle = '#b387ff'; ctx.lineWidth = 4; ctx.stroke(); lightningPath(0, 0, side * R * 0.7, 0, side, 0.7) }
        flash(0, 0, 80 * p, '#d9bcff', 1, now * 2); ctx.restore()
      }
      break
    case 27: // Göğün hükmü
      wave(R * 1.1, '#8f62ff', rest)
      if (fxPass !== 2) glyph(0, 0, R, c, 0.7 * rest, q * 3)
      for (let j = 0; j < 5; j++) { const a = (j * T) / 5 + q; sky(cos(a) * R * 0.6, j + seed, 0.9) }
      if (front && q < 0.6) lightningPath(30, -720, 0, 0, seed, 2.2)
      if (front) flash(0, -30, r * 1.2 * (1 - q), '#e8d6ff', 1 - q * 2)
      embers(22, r * 1.1, 120, q, '#e6d2ff', seed)
      break
    case 28: case 30: // Kor saçması, ejder nefesi
      mist(0, -10, r * 0.7, q, '#4c3a34', seed, 0.5)
      if (front) blast(0, -18, r * (i === 30 ? 0.95 : 0.7), q * 1.1, seed)
      spin(5, (x, y, j) => flameTongue(x * r * 0.5, y * r * 0.5, (i === 30 ? 74 : 42) * p, 9, j, rest), seed)
      embers(12, r * 1.2, 60, q, '#ffb552', seed)
      break
    case 29: // Alev duvarı
      for (let j = -2; j <= 2; j++) flameTongue(j * 24, (j % 2) * 9 + 1, (112 - abs(j) * 10) * min(1, p * 1.5), 15, j + 3 + seed, rest)
      embers(9, r, 110, q, '#ffb552', seed)
      break
    case 31: // Kül örtüsü
      wave(R, '#ff9a48', 0.8 * rest)
      spin(10, (x, y, j) => { mist(x * R * 0.7, y * R * 0.7, r * 0.34, q, '#574840', j, 0.6); flameTongue(x * R * 0.8, y * R * 0.8, 52 * p, 9, j, rest) }, q)
      embers(18, r, 130, q, '#ffc06a', seed)
      break
    case 32: case 34: // Buz iğnesi, buz akışı
      if (i === 34) { wave(R, '#a5e6ff', 0.8 * rest); spin(8, (x, y, j) => mist(x * R * 0.6, y * R * 0.6, r * 0.36, q, '#d2f2ff', j, 0.6), q) }
      else if (front) flash(0, -34, 40 * (1 - q), c, rest)
      splinters(i === 34 ? 12 : 5, r, 44)
      break
    default:
      wave(R, c, rest)
      if (front) flash(0, -40, r * 0.7 * p, c, rest)
  }
}

function levelLight(z, q) {
  const s = sin(PI * q),
    w = 1 - (1 - q) ** 5
  ctx.translate(z.x, z.y)
  ctx.globalAlpha = s
  glyph(0, 0, 131 * w, '#ffcc60', 0.76 * s, q * 1.7)
  const beam = ctx.createLinearGradient(0, 0, 0, -346)
  beam.addColorStop(0, '#ffb93396')
  beam.addColorStop(0.42, '#ffe28348')
  beam.addColorStop(1, '#fff19c00')
  for (let j = -3; j <= 3; j++) {
    let x = j * 18 + sin(j + now * 4) * 6
    ctx.fillStyle = beam
    ctx.beginPath()
    ctx.moveTo(x - 8, 0)
    ctx.lineTo(x * 1.62 - 38, -336)
    ctx.lineTo(x * 1.62 + 18, -336)
    ctx.lineTo(x + 8, 0)
    ctx.fill()
  }
  for (let j = 0; j < 34; j++) {
    let a = j * 2.41 + q * 4,
      y = (q * 1.17 + j * 0.151) % 1,
      x = sin(a) * (96 - 39 * y),
      v = cos(a) * 51 - 253 * y
    glow(x, v, 16, '#ffb434', s)
    line(x, v, x, v + 9, '#fff4b9', 1.74)
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = clamp(4 * s, 0, 1)
  ctx.textAlign = 'center'
  ctx.lineWidth = 5
  ctx.strokeStyle = '#1d100af2'
  ctx.fillStyle = '#ffea9e'
  ctx.font = 'bold 31px Plex'
  let y = -166 - 65 * w
  ctx.strokeText('SEVİYE  ' + z.lvl, 0, y)
  ctx.fillText('SEVİYE  ' + z.lvl, 0, y)
  for (let side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      let x = side * (92 + 7 * j),
        v = y - 11 + 7 * j
      line(x, v, x + side * (58 - 14 * j) * w, v - 7, '#ffe499', 3)
    }
}

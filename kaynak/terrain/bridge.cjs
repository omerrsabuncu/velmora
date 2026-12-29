// Taş köprü. Yol dokusu altta kesintisiz sürer. Burada korkuluklar, kemerler ve ayaklar çizilir.
module.exports = function (c, [x, y, w, h], { river, bank, rnd, span, pick, poly, oval, shade }) {
  const { PI, sin, cos, abs, max, min, round } = Math
  const tone = (k, a = 1) => `rgba(${round(k * 1.03)},${round(k * 0.98)},${round(k * 0.86)},${a})`
  const cx = river(y + h / 2 + 40), rw = bank(y + h / 2 + 40), L = x - w / 2, R = x + w / 2
  const rise = (u) => { const q = min(1, abs(u - x) / (w / 2)); return 26 * (1 - q * q) }
  function stone(a, b, sw, sh, v, dy = 0) {
    const j = () => span(-1.4, 1.4)
    poly(c, [[a + 1 + j(), b + 1 + j()], [a + sw - 1 + j(), b + 1 + dy + j()], [a + sw - 1 + j(), b + sh - 1 + dy], [a + 1 + j(), b + sh - 1]], tone(v), tone(28, 0.85), 1.6)
    c.lineCap = 'round'
    c.beginPath(); c.moveTo(a + 4, b + 3); c.lineTo(a + sw - 5, b + 3 + dy); c.strokeStyle = tone(v + 48, 0.55); c.lineWidth = 2; c.stroke()
    c.beginPath(); c.moveTo(a + 4, b + sh - 3); c.lineTo(a + sw - 4, b + sh - 3 + dy); c.strokeStyle = tone(18, 0.4); c.lineWidth = 2.5; c.stroke()
    for (let i = 0; i < sw / 5; i++) { c.fillStyle = pick([tone(v + 30, 0.25), tone(20, 0.22)]); c.fillRect(a + 3 + rnd() * (sw - 8), b + 3 + rnd() * (sh - 7), span(1, 4), span(1, 3)) }
    if (rnd() < 0.2) for (let i = 0; i < 6; i++) oval(c, a + rnd() * sw, b + rnd() * 6, span(2, 6), span(1.5, 3.5), pick(['#5d6a2faa', '#76803cb0', '#475424aa']))
  }
  const S = y + h / 2, B = y - h / 2
  // Suya düşen gölge
  shade(c, cx + 36, S + 104, rw * 1.25, 70, 0.62)
  // Arka korkuluk: iç yüz, sonra kapak taşları
  const wall = (base, tall, v) => {
    for (let r = 0; r < 2; r++)
      for (let a = L + (r ? 0 : -19); a < R; a += 38) {
        const p = max(L, a), q = min(R, a + 38)
        if (q - p > 7) stone(p, base - tall - rise((p + q) / 2) + r * tall / 2, q - p, tall / 2, v + span(-9, 9), rise(p) - rise(q))
      }
  }
  const caps = (base, v) => {
    for (let a = L - 4; a < R; a += 47) stone(a, base - rise(a + 23), 47, 15, v + span(-8, 10), rise(a) - rise(a + 47))
  }
  // Tabliyenin kamburu: ortası aydınlık, kenarları korkuluk gölgesinde
  c.save()
  let g = c.createLinearGradient(L, 0, R, 0)
  for (const [k, q] of [[0, 'rgba(20,14,8,0)'], [0.2, 'rgba(20,14,8,.2)'], [0.45, 'rgba(255,232,180,.13)'], [0.6, 'rgba(255,232,180,.06)'], [0.82, 'rgba(20,14,8,.26)'], [1, 'rgba(20,14,8,0)']]) g.addColorStop(k, q)
  c.fillStyle = g; c.fillRect(L, B, w, h)
  for (const [y0, y1] of [[B, B + 34], [S, S - 62]]) {
    g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(12,9,8,.66)'); g.addColorStop(1, 'rgba(12,9,8,0)')
    c.fillStyle = g; c.fillRect(L, min(y0, y1), w, abs(y1 - y0))
  }
  c.restore()
  wall(B + 14, 34, 84)
  caps(B - 32, 128)
  // Ön yüz: kıyıda toprağa gömülür, suyun üstünde üç kemer açılır
  const edge = (u) => S - rise(u) * 0.8, foot = (u) => S + 34 + 78 * min(1, max(0, (rw + 78 - abs(u - cx)) / 62))
  c.save()
  c.beginPath(); c.moveTo(L, edge(L))
  for (let u = L; u <= R; u += 6) c.lineTo(u, edge(u))
  for (let u = R; u >= L; u -= 6) c.lineTo(u, foot(u) + sin(u * 0.3) * 3)
  c.closePath(); c.fillStyle = tone(40); c.fill(); c.clip()
  for (let r = 0; r < 8; r++)
    for (let k = -1; k < w / 42; k++) stone(L + k * 42 + (r % 2) * 21, S - 24 + r * 19, 42, 19, 76 - r * 3 + span(-9, 9))
  g = c.createLinearGradient(0, S - 10, 0, S + 112); g.addColorStop(0, 'rgba(12,9,10,.42)'); g.addColorStop(0.22, 'rgba(12,9,10,.05)'); g.addColorStop(1, 'rgba(8,16,20,.62)')
  c.fillStyle = g; c.fillRect(L, S - 30, w, 150)
  c.restore()
  const unit = (rw * 2) / 3, water = S + 108
  for (let k = -1; k <= 1; k++) {
    const ax = cx + k * unit, r = unit * (k ? 0.37 : 0.41), top = S + (k ? 40 : 28), up = water - top - 8
    c.save()
    c.beginPath(); c.moveTo(ax - r, water + 7); c.lineTo(ax - r, water - 8); c.ellipse(ax, water - 8, r, up, 0, PI, 2 * PI); c.lineTo(ax + r, water + 7); c.closePath()
    g = c.createLinearGradient(0, top, 0, water + 7); g.addColorStop(0, '#07090b'); g.addColorStop(0.6, '#0b1a20'); g.addColorStop(1, '#1b4a53')
    c.fillStyle = g; c.fill(); c.clip()
    // Kemerin görünen iç yüzü
    c.beginPath(); c.ellipse(ax + 13, water - 3, r, up, 0, PI, 2 * PI); c.lineTo(ax + 60, water + 20); c.lineTo(ax - r + 13, water + 20); c.closePath()
    c.globalCompositeOperation = 'destination-over'; c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 8; i++) { c.fillStyle = '#8fc8c933'; c.fillRect(ax - r + rnd() * r * 1.6, water - rnd() * 16 + 3, span(8, 26), 1.6) }
    c.restore()
    const n = k ? 9 : 11
    for (let i = 0; i <= n; i++) {
      const a = PI + (PI * i) / n, p = 13 * (i === n / 2 ? 1.3 : 1), d = PI / n / 2
      const at = (q, e) => [ax + cos(q) * (r + e), water - 8 + sin(q) * (up + e)]
      poly(c, [at(a - d, 0), at(a - d, p), at(a + d, p), at(a + d, 0)], tone(98 + span(-13, 12) - (cos(a) > 0 ? 14 : 0)), tone(26, 0.9), 1.6)
    }
  }
  // Sivri selyaran ayaklar ve su köpüğü
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const a = cx + k * unit, out = abs(k) > 1
    if (!out) {
      poly(c, [[a - 15, S + 58], [a, S + 46], [a, water + 22], [a - 15, water + 8]], tone(104), tone(28, 0.8), 1.5)
      poly(c, [[a, S + 46], [a + 15, S + 58], [a + 15, water + 8], [a, water + 22]], tone(60), tone(28, 0.8), 1.5)
      for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(a - 15, S + 70 + j * 13); c.lineTo(a, S + 72 + j * 13); c.lineTo(a + 15, S + 70 + j * 13); c.strokeStyle = tone(26, 0.6); c.lineWidth = 1.5; c.stroke() }
    }
    for (let j = 0; j < 7; j++) { c.beginPath(); c.ellipse(a + span(-7, 7), water + 13 + j * 2.4, span(14, 27), span(3, 7), 0, 0.15, PI - 0.15); c.strokeStyle = 'rgba(205,238,236,' + span(0.12, 0.38) + ')'; c.lineWidth = 1.5; c.stroke() }
  }
  // Ön korkuluğun üstü
  caps(S - 12, 140)
  caps(S - 1, 104)
  // Uç babaları
  for (const px of [L + 8, R - 8])
    for (const b of [B + 16, S + 24]) {
      shade(c, px + 22, b, 46, 17, 0.6)
      for (let r = 0; r < 4; r++) stone(px - 22, b - 17 - r * 17, 44, 17, 92 + r * 5 + span(-6, 6))
      poly(c, [[px - 28, b - 66], [px, b - 77], [px + 28, b - 66], [px, b - 56]], tone(152), tone(30, 0.8), 1.6)
      poly(c, [[px - 28, b - 66], [px, b - 56], [px, b - 48], [px - 28, b - 58]], tone(112), tone(30, 0.8), 1.4)
      poly(c, [[px + 28, b - 66], [px, b - 56], [px, b - 48], [px + 28, b - 58]], tone(74), tone(30, 0.8), 1.4)
      oval(c, px - 10, b - 66, 11, 3.6, '#6d7836a8')
    }
  return { cx, rw, S, L, R }
}

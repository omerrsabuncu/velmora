// Sur, kule ve kapı resimleri. Gerçek zemin çizgisinden üç boyutlu izdüşümle üretilir.
const { createCanvas } = require('@napi-rs/canvas'), sharp = require('sharp')
const S = 0.8, PITCH = 1.096 // Oyunun varsayılan kamera yüksekliği
module.exports = async function ({ CITY, realm, first }) {
  let seed = 771
  const { sin, cos, asin, sqrt, floor, ceil, round, abs, min, max, hypot, PI } = Math
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296, span = (a, b) => a + (b - a) * rnd()
  const hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v) }
  const tone = (k, a = 1) => `rgba(${round(k * 1.03)},${round(k * 0.98)},${round(k * 0.88)},${a})`
  // Küçük taş sıraları duvarın büyüklüğünü okutur.
  function masonry(w, h, row, base) {
    const t = createCanvas(w, h), c = t.getContext('2d')
    c.fillStyle = tone(48); c.fillRect(0, 0, w, h)
    for (let r = 0; r * row < h; r++)
      for (let x = -rnd() * row * 2; x < w; ) {
        const sw = row * span(1.35, 2.7), v = base + span(-15, 15) + (rnd() < 0.08 ? -18 : 0)
        c.fillStyle = tone(v); c.fillRect(x + 0.8, r * row + 0.8, sw - 1.5, row - 1.5)
        c.fillStyle = tone(v + 32, 0.6); c.fillRect(x + 1.5, r * row + 1, sw - 3, 1.5)
        c.fillStyle = tone(v - 44, 0.55); c.fillRect(x + 1, (r + 1) * row - 2.4, sw - 2, 1.6)
        for (let i = 0; i < sw / 5; i++) { c.fillStyle = tone(v + span(-34, 28), 0.3); c.fillRect(x + rnd() * sw, r * row + rnd() * row, span(1, 3.5), span(1, 2.5)) }
        x += sw
      }
    return t
  }
  const H = 300, T = 92, texW = 1400, wallTex = masonry(texW, H * 1.2 * S, 12.5, 112), paveTex = masonry(700, T * 2, 17, 134)
  {
    const c = wallTex.getContext('2d'), h = wallTex.height
    for (let i = 0; i < 90; i++) { // yağmur izleri
      const x = rnd() * texW, y = rnd() * h * 0.3, l = span(30, 130), g = c.createLinearGradient(0, y, 0, y + l)
      g.addColorStop(0, 'rgba(24,24,20,.24)'); g.addColorStop(1, 'rgba(24,24,20,0)'); c.fillStyle = g; c.fillRect(x, y, span(3, 13), l)
    }
  }
  const tiles = [], entries = []
  const crop = (cv) => cv
  function sprite(x0, x1, y0, y1, draw) {
    const cv = createCanvas(ceil((x1 - x0) * S), ceil((y1 - y0) * S)), c = cv.getContext('2d')
    c.scale(S, S); c.translate(-x0, -y0); draw(c)
    tiles.push(crop(cv))
    return first + tiles.length - 1
  }
  const quad = (c, p, fill) => { c.beginPath(); c.moveTo(...p[0]); p.slice(1).forEach((q) => c.lineTo(...q)); c.closePath(); c.fillStyle = fill; c.fill() }
  const G = ([x, y], z = 0) => [x, y * PITCH - z]
  // Düşey yüz. Işık sol önden gelir.
  function face(c, a, b, z0, z1, u, tex = wallTex) {
    if (a[0] > b[0]) [a, b] = [b, a]
    const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = ((b[1] - a[1]) / L) * PITCH
    const A = G(a), B = G(b), shape = [[A[0], A[1] - z0], [A[0], A[1] - z1], [B[0], B[1] - z1], [B[0], B[1] - z0]]
    c.save(); c.beginPath(); shape.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.clip()
    c.transform(dx, dy, 0, 1, A[0], A[1] - z1); c.scale(1 / S, 1 / S)
    const off = ((u * S) % (texW - 420 * S) + texW) % (texW - 420 * S)
    c.drawImage(tex, off, 0, L * S + 2, min(tex.height, (z1 - z0) * S), 0, 0, L * S + 2, min(tex.height, (z1 - z0) * S))
    c.restore()
    const nx = -dy, lit = nx * -0.62 + abs(dx) * 0.55 // yüzün güneşe dönüklüğü
    quad(c, shape, lit > 0.45 ? `rgba(255,228,176,${min(0.16, (lit - 0.45) * 0.4)})` : `rgba(14,14,24,${min(0.52, (0.45 - lit) * 0.62)})`)
    return shape
  }
  function box(c, pts, z0, z1, u, top = 150) {
    const n = pts.length, mid = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0])
    pts.map((p, i) => [p, pts[(i + 1) % n]]).filter(([a, b]) => (a[1] + b[1]) / 2 > mid[1] + 0.5).sort((p, q) => p[0][1] + p[1][1] - q[0][1] - q[1][1]).forEach(([a, b]) => face(c, a, b, z0, z1, u))
    quad(c, pts.map((p) => G(p, z1)), tone(top))
    c.strokeStyle = tone(190, 0.35); c.lineWidth = 1.2; c.stroke()
  }
  function merlons(c, a, b, inward, z, phase) {
    const L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], list = []
    for (let q = (46 - (phase % 46)) % 46; q < L - 4; q += 46) {
      const at = (s, t) => [a[0] + d[0] * s + inward[0] * t, a[1] + d[1] * s + inward[1] * t]
      list.push([at(q, 0), at(min(L, q + 27), 0), at(min(L, q + 27), 17), at(q, 17)])
    }
    list.sort((p, q) => p[0][1] - q[0][1]).forEach((p, i) => box(c, p, z - 2, z + 38, i * 91 + phase, 156 + span(-8, 8)))
  }
  function piece(A, B, n, u, { h = H, t = T, arch = 0 } = {}) {
    const I = [A[0] + n[0] * t, A[1] + n[1] * t], J = [B[0] + n[0] * t, B[1] + n[1] * t]
    const inner = I[1] + J[1] > A[1] + B[1], near = inner ? [I, J] : [A, B], far = inner ? [A, B] : [I, J],
      back = inner ? [-n[0], -n[1]] : n
    const xs = [A, B, I, J].map((p) => p[0]), ys = [A, B, I, J].map((p) => p[1])
    const x0 = min(...xs) - 4, x1 = max(...xs) + 4, base = max(...ys), y0 = min(...ys) * PITCH - h - 46, y1 = base * PITCH + 3
    const id = sprite(x0, x1, y0, y1, (c) => {
      merlons(c, far[0], far[1], [-back[0], -back[1]], h, u)
      // Yürüyüş yolu
      c.save(); const q = [A, B, J, I].map((p) => G(p, h)); c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.clip()
      const L = hypot(B[0] - A[0], B[1] - A[1])
      c.transform((B[0] - A[0]) / L, ((B[1] - A[1]) / L) * PITCH, n[0], n[1] * PITCH, ...G(A, h))
      c.drawImage(paveTex, u % 300, 0, L + 2, t + 2, 0, 0, L + 2, t + 2); c.restore()
      const [a, b] = near[0][0] <= near[1][0] ? near : [near[1], near[0]], shape = face(c, a, b, 0, h, u)
      const g = c.createLinearGradient(0, y1 - h, 0, y1)
      c.save(); c.beginPath(); shape.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.clip()
      // Üst silme, altındaki gölge ve dipte nem
      const Q = (s, z) => { const p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]; return G(p, z) }
      quad(c, [Q(0, h - 6), Q(1, h - 6), Q(1, h - 24), Q(0, h - 24)], tone(138, 0.75))
      quad(c, [Q(0, h - 24), Q(1, h - 24), Q(1, h - 48), Q(0, h - 48)], 'rgba(10,9,10,.42)')
      for (let s = 12 - (u % 24); s < L; s += 24) if (s > 0) { const e = 11 / L, k = s / L; quad(c, [Q(k, h - 24), Q(k + e, h - 24), Q(k + e, h - 41), Q(k, h - 38)], tone(120)) }
      for (const [z, al] of [[95, 0.12], [55, 0.17], [24, 0.24]]) quad(c, [Q(0, z), Q(1, z), Q(1, 0), Q(0, 0)], `rgba(28,32,18,${al})`)
      if (!arch && abs(b[0] - a[0]) > 90) for (let s = 110 - (u % 230); s < L; s += 230) if (s > 14 && s < L - 14) { const p = Q(s / L, h * 0.62); c.fillStyle = '#0b0a0c'; c.fillRect(p[0] - 4, p[1] - 28, 8, 48); c.fillStyle = tone(158, 0.6); c.fillRect(p[0] + 4, p[1] - 28, 2.5, 48); c.fillRect(p[0] - 9, p[1] + 20, 20, 4) }
      for (let i = 0; i < 46; i++) { const k = rnd(), p = Q(k, rnd() ** 2.4 * 95); c.fillStyle = ['#59652caa', '#6f7a37a0', '#3f4a22aa'][i % 3]; c.beginPath(); c.ellipse(p[0], p[1], span(2, 8), span(1.5, 4), 0, 0, 7); c.fill() }
      c.restore()
      if (arch) {
        const m = Q(0.5, 0), r = arch / 2, up = 235, path = (e) => { c.beginPath(); c.moveTo(m[0] - r - e, m[1] + 4); c.lineTo(m[0] - r - e, m[1] - up + r); c.arc(m[0], m[1] - up + r, r + e, PI, 2 * PI); c.lineTo(m[0] + r + e, m[1] + 4); c.closePath() }
        path(24); c.fillStyle = tone(74); c.fill()
        for (let i = 0; i <= 14; i++) { const q = PI + (PI * i) / 14, e = PI / 32, cy = m[1] - up + r, at = (w, R) => [m[0] + cos(w) * R, cy + sin(w) * R]; quad(c, [at(q - e, r), at(q - e, r + 24), at(q + e, r + 24), at(q + e, r)], tone(134 + span(-14, 12))) }
        for (const s of [-1, 1]) for (let z = 0; z < up - r; z += 21) quad(c, [[m[0] + s * r, m[1] - z], [m[0] + s * (r + 24), m[1] - z], [m[0] + s * (r + 24), m[1] - z - 18], [m[0] + s * r, m[1] - z - 18]], tone(128 + span(-13, 13)))
        c.save(); c.globalCompositeOperation = 'destination-out'; path(0); c.fill(); c.restore()
        c.save(); path(0); c.clip()
        const d = c.createLinearGradient(0, m[1] - up, 0, m[1]); d.addColorStop(0, 'rgba(8,7,9,.98)'); d.addColorStop(0.42, 'rgba(8,7,9,.9)'); d.addColorStop(0.72, 'rgba(8,7,9,.45)'); d.addColorStop(1, 'rgba(8,7,9,.12)')
        c.fillStyle = d; c.fillRect(m[0] - r, m[1] - up, arch, up + 4)
        c.strokeStyle = '#4a4038'; c.lineWidth = 6
        for (let x = -r + 10; x < r; x += 21) { c.beginPath(); c.moveTo(m[0] + x, m[1] - up); c.lineTo(m[0] + x, m[1] - up + 84); c.stroke(); quad(c, [[m[0] + x - 5, m[1] - up + 82], [m[0] + x + 5, m[1] - up + 82], [m[0] + x, m[1] - up + 98]], '#6b5c4b') }
        for (const z of [28, 58]) { c.beginPath(); c.moveTo(m[0] - r, m[1] - up + z); c.lineTo(m[0] + r, m[1] - up + z); c.stroke() }
        c.restore()
      }
      merlons(c, near[0], near[1], back, h, u + 20)
    })
    entries.push([id, (x0 + x1) / 2, base, x1 - x0, 0])
  }
  // Yuvarlak kule: her yatay dilim ayrı aydınlatılır.
  function tower({ R = 112, body = 372, roof, flag }) {
    const q = 2, k = S * q, head = body + 66, HR = R + 17, W = (HR + 22) * 2, cone = roof ? 236 : 0, tall = head + 44 + cone + 52 + HR * 0.6
    const w = ceil(W * k), h = ceil(tall * k), cv = createCanvas(w, h), c = cv.getContext('2d'), img = c.createImageData(w, h), d = img.data, cx = w / 2, oy = h - 6 - HR * 0.58 * k
    const put = (x, y, r, g, b) => { x = floor(x); y = floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 }
    const stoneAt = (th, z, r, seedv) => {
      const row = floor(z / 15.5), u = (th * r) / 31 + (row % 2) * 0.5 + hash(row, seedv) * 0.3, col = floor(u), fu = u - col, fz = z / 15.5 - row
      let v = 112 + (hash(col, row + seedv) - 0.5) * 34 + (hash(floor(th * 190), floor(z * 0.8)) - 0.5) * 20
      if (fz > 0.86) v += 24
      if (fu < 0.05 || fz < 0.1) v = 52
      return v
    }
    const ring = (z, r, col, back, test) => { const rp = r * k; for (let x = -rp; x <= rp; x++) { const s = sqrt(max(0, rp * rp - x * x)), th = asin(max(-1, min(1, x / rp))); if (test && !test(th)) continue; const p = col(th), yy = oy - z * k + (back ? -1 : 1) * 0.56 * s; put(cx + x, yy, p[0], p[1], p[2]); if (!back) put(cx + x, yy + 1, p[0], p[1], p[2]) } }
    const light = (th) => 0.4 + 0.72 * max(0, cos(th + 0.66)) + 0.1 * max(0, sin(th)), warm = (v) => [v * 1.04, v * 0.98, v * 0.87]
    for (let z = 0; z < body; z += 1 / k) {
      const r = R + 13 * max(0, 1 - z / 70) ** 1.5, ao = (0.62 + 0.38 * min(1, z / 95)) * (z > body - 46 ? 0.62 + 0.38 * ((body - z) / 46) : 1)
      ring(z, r, (th) => {
        const slit = [[-0.62, 235], [0.5, 170], [0.06, 300]].some(([a, b]) => abs(th - a) < 0.035 && abs(z - b) < 25)
        const v = slit ? 12 : stoneAt(th, z, R, 3) * light(th) * ao, p = warm(v), moss = z < 90 * hash(floor(th * 26), 5) ? 0.45 : 0
        return [p[0] * (1 - moss * 0.35), p[1] * (1 - moss * 0.12), p[2] * (1 - moss * 0.55)]
      })
    }
    for (let z = body - 14; z < head; z += 1 / k) {
      const e = min(1, (z - body + 14) / 24)
      ring(z, R + 17 * e, (th) => warm((e < 1 && floor(th * 22 + 100) % 2 ? 26 : stoneAt(th, z, HR, 9) + (z > head - 9 ? 30 : 6)) * light(th)))
    }
    for (let y = -HR * k; y <= HR * k; y++) for (let x = -HR * k; x <= HR * k; x++) if (x * x + y * y < (HR * k) ** 2) { const v = (((x + HR * k + (floor(y / 13) % 2) * 9) % 26 < 1.6 || (y + HR * k) % 13 < 1.4 ? 74 : 104 + hash(floor(x / 26), floor(y / 13)) * 16)) * (roof ? 0.55 : 1); put(cx + x, oy - head * k + y * 0.56, ...warm(v)) }
    const gap = (th) => (th * 5.4 + 40.25) % 1 < 0.6
    for (let z = head; z < head + 40; z += 1 / k) for (let rr = HR - 13; rr <= HR; rr += 0.8) ring(z, rr, (th) => warm(z > head + 38.6 ? 158 : stoneAt(th, z, HR, 12) * (0.62 + 0.2 * th)), true, gap)
    if (roof) for (let z = 0; z < cone; z += 1 / k) {
      const r = (R - 2) * (1 - z / cone) ** 0.93 + 1.5, row = floor(z / 9), fz = z / 9 - row
      ring(head + 12 + z, r, (th) => {
        const u = th * 13 + (row % 2) * 0.5, v = (0.8 + hash(floor(u), row) * 0.36) * (fz < 0.17 ? 0.5 : 1) * (0.42 + 0.8 * max(0, cos(th + 0.72)))
        return roof.map((n) => n * v)
      })
    }
    for (let z = head; z < head + 40; z += 1 / k) for (let rr = HR - 13; rr <= HR; rr += 0.8) ring(z, rr, (th) => warm(z > head + 38.6 ? 168 : stoneAt(th, z, HR, 12) * light(th)), false, gap)
    c.putImageData(img, 0, 0)
    if (roof) { const y = oy - (head + 12 + cone) * k; c.fillStyle = '#c69a4a'; c.fillRect(cx - 2.5, y - 34 * k, 5, 38 * k); c.beginPath(); c.arc(cx, y, 8, 0, 7); c.fill(); c.fillStyle = '#8f1f22'; c.beginPath(); c.moveTo(cx + 2, y - 33 * k); c.quadraticCurveTo(cx + 26 * k, y - 34 * k, cx + 46 * k, y - 23 * k); c.quadraticCurveTo(cx + 24 * k, y - 22 * k, cx + 2, y - 13 * k); c.fill() }
    if (flag) {
      const sx = 444, sy = 1256 + 138, sw = 58, sh = 120, bw = 74 * k, bh = 153 * k, bx = cx - bw / 2 - 8 * k, by = oy - 330 * k + 0.5 * R * k
      c.save(); c.beginPath(); [[0.06, 0.03], [0.95, 0.03], [0.95, 0.84], [0.77, 0.9], [0.5, 0.985], [0.24, 0.9], [0.06, 0.84]].forEach(([a, b], i) => (i ? c.lineTo(bx + bw * a, by + bh * b) : c.moveTo(bx + bw * a, by + bh * b))); c.closePath()
      c.shadowColor = '#000a'; c.shadowBlur = 14; c.shadowOffsetX = 10; c.fillStyle = '#5b1418'; c.fill(); c.shadowColor = 'transparent'; c.clip(); c.drawImage(realm, sx, sy, sw, sh, bx, by, bw, bh); c.restore()
    }
    const out = createCanvas(ceil(w / q), ceil(h / q)), o = out.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(cv, 0, 0, out.width, out.height)
    tiles.push(out)
    return { id: first + tiles.length - 1, w: out.width / S, foot: (HR * 0.58 - R * 0.56 * 0.55) }
  }
  const plain = tower({}), red = tower({ roof: [150, 66, 50], body: 392 }), slate = tower({ roof: [92, 106, 126], body: 380 }), gate = tower({ roof: [150, 66, 50], body: 440, flag: true })
  const place = (t, [x, y]) => entries.push([t.id, x, y + 68, t.w, 0])
  for (const line of CITY.walls)
    for (let i = 0; i < line.length; i++) {
      const A = line[i], B = line[i + 1], end = i === 0 || i === line.length - 1
      place(end ? gate : [plain, slate, plain, red][(round(abs(A[0]) + A[1]) >> 3) % 4], A)
      if (!B) continue
      const L = hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L], m = [(A[0] + B[0]) / 2 - 8000, (A[1] + B[1]) / 2 - 5200]
      if (n[0] * m[0] + n[1] * m[1] > 0) { n[0] *= -1; n[1] *= -1 }
      const N = ceil(L / 205)
      for (let j = 0; j < N; j++) {
        const at = (k, e) => [A[0] + ((B[0] - A[0]) * k) / N + ((B[0] - A[0]) / L) * e, A[1] + ((B[1] - A[1]) * k) / N + ((B[1] - A[1]) / L) * e]
        piece(at(j, -5), at(j + 1, 5), n, i * 977 + (j * L) / N + 30)
      }
    }
  for (const [A, B, dir] of CITY.arches) piece(A, B, [0, dir], 60, { h: 352, t: 128, arch: 196 })
  // Resimleri tek sayfada topla
  const order = tiles.map((c, i) => [c, i]).sort((a, b) => b[0].height - a[0].height), rects = [], SW = 2400
  let x = 2, y = 2, rowH = 0
  for (const [c, i] of order) { if (x + c.width + 2 > SW) { x = 2; y += rowH + 4; rowH = 0 } rects[i] = [x, y, c.width, c.height]; x += c.width + 4; rowH = max(rowH, c.height) }
  const sheet = createCanvas(SW, y + rowH + 2), s = sheet.getContext('2d')
  tiles.forEach((c, i) => s.drawImage(c, rects[i][0], rects[i][1]))
  await sharp(sheet.toBuffer('image/png')).webp({ quality: 92 }).toFile('art/walls.webp')
  return { rects, entries: entries.map(([t, x, y, w, f]) => [t, round(x), round(y), round(w), f, 0, 0]), sheet }
}

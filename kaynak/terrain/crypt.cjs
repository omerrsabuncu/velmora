// Batık Mezarlık: güneydoğudaki ada, su halkası, iki iskele ve zindan kapısının önü.
// Taban olarak terrain/source/*-taban dosyalarını alır; art/valley7.webp, art/overview.webp ve terrain/scene.json yazar.
// bake.cjs yeniden çalıştırılırsa: önce onun çıktıları -taban dosyalarına kopyalanır, sonra bu çalışır. Yerler world.js içindeki CRYPT'tedir.
const { createCanvas, loadImage } = require('@napi-rs/canvas'), sharp = require('sharp'), fs = require('fs')
const { CRYPT, BOARDS, PIN, inOval, zoneAt, W, H } = Function(fs.readFileSync('world.js', 'utf8') + ';return {CRYPT,BOARDS,PIN,inOval,zoneAt,W,H}')()
const { settlePixels, isNatural, roofPixels } = Function(fs.readFileSync('ground.js', 'utf8').split('/*RUNTIME*/')[0] + ';return {settlePixels,isNatural,roofPixels}')()
const { hypot, min, max, round, floor, ceil, sin, cos, PI } = Math
let seed = 90817
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const span = (a, b) => a + (b - a) * rnd(), pick = (a) => a[floor(rnd() * a.length)], clamp = (v) => min(1, max(0, v))
const noise = new Float32Array(512 * 512).map(() => rnd() - 0.5)
function N(x, y, s) {
  let xx = x / s, yy = y / s, i = floor(xx), j = floor(yy), u = xx - i, v = yy - j, a = (j % 512) * 512, b = ((j + 1) % 512) * 512, k = i % 512, l = (i + 1) % 512
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
  return (noise[a + k] * (1 - u) + noise[a + l] * u) * (1 - v) + (noise[b + k] * (1 - u) + noise[b + l] * u) * v
}
// Patikaya uzaklık
const line = CRYPT.trails.map(([, ...p]) => {
  const out = []
  let at = p[0]
  for (let i = 1; i < p.length; i++) {
    const end = i < p.length - 1 ? [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2] : p[i]
    for (let t = 0; t < 1; t += 0.04) out.push([at[0] * (1 - t) ** 2 + 2 * p[i][0] * t * (1 - t) + end[0] * t * t, at[1] * (1 - t) ** 2 + 2 * p[i][1] * t * (1 - t) + end[1] * t * t])
    at = end
  }
  out.push(at)
  return out
}).flat()
const trail = (x, y) => { let d = 1e9; for (const [a, b] of line) { const q = hypot(a - x, b - y); if (q < d) d = q } return d }
const water = (x, y) => {
  const a = (inOval(x, y, CRYPT.isle) - 1) * 560, b = (1 - inOval(x, y, CRYPT.moat)) * 760
  const k = min(a, b) / 120
  return k < -1.4 ? -1 : min(1, k) + N(x + 40, y + 60, 150) * 0.55 + N(x, y, 48) * 0.3 + N(x, y, 15) * 0.08
}
// 1 mezarlık toprağı, 0 eski zemin
const land = (x, y) => clamp(max((1.13 - inOval(x, y, CRYPT.moat)) * 6, (1.22 - inOval(x, y, CRYPT.glade)) * 3.4) + N(x, y, 190) * 0.9 + N(x, y, 50) * 0.5)

const X0 = 12000, Y0 = 5200, S = 0.55
async function main() {
  const base = await sharp('terrain/source/valley7-taban.webp').removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const TW = base.info.width, TH = base.info.height, src = base.data
  const cv = createCanvas(TW, TH), c = cv.getContext('2d'), img = c.createImageData(TW, TH)
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const s = (j * TW + i) * 3, p = (j * TW + i) * 4, x = X0 + i / S, y = Y0 + j / S
    let R = src[s], G = src[s + 1], B = src[s + 2]
    if (y > 7600) {
      const k = land(x, y), gap = y > 7650 ? trail(x, y) : 999, lum = R * 0.3 + G * 0.59 + B * 0.11
      const grain = (rnd() - 0.5) * 16 + N(x, y, 7) * 22 + N(x, y, 20) * 16
      if (k > 0.01) {
        const moss = clamp(N(x + 70, y * 1.4, 160) * 2.6 + N(x, y, 40) * 1.2), l = 0.62 + lum / 190 + N(x, y, 90) * 0.35
        const r = (62 + moss * 4 + grain) * l, g = (68 + moss * 22 + grain) * l, b = (62 + moss * 2 + grain) * l
        R += (r - R) * k * 0.88; G += (g - G) * k * 0.88; B += (b - B) * k * 0.88
      }
      if (gap < 110 && water(x, y) < 0.1) {
        const e = gap + N(x + 7, y, 60) * 46 + N(x, y, 19) * 24, t = clamp((58 - e) / 26) * clamp((y - 7680 + N(x, y, 40) * 80) / 130), peb = N(x + 3, y + 9, 8) > 0.24 ? 24 : 0
        const v = 0.86 + N(x, y * 1.6, 70) * 0.5
        R += ((104 + grain + peb) * v - R) * t * 0.82; G += ((99 + grain + peb) * v - G) * t * 0.82; B += ((84 + grain + peb) * v - B) * t * 0.82
      }
      const m = water(x, y)
      if (m > -0.45) {
        const mud = clamp((m + 0.26) / 0.26) * 0.85
        R += (55 + grain * 0.6 - R) * mud; G += (58 + grain * 0.6 - G) * mud; B += (52 + grain * 0.6 - B) * mud
        if (m > 0) {
          const deep = clamp(m / 0.5), wave = N(x, y * 3.2, 17) * 11 + N(x, y * 3, 70) * 20, q = clamp(0.45 + m * 6), sky = max(0, N(x + 90, y * 4.5, 30) - 0.15) * 120
          R += (34 - 17 * deep + wave * 0.5 + sky * 0.7 - R) * q; G += (60 - 18 * deep + wave * 0.8 + sky - G) * q; B += (66 - 16 * deep + wave * 0.9 + sky * 1.15 - B) * q
          if (m < 0.03) { R += 14; G += 20; B += 20 }
        }
      }
    }
    img.data[p] = max(0, min(255, R)); img.data[p + 1] = max(0, min(255, G)); img.data[p + 2] = max(0, min(255, B)); img.data[p + 3] = 255
  }
  c.putImageData(img, 0, 0)
  c.scale(S, S); c.translate(-X0, -Y0)

  // ---- Eşyalar: alandaki eski ağaç ve kayalar kalkar, mezarlar ve yıkıntılar gelir.
  const scene = JSON.parse(fs.readFileSync('terrain/source/scene-taban.json', 'utf8')), layout = scene.layout
  const spawn = [...fs.readFileSync('areas.js', 'utf8').match(/const GUARDS = \[[\s\S]*?\n\]/)[0].matchAll(/\[(\d{5}), (\d{4})\]/g)].map((m) => [+m[1], +m[2]])
  const kept = scene.forest.filter(([t, x, y, w]) => {
    if (x < 12000 || y < 7500 || !(t <= 8 || t === 35 || t === 37 || t === 36)) return true
    const foot = w * 0.3
    return inOval(x, y, CRYPT.moat, foot) > 1 && inOval(x, y, CRYPT.glade, foot + 60) > 1 && trail(x, y - w * 0.1) > 118 + w * (t >= 5 && t <= 6 ? 0.42 : 0.22)
  })
  const added = []
  const put = (t, x, y, w, f = 0) => added.push([t, round(x), round(y), round(w), f, 0, 11])
  const free = (x, y, w) => trail(x, y - w * 0.12) > 100 + w * 0.42 && spawn.every(([a, b]) => hypot(a - x, (b - y + w * 0.1) * 1.4) > 105 + w * 0.4) && added.every((o) => hypot(o[1] - x, (o[2] - y) * 1.5) > (o[3] + w) * 0.47) && inOval(x, y, [CRYPT.gate[0], CRYPT.gate[1], 380, 230]) > 1
  put(39, ...CRYPT.gate)
  // Kapının iki yanında ışıklı mezarlar
  put(38, 14545, 9190, 190); put(38, 15225, 9390, 210, 1)
  // İskelelerin adaya bağlandığı yerde yıkık kemerler
  for (const [t, x, y, w, f] of [[24, 12990, 9185, 300, 0], [25, 13880, 9330, 270, 1], [8, 12600, 9310, 190, 0], [8, 13700, 9890, 180, 1], [25, 12880, 9790, 270, 0], [24, 13290, 9080, 260, 1]]) put(t, x, y, w, f)
  for (let i = 0; i < 4000 && added.length < 27; i++) {
    const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * 0.86, x = CRYPT.isle[0] + cos(a) * r * CRYPT.isle[2], y = CRYPT.isle[1] + sin(a) * r * CRYPT.isle[3], w = span(165, 225)
    if (free(x, y, w)) put(38, x, y, w, i % 2)
  }
  // Kıyıda ve kapının çevresinde kuru ağaçlar
  for (let i = 0; i < 3000 && added.length < 45; i++) {
    const a = rnd() * PI * 2, x = CRYPT.isle[0] + cos(a) * 0.93 * CRYPT.isle[2], y = CRYPT.isle[1] + sin(a) * 0.93 * CRYPT.isle[3], w = span(190, 300)
    if (free(x, y, w * 0.8)) put(4, x, y, w, i % 2)
  }
  for (let i = 0; i < 6000 && added.length < 72; i++) {
    const a = rnd() * PI * 2, k = span(1.12, 1.42), x = CRYPT.glade[0] + cos(a) * k * CRYPT.glade[2], y = CRYPT.glade[1] + sin(a) * k * CRYPT.glade[3], w = span(200, 330), rock = rnd() < 0.4
    if (inOval(x, y, CRYPT.moat) < 1.1 || kept.some((o) => o[1] > 12000 && o[2] > 8000 && hypot(o[1] - x, (o[2] - y) * 1.6) < (o[3] + w) * 0.3)) continue
    if (free(x, y, w)) put(rock ? 5 : 4, x, y, w * (rock ? 1.15 : 1), i % 2)
  }
  const forest = [...kept, ...added].sort((a, b) => a[2] - b[2])
  fs.writeFileSync('terrain/scene.json', JSON.stringify({ ...scene, forest }))
  console.log('kalkan', scene.forest.length - kept.length, 'gelen', added.length)

  // ---- Zemin süsleri
  const oval = (c, x, y, w, h, col) => { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, PI * 2); c.fillStyle = col; c.fill() }
  const poly = (c, p, fill, edge, w = 1) => { c.beginPath(); p.forEach((v, i) => (i ? c.lineTo(...v) : c.moveTo(...v))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill() } if (edge) { c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = edge; c.stroke() } }
  const shade = (c, x, y, w, h, k) => {
    c.save(); c.translate(x, y); c.scale(w, h)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(6,11,12,' + k + ')'); g.addColorStop(0.58, 'rgba(7,10,16,' + k * 0.58 + ')'); g.addColorStop(1, 'rgba(8,10,16,0)')
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
  }
  const brick = (c, x, y, w, h, v) => poly(c, [[x + 2, y + 3], [x + w - 4, y], [x + w, y + h - 4], [x + w - 4, y + h], [x, y + h - 2]], `rgb(${round(v * 0.95)},${round(v)},${round(v * 0.94)})`, '#20262499', 1.3)
  const inside = (x, y) => land(x, y) > 0.7 && water(x, y) < -0.12
  for (let i = 0; i < 26000; i++) {
    const x = span(12100, 15500), y = span(8700, 10250)
    if (!inside(x, y) || trail(x, y) < 48 || N(x + 300, y + 900, 170) < 0) continue
    for (let j = 0; j < 6; j++) { const a = x + span(-12, 12), b = y + span(-5, 5), h = span(6, 20); poly(c, [[a - 1.5, b], [a + span(-7, 7), b - h], [a + 1.6, b]], pick(['#5d6b5a', '#6f7a64', '#48564c', '#7d866c'])) }
  }
  // Çakıllar ve patika taşları
  for (let i = 0; i < 9000; i++) {
    const x = span(12100, 15400), y = span(7700, 10250), g = trail(x, y), on = g < 62
    if (water(x, y) > -0.1 || (!on && (!inside(x, y) || rnd() < 0.8))) continue
    const r = on && rnd() < 0.12 ? span(9, 17) : span(2, 6), v = round(span(92, 142))
    shade(c, x + 2, y + 2, r * 1.6, r, 0.4); oval(c, x, y, r, r * 0.6, `rgb(${v},${v + 2},${v - 6})`); oval(c, x - r * 0.2, y - r * 0.2, r * 0.6, r * 0.28, '#f0f4e838')
  }
  // Yarı batmış mezar taşları suyun içinde kalır
  for (let i = 0, n = 0; i < 4000 && n < 26; i++) {
    const x = span(12150, 14400), y = span(8800, 10180), m = water(x, y)
    if (m < 0.25 || trail(x, y) < 150) continue
    n++
    const w = span(22, 34), h = span(20, 40), k = round(span(70, 98)), tilt = span(-7, 7)
    shade(c, x, y + 3, w * 1.5, 13, 0.6)
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2 + tilt, y - h); c.quadraticCurveTo(x + tilt, y - h - w * 0.62, x + w / 2 + tilt, y - h); c.lineTo(x + w / 2, y); c.closePath()
    c.fillStyle = `rgb(${k},${k + 7},${k + 5})`; c.fill(); c.lineWidth = 2; c.strokeStyle = '#141b1c'; c.stroke()
    c.beginPath(); c.moveTo(x - w * 0.32 + tilt * 0.8, y - h * 0.86); c.lineTo(x - w * 0.36, y - 3); c.strokeStyle = '#c6d6cf55'; c.lineWidth = 3; c.stroke()
    for (const r of [w * 0.8, w * 1.1]) { c.beginPath(); c.ellipse(x, y + 1, r, r * 0.3, 0, 0, PI * 2); c.strokeStyle = '#a9cfd040'; c.lineWidth = 1.4; c.stroke() }
  }
  for (const [t, x, y, w] of added) { const r = t < 5 ? 0.27 : 0.47; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.3 + 0.08 * (i % 3); shade(c, x + cos(a) * w * r * 0.5, y - w * 0.09 + sin(a) * w * r * 0.2, w * r * q * 1.9, w * r * q * 0.8, 0.13) } }
  // Kırık döşeme, sazlık ve iskeleler bake.cjs ile aynı çizimden gelir.
  require('./edges.cjs')(c, { bog: (x, y) => (x > 12100 ? water(x, y) : -1), BOARDS: CRYPT.boards, clump: (x, y) => N(x + 300, y + 80, 120), forest: added, roadAt: (x, y) => trail(x, y) < 46, zoneAt: () => 6, oval, shade, rnd, span, pick, poly, brick, open: (x, y) => inside(x, y), wet: (x, y) => water(x, y) > -0.05 })
  const out = await sharp(cv.data(), { raw: { width: TW, height: TH, channels: 4 } }).removeAlpha().raw().toBuffer()
  await sharp(out, { raw: { width: TW, height: TH, channels: 3 } }).webp({ quality: 82 }).toFile('art/valley7.webp')

  // ---- Harita resmi: yalnız bu köşe yeniden çizilir.
  const realm = await loadImage('art/realm.webp'), atlas = await loadImage('art/landmarks.webp'), walls = await loadImage('art/walls.webp')
  const mini = createCanvas(2400, 1560), a = mini.getContext('2d'), k = 0.15
  a.drawImage(await loadImage('terrain/source/overview-taban.webp'), 0, 0)
  const box = [12050, 7650, 3950, 2750]
  a.save(); a.beginPath(); a.rect(...box.map((v) => v * k)); a.clip()
  a.imageSmoothingQuality = 'high'
  a.drawImage(cv, X0 * k, Y0 * k, 4000 * k, 5200 * k)
  a.scale(k, k)
  const colors = [[103, 109, 66], [101, 117, 52], [135, 121, 57], [72, 88, 73], [78, 86, 55], [138, 93, 43], [70, 86, 54], [94, 92, 81], [167, 181, 186], [97, 55, 39], [71, 54, 51], [58, 68, 62]], tiles = {}
  for (const [t, x, y, w, f, v, z] of forest) {
    const r = layout[t], h = (w * r[3]) / r[2]
    if (x + w / 2 < box[0] || y < box[1] || y - h > box[1] + box[3]) continue
    const key = t + '|' + z
    if (!tiles[key]) {
      const m = createCanvas(r[2], r[3]), q = m.getContext('2d')
      q.drawImage(t >= 60 ? walls : t >= 24 ? realm : atlas, ...r, 0, 0, r[2], r[3])
      const d = q.getImageData(0, 0, r[2], r[3])
      if (v) roofPixels(d.data, t, v)
      settlePixels(d.data, r[2], r[3], colors[z], { climate: z && isNatural(t) ? z : 0 })
      q.putImageData(d, 0, 0); tiles[key] = m
    }
    a.save(); a.translate(x, y); if (f) a.scale(-1, 1); a.drawImage(tiles[key], -w / 2, -h, w, h); a.restore()
  }
  a.restore()
  await sharp(mini.data(), { raw: { width: 2400, height: 1560, channels: 4 } }).removeAlpha().webp({ quality: 86 }).toFile('art/overview.webp')
  await sharp(mini.data(), { raw: { width: 2400, height: 1560, channels: 4 } }).removeAlpha().extract({ left: 1800, top: 1130, width: 600, height: 430 }).resize(1500).png().toFile('/tmp/crypt.png')
}
main().catch((e) => { console.error(e); process.exitCode = 1 })

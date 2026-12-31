// Kıyı, deniz ve Lanetli Çöl; ayrıca bütün haritanın su maskesi. bake.cjs'ten sonra çalışır.
// Taban: terrain/source/taban.webp ve scene-taban.json. Çıktı: art/zem_*.webp (8×6 parça) ve terrain/scene.json (sea = su maskesi).
const { createCanvas, loadImage } = require('@napi-rs/canvas'), sharp = require('sharp'), fs = require('fs')
const { CRYPT, BOARDS, PIN, POOLS, landGap, coastGap, mountGap, FALL, FORGE, RUNE, GRAVE, YARDFENCE, inOval, zoneAt, river, bank, crossing, crossings, townDist, W, H } = Function(fs.readFileSync('world.js', 'utf8') + ';return {CRYPT,BOARDS,PIN,POOLS,landGap,coastGap,mountGap,FALL,FORGE,RUNE,GRAVE,YARDFENCE,inOval,zoneAt,river,bank,crossing,crossings,townDist,W,H}')()
const { settlePixels, isNatural, roofPixels } = Function(fs.readFileSync('ground.js', 'utf8').split('/*RUNTIME*/')[0] + ';return {settlePixels,isNatural,roofPixels}')()
const { hypot, abs, min, max, round, floor, ceil, sin, cos, PI } = Math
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
// Kıyıya işaretli uzaklık, dünya birimi. Artı değer su.
const shore = (x, y) => -500 * clamp(2 - hypot((x - 9640) / 260, (y - 9460) / 220)) -coastGap(x, y) + 210 * sin((x * 0.4 + y) / 610 + 1.2) + 130 * sin((y - x * 0.35) / 270) + N(x + 300, y + 700, 2100) * 560 + N(x + 90, y + 400, 860) * 420 + N(x + 5, y, 210) * 190
const nearCoast = (x, y) => y > 8700 || coastGap(x, y) < 800
const water = (x, y) => {
  if (!nearCoast(x, y)) return -1
  const v = shore(x, y) / 125
  return v < -1.4 ? -1 : min(1.6, v) + N(x, y, 48) * 0.3 + N(x, y, 15) * 0.08
}
// 1 çöl kumu, 0 eski zemin. Sınır dalgalıdır: bataklık ve kara toprak yavaş yavaş kuma döner.
const land = (x, y) => (y < 8500 || x < 8700 ? 0 : clamp((y - 9230) / 420 + 0.5 + N(x, y, 420) * 1.5 + N(x, y, 120) * 0.8 + N(x, y, 34) * 0.4) * clamp((x - 9250) / 260 + N(x, y, 160)))
// Yağmur sularının ve bataklığın bake.cjs içindeki hesabı. Aynı gürültü tohumu.
const bog = (() => {
  let s = 4256
  const n = new Float32Array(512 * 512).map(() => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296 - 0.5)
  const M = (x, y, q) => { let xx = x / q, yy = y / q, i = floor(xx), j = floor(yy), u = xx - i, v = yy - j, a = (j % 512) * 512, b = ((j + 1) % 512) * 512, k = i % 512, l = (i + 1) % 512; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (n[a + k] * (1 - u) + n[a + l] * u) * (1 - v) + (n[b + k] * (1 - u) + n[b + l] * u) * v }
  return (x, y) => {
    if (x < 9450 || x > 12850 || y < 6980 || y > 9120) return -1
    let k = -1
    for (const [a, b, w, h] of POOLS) k = max(k, 1 - hypot((x - a) / w, (y - b) / h))
    return k < -0.6 ? -1 : k + M(x + 40, y + 60, 150) * 0.62 + M(x, y, 48) * 0.24 + M(x, y, 15) * 0.07
  }
})()

const X0 = 0, Y0 = 0, S = 0.55
const toLine = (L, x, y) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [p, q] = L[i], u = p - a, v = q - b, t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v)); d = min(d, hypot(x - a - u * t, y - b - v * t)) } return d }
// Mezarlık çitine işaretli uzaklık: içeride artı.
const inYard = (x, y) => { const P = YARDFENCE.ic; let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on; const d = toLine([...P, P[0]], x, y); return on ? d : -d }
async function main() {
  const TW = 8448, TH = 6864, T0 = 5720
  const src = await sharp('terrain/source/taban.webp').removeAlpha().raw().toBuffer()
  const grass = await sharp('terrain/source/mill.webp').extract({ left: 654, top: 255, width: 287, height: 179 }).removeAlpha().raw().toBuffer()
  const town = await sharp('terrain/source/town.webp').extract({ left: 817, top: 390, width: 364, height: 315 }).removeAlpha().raw().toBuffer()
  const mirror = (n, w) => (n % (w * 2) >= w ? 2 * w - 1 - (n % (w * 2)) : n % (2 * w))
  // Taş hücresi: döşeme kenarda taş taş dağılır.
  const cellAt = (x, y) => {
    let best = 1e9, second = 1e9, id = 0
    const ci = floor(x / 26), cj = floor(y / 19)
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const h = noise[((j * 97) % 512) * 512 + ((i * 57) % 512)], g = noise[((j * 31) % 512) * 512 + ((i * 113) % 512)]
      const d = ((x - (i + 0.5 + h * 0.75) * 26) / 26) ** 2 + ((y - (j + 0.5 + g * 0.75) * 19) / 19) ** 2
      if (d < best) { second = best; best = d; id = h + g } else if (d < second) second = d
    }
    return [id, Math.sqrt(second) - Math.sqrt(best)]
  }
  // Patika uzaklığı kaba ızgarada hazırlanır.
  const tx0 = 10000, ty0 = 7600, tq = 8, tw = 640, th = 560, near = new Float32Array(tw * th)
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) near[j * tw + i] = trail(tx0 + i * tq, ty0 + j * tq)
  const gapAt = (x, y) => { const a = (x - tx0) / tq, b = (y - ty0) / tq, i = floor(a), j = floor(b); if (i < 0 || j < 0 || i >= tw - 1 || j >= th - 1) return 999; const u = a - i, v = b - j, k = j * tw + i; return (near[k] * (1 - u) + near[k + 1] * u) * (1 - v) + (near[k + tw] * (1 - u) + near[k + tw + 1] * u) * v }
  const cv = createCanvas(TW, TH), c = cv.getContext('2d'), img = c.createImageData(TW, TH)
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const jj = j < T0 ? j : 2 * T0 - 1 - j, s = (jj * TW + i) * 3, p = (j * TW + i) * 4, x = X0 + i / S, y = Y0 + j / S
    let R = src[s], G = src[s + 1], B = src[s + 2]
    if (nearCoast(x, y) || (y > 7600 && x > 10000)) {
      const k = land(x, y), gap = y > 7650 && x > 10000 ? gapAt(x, y) : 999
      const grain = (rnd() - 0.5) * 16 + N(x, y, 7) * 22 + N(x, y, 20) * 16
      if (k > 0.01) {
        // Kum: öteki bölgelerle aynı doku, üstünde rüzgâr çizgileri ve sert toprak lekeleri.
        const u = (mirror(floor(x), 287) + mirror(floor(y), 179) * 287) * 3, gr = (grass[u] + grass[u + 1]) / 2 - 68
        const v = N(x + 200, y + 200, 210) * 0.46 + N(x + 53, y + 28, 58) * 0.26 + N(x + 40, y + 10, 18) * 0.18 + N(x, y, 5) * 0.1, light = 0.97 + v * 0.5 + N(x, y, 379) * 0.14 + N(x, y, 900) * 0.16
        const bend = y + N(x, y, 260) * 190 + x * 0.16, dune = Math.sin(bend / 13) * 5 * clamp(N(x + 400, y, 330) * 3 + 0.45), hard = clamp(N(x + 900, y * 1.3 + 50, 420) * 4 + N(x, y, 70) * 1.2 - 0.3)
        const g0 = gr * 0.7 + 12 * (rnd() - 0.5) + dune
        let r = (177 + g0) * light, g = (146 + g0 * 0.95) * light, b = (98 + g0 * 0.75) * light
        r += (148 + g0 - r) * hard * 0.6; g += (113 + g0 - g) * hard * 0.6; b += (76 + g0 * 0.8 - b) * hard * 0.6
        const pave = clamp((1.12 - inOval(x, y, CRYPT.glade)) * 5 + N(x, y, 120) * 2)
        if (pave > 0.05) {
          const [id, joint] = cellAt(x, y)
          if (id * 0.8 + 0.45 < pave) { const q = 0.4 + 0.6 * clamp(joint * 5.5), c = (mirror(floor(x), 364) + mirror(floor(y), 315) * 364) * 3, cc = 1.5 + N(x, y, 60) * 0.5; r = (town[c] * cc + 24 + grain * 0.3) * q + 8; g = (town[c + 1] * cc * 0.93 + 14 + grain * 0.3) * q + 6; b = (town[c + 2] * cc * 0.78 + 4 + grain * 0.3) * q + 4 }
        }
        R += (r - R) * k; G += (g - G) * k; B += (b - B) * k
      }
      if (gap < 120 && water(x, y) < 0.05) {
        const [id, joint] = cellAt(x, y), e = gap + N(x + 7, y, 95) * 40 + N(x, y, 28) * 22 + id * 40, fade = clamp((y - 8000 + N(x, y, 40) * 80) / 130), warm = k
        const dust = clamp((92 - e) / 40) * 0.6 * fade
        R += (92 + 66 * warm + grain - R) * dust; G += (82 + 44 * warm + grain - G) * dust; B += (66 + 18 * warm + grain - B) * dust
        if (e < 46 && fade > 0.4) { const c = (mirror(floor(x), 364) + mirror(floor(y), 315) * 364) * 3, q = 0.35 + 0.65 * clamp(joint * 5.5), cc = 1.2 + 0.3 * warm + N(x, y, 60) * 0.5; R = (town[c] * cc * (0.9 + 0.12 * warm) + 6 + 14 * warm + grain * 0.3) * q + 8; G = (town[c + 1] * cc * 0.92 + 7 + 8 * warm + grain * 0.3) * q + 8; B = (town[c + 2] * cc * (0.92 - 0.14 * warm) + 6 + grain * 0.3) * q + 6 }
      }
      const m = water(x, y)
      if (m > -0.45 && nearCoast(x, y)) {
        const mud = clamp((m + 0.26) / 0.26) * 0.85, sand = 1
        R += (55 + sand * 48 + grain * 0.6 - R) * mud; G += (58 + sand * 34 + grain * 0.6 - G) * mud; B += (52 + sand * 12 + grain * 0.6 - B) * mud
        if (m > 0) {
          const deep = clamp(m / 1.3), wave = N(x, y * 3.2, 17) * 11 + N(x, y * 3, 70) * 20, q = clamp(0.45 + m * 6), sky = max(0, N(x + 90, y * 4.5, 30) - 0.15) * 120
          R += (34 - 17 * deep + wave * 0.5 + sky * 0.7 - R) * q; G += (60 - 18 * deep + wave * 0.8 + sky - G) * q; B += (66 - 16 * deep + wave * 0.9 + sky * 1.15 - B) * q
          if (m < 0.03) { R += 14; G += 20; B += 20 }
        }
      }
    }
    // Ejder halkası: koyu bazalt döşeme, kenarında kor çizgisi
    if (abs(x - RUNE[0]) < RUNE[2] + 60 && abs(y - RUNE[1]) < RUNE[3] + 60) {
      const e = hypot((x - RUNE[0]) / RUNE[2], (y - RUNE[1]) / RUNE[3]) + N(x, y, 60) * 0.09, [id, joint] = cellAt(x, y), k = clamp((1.03 - e + id * 0.09) * 16)
      if (k > 0) {
        const m = (mirror(floor(x), 364) + mirror(floor(y), 315) * 364) * 3, s = 0.38 + 0.62 * clamp(joint * 5.5), v = 1.12 + N(x, y, 70) * 0.5, ring = Math.exp(-(((e - 0.86) / 0.022) ** 2)) + Math.exp(-(((e - 0.5) / 0.02) ** 2)) * 0.8, ash = 9 * rnd()
        const r = (town[m] * v * 0.92 + 8 + ash) * s, g = (town[m + 1] * v * 0.8 + 5 + ash) * s, b = (town[m + 2] * v * 0.78 + 6 + ash) * s, hot = ring * (0.55 + 0.45 * clamp(N(x, y, 45) * 4 + 0.5))
        R += (r + (214 - r) * hot - R) * k; G += (g + (84 - g) * hot - G) * k; B += (b + (22 - b) * hot - B) * k
      }
    }
    // Mezarlık: çiğnenmiş koyu toprak, seyrek ot, kapıdan lahde çakıllı taş yol
    if (x > GRAVE[0] - 60 && x < GRAVE[2] + 60 && y > GRAVE[1] - 60 && y < GRAVE[3] + 90) {
const F = YARDFENCE, d = inYard(x, y), k = clamp((d + 16 + N(x, y, 60) * 60) / 40)
      const gr = (rnd() - 0.5) * 15 + N(x, y, 7) * 20 + N(x, y, 22) * 18, moss = clamp(N(x + 300, y, 130) * 3.4 + N(x, y, 30) * 1.4 + 0.1)
      if (k > 0) { const r = 74 + gr - 14 * moss, g = 70 + gr + 6 * moss, b = 58 + gr - 8 * moss; R += (r - R) * k * 0.86; G += (g - G) * k * 0.86; B += (b - B) * k * 0.86 }
      const u = min(toLine(F.yol, x, y), toLine(F.kol, x, y) + 14, hypot(x - F.lahit[0], (y - F.lahit[1] - 55) * 1.45) - 95 + N(x, y, 90) * 50)
      const [id, joint] = cellAt(x, y), e = u + N(x, y, 40) * 42 + id * 36
      if (e < 50) { const m = (mirror(floor(x), 364) + mirror(floor(y), 315) * 364) * 3, s = 0.36 + 0.64 * clamp(joint * 5.5), v = 1.22 + N(x, y, 60) * 0.5; R = (town[m] * v * 0.94 + 8 + gr * 0.3) * s + 4; G = (town[m + 1] * v * 0.97 + 9 + gr * 0.3) * s + 4; B = (town[m + 2] * v + 10 + gr * 0.3) * s + 4 }
    }
    img.data[p] = max(0, min(255, R)); img.data[p + 1] = max(0, min(255, G)); img.data[p + 2] = max(0, min(255, B)); img.data[p + 3] = 255
  }
  c.putImageData(img, 0, 0)
  c.scale(S, S); c.translate(-X0, -Y0)

  // Bütün haritanın su maskesi: 16 birimlik hücreler, sırayla kuru/ıslak uzunlukları.
  const nx = W / 16, ny = H / 16, runs = []
  { let on = 0, n = 0
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = i * 16, y = j * 16
      const stream = y > 1150 && y < 9900 && abs(x - river(y)) < bank(y) + 2 && !crossing(x, y), w = +(stream || water(x, y) > 0.05)
      if (w === on) n++; else { runs.push(n); n = 1; on = w }
    }
    runs.push(n) }
  // Bataklığın sığ suyu: yürünür, ayaklar suya girer.
  const mire = []
  { let on = 0, n = 0
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const w = +(bog(i * 16, j * 16) > 0.04); if (w === on) n++; else { mire.push(n); n = 1; on = w } }
    mire.push(n) }

  // ---- Eşyalar: alandaki eski ağaç ve kayalar kalkar, mezarlar ve yıkıntılar gelir.
  const scene = JSON.parse(fs.readFileSync('terrain/source/scene-taban.json', 'utf8')), layout = scene.layout
  const UC = JSON.parse(fs.readFileSync('terrain/uc.json', 'utf8')), wide = (id) => UC[id][7]
  const spawn = [...fs.readFileSync('areas.js', 'utf8').match(/const GUARDS = \[[\s\S]*?\n\]/)[0].matchAll(/\[(\d{4,5}), (\d{4,5})\]/g)].map((m) => [+m[1], +m[2]])
  const kept = scene.forest.filter(([t, x, y, w]) => t >= 60 || t === 7 && water(x, y) < -0.3 && land(x, y) < 0.35 || t !== 7 && (water(x, y) < -0.3 && land(x, y) < 0.6 && water(x - w * 0.3, y) < -0.1 && water(x + w * 0.3, y) < -0.1 && !(x > 10000 && y > 7900 && trail(x, y - w * 0.1) < 100 + w * 0.3)))
  const added = [], KIND = { a: 4, k: 5, s: 7, b: 8 }
  const put = (id, x, y, w = wide(id)) => added.push([KIND[UC[id][8]], round(x), round(y), round(w), 0, 0, 11, id])
  const dry = (x, y, r) => [[0, 0], [r, 0], [-r, 0], [0, -r * 0.6], [0, r * 0.3]].every(([a, b]) => water(x + a, y + b) < -0.3)
  const tall = (id) => (wide(id) * UC[id][4]) / UC[id][3] * 0.7
  // Bekçi gruplarının çevresi boş kalır; uzun eşya yaratığın önüne gelmez.
  const open_ = (id, x, y, w) => spawn.every(([a, b]) => { const u = (x - a) / (360 + w * 0.35), v = y - b; return hypot(u, v / (v < 0 ? 280 : 260 + tall(id))) > 1 })
  const free = (id, x, y, w = wide(id), gap = 0.5) => dry(x, y, w * 0.45) && mountGap(x, y - w * 0.2) > w * 0.3 && land(x, y) > 0.7 && trail(x, y - w * 0.08) > 70 + w * (UC[id][8] === 'a' ? 0.22 : 0.45) && open_(id, x, y, w) && hypot((x - 13800) / 900, (y - 11400) / 560) > 1 && added.every((o) => hypot(o[1] - x, (o[2] - y) * 1.35) > (o[3] * (o[0] === 7 ? 0.3 : 1) + w) * gap)
  // Zindan kapısının önü: iki yanda dikilitaş ve yeşil ateş, simetrik. Meydanda başka hiçbir şey yok.
  const [gx_, gy_] = CRYPT.gate
  for (const [a, b] of [[-420, 215], [20, 370]]) { put('yesilates', gx_ + a, gy_ + b, 95); put('dikilitas_', gx_ + a - 215, gy_ + b + 120, 150) }
  // Yarısı kuma gömülü kral başı doğudaki kayalığa yaslanır.
  put('kralbasi', 14090, 9470, 360)
  const inside_ = (n) => { const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * n; return [CRYPT.isle[0] + cos(a) * r * CRYPT.isle[2], CRYPT.isle[1] + sin(a) * r * CRYPT.isle[3]] }
  const spots = []
  for (const parts of [
    [['colcadir', 0, 0], ['kervan_', 290, 40], ['halilar', -30, 150], ['kupler', 130, 140], ['colsandik', -165, 90]],
    [['palmiyeler', 0, 0], ['palmiyecik', 180, 60], ['kaktus', -160, 50], ['altinkup', 60, 120]],
    [['kizilkaya', 0, 0], ['kumkaya', 220, 60], ['uzunkaktus', -190, 40]],
    [['kizilkaya', 0, 0], ['coltas', 210, 50], ['kaktus', -200, 60]],
  ]) {
    let best = null, bv = -1e9
    for (let i = 0; i < 6000; i++) {
      const [x, y] = inside_(1), v = min(1200, ...spots.map(([a, b]) => hypot(a - x, (b - y) * 1.3))) - min(400, trail(x, y + 200)) * 0.9
      if (v > bv && parts.every(([id, a, b]) => free(id, x + a, y + b))) { bv = v; best = [x, y] }
    }
    if (!best) { console.log('çöl sahnesi sığmadı', parts[0][0]); continue }
    spots.push(best); for (const [id, a, b] of parts) put(id, best[0] + a, best[1] + b)
  }
  const few = (n, ids, lo, hi, gap) => { for (let i = 0, k = 0; i < 9000 && k < n; i++) { const [x, y] = inside_(1.05), id = pick(ids), w = wide(id) * span(lo, hi); if (free(id, x, y, w, gap)) { put(id, x, y, w); k++ } } }
  few(5, ['palmiye', 'palmiyeler', 'palmiye'], 0.85, 1.1, 0.75); few(3, ['akasya'], 0.8, 1.05, 0.9); few(6, ['uzunkaktus', 'kaktus'], 0.8, 1.15, 1); few(7, ['kumkaya', 'coltas'], 0.7, 1.15, 0.9)
  for (let i = 0, k = 0; i < 9000 && k < 80; i++) { const [x, y] = inside_(1.08), id = pick(['colot', 'colot', 'colcali', 'palmiyecik']), w = wide(id) * span(0.65, 1.05); if (dry(x, y, 50) && mountGap(x, y) > 70 && land(x, y) > 0.6 && inOval(x, y, CRYPT.glade) > 1.35 && trail(x, y) > 62 && spawn.every(([a, b]) => hypot(a - x, (b - y) * 1.4) > 120) && added.every((o) => hypot(o[1] - x, (o[2] - y) * 1.4) > o[3] * 0.4 + 70)) { put(id, x, y, w); k++ } }
  const forest = [...kept, ...added].sort((a, b) => a[2] - b[2])
  fs.writeFileSync('terrain/scene.json', JSON.stringify({ ...scene, forest, sea: runs, bog: mire }))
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
    const x = span(9700, 15200), y = span(8100, 12350), g = gapAt(x, y), on = g < 62
    if (water(x, y) > -0.1 || (!on && (!inside(x, y) || rnd() < 0.86))) continue
    const r = on && rnd() < 0.12 ? span(8, 15) : span(2, 5.5), v = round(span(118, 168)), sand = land(x, y) > 0.5
    shade(c, x + 2, y + 2, r * 1.6, r, 0.34); oval(c, x, y, r, r * 0.6, sand ? `rgb(${v + 14},${v - 8},${v - 48})` : `rgb(${v - 24},${v - 22},${v - 32})`); oval(c, x - r * 0.2, y - r * 0.2, r * 0.6, r * 0.28, '#fff6dc38')
  }
  for (const [t, x, y, w] of added) { if (t === 7) continue; const r = t < 5 ? 0.2 : 0.42; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.3 + 0.08 * (i % 3); shade(c, x + cos(a) * w * r * 0.5, y - w * 0.03 + sin(a) * w * r * 0.2, w * r * q * 1.9, w * r * q * 0.8, 0.11) } }
  // Kırık döşeme, sazlık ve iskeleler bake.cjs ile aynı çizimden gelir.
  require('./edges.cjs')(c, { reeds: [0, 1, 0, 1], bog: () => -1, BOARDS: CRYPT.boards, clump: (x, y) => N(x + 300, y + 80, 120), forest: [], roadAt: (x, y) => gapAt(x, y) < 46, zoneAt: (x, y) => (y < 9000 && x < 15800 ? 0 : 6), oval, shade, rnd, span, pick, poly, brick, open: (x, y) => inside(x, y), wet: (x, y) => water(x, y) > -0.05 })
  // Nehir dağdan şelaleyle doğar.
  { const z = await loadImage('terrain/source/zemin_demirhane.webp'), [x, y, k] = FORGE; c.drawImage(z, x, y, z.width * k, z.height * k) }
  const rock = await require('./daglar.cjs')(c, S, { W, H, span, rnd, N, shade, FORGE, YARDFENCE })
  { const lm = await loadImage('art/realm.webp'), r = layout[29]; c.drawImage(lm, ...r, ...FALL)
    const st = await loadImage('terrain/source/dag_orman_0.webp'), p3 = await loadImage('terrain/source/dag_orman_3.webp')
    c.drawImage(p3, 6560, 1395 - 330, 330 * p3.width / p3.height, 330); c.drawImage(st, 6590, 1440 - 190, 190 * st.width / st.height, 190)
    for (let j = 40; j < round(1405 / 16); j++) for (let i = round(5925 / 16); i < round(6900 / 16); i++) if (i * 16 < 6620 || j * 16 < 1380) rock[j * nx + i] = 1 }
  // Dağın içinde kalan, dışarıdan ulaşılamayan boşluklar da kapalıdır.
  { const free = new Uint8Array(nx * ny), q = [round(5600 / 16) * nx + round(8000 / 16)]; let at = 0
    const wetAt = new Uint8Array(nx * ny); { let k = 0, on = 0; for (const n of runs) { if (on) wetAt.fill(1, k, k + n); k += n; on ^= 1 } }
    free[q[0]] = 1
    for (let h = 0; h < q.length; h++) for (const d of [1, -1, nx, -nx]) { const v = q[h] + d; if (v >= 0 && v < nx * ny && !free[v] && !rock[v] && (!wetAt[v] || crossings.some(([a, b, w, e]) => abs((v % nx) * 16 - a) < w / 2 && abs(floor(v / nx) * 16 - b) < e / 2))) { free[v] = 1; q.push(v) } }
    for (let i = 0; i < nx * ny; i++) if (!free[i] && !rock[i] && !wetAt[i] && mountGap((i % nx) * 16, floor(i / nx) * 16) < 60) rock[i] = 1
    const line = []; let n = 0, on = 0; for (let i = 0; i < nx * ny; i++) { if (rock[i] === on) n++; else { line.push(n); n = 1; on = rock[i] } } line.push(n)
    const sc = JSON.parse(fs.readFileSync('terrain/scene.json', 'utf8')); sc.rock = line; fs.writeFileSync('terrain/scene.json', JSON.stringify(sc)) }
  const out = await sharp(cv.data(), { raw: { width: TW, height: TH, channels: 4 } }).removeAlpha().raw().toBuffer()
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) await sharp(out, { raw: { width: TW, height: TH, channels: 3 } }).extract({ left: i * 1056, top: j * 1144, width: 1056, height: 1144 }).webp({ quality: 86 }).toFile(`art/zem_${j * 8 + i}.webp`)
  await sharp(out, { raw: { width: TW, height: TH, channels: 3 } }).resize(1700).jpeg().toFile('/tmp/zemin.jpg')
}
main().catch((e) => { console.error(e); process.exitCode = 1 })

// Zemine oturtma: siluet gölgeleri, temas gölgesi, taban geçişi ve bölge rengine uyum.
// settlePixels terrain/bake.cjs ile ortaktır. Tarayıcıya özgü nesne kullanmaz.
const SUN = { x: 0.56, y: 0.27 } // Güneş sol önde. Gölge sağa ve hafif arkaya düşer.
// Her sütunda görselin yere değdiği en alt satır. Havada kalan sütunlar -1 olur.
function footLine(d, w, h, reach) {
  const line = new Int16Array(w).fill(-1)
  for (let x = 0; x < w; x++)
    for (let y = h - 1; y >= h * (1 - reach); y--)
      if (d[(y * w + x) * 4 + 3] > 110) {
        line[x] = y
        break
      }
  return line
}
// Bitki ve kaya resimleri iklime göre değişir: karda kar tutar, lavda kömürleşir.
const isNatural = (t) => t <= 8 || t === 35
function climatePixels(d, w, h, z) {
  const src = Uint8ClampedArray.from(d), reach = Math.max(2, Math.round(h * 0.018))
  for (let i = 0; i < d.length; i += 4) {
    if (!src[i + 3]) continue
    let r = src[i], g = src[i + 1], b = src[i + 2]
    const lum = r * 0.3 + g * 0.59 + b * 0.11, top = Math.max(r, g, b), sat = top ? (top - Math.min(r, g, b)) / top : 0
    // Yosun, yaprak ve ot: yeşil ile sarı arasındaki tonlar.
    const leaf = Math.min(1, Math.max(0, (Math.min(g - b, g - r * 0.84) - 6) / 16)) * Math.min(1, sat * 3)
    const mix = (R, G, B, k) => { r += (R - r) * k; g += (G - g) * k; b += (B - b) * k }
    if (z === 5) mix(lum * 1.5, lum * 0.94, lum * 0.3, leaf * 0.8)
    else if (z === 2) mix(lum * 1.16, lum * 1.02, lum * 0.42, leaf * 0.45)
    else if (z === 3) mix(lum * 0.76, lum * 1.08, lum * 0.92, leaf * 0.5)
    else if (z === 6) {
      // Bataklıkta yapraklar koyu ve donuk
      mix(lum * 0.74, lum * 0.88, lum * 0.56, 0.25 + leaf * 0.6)
      r *= 0.86; g *= 0.86; b *= 0.86
    }
    else if (z === 7) mix(lum * 0.94, lum, lum * 0.95, 0.3 + leaf * 0.45)
    else if (z === 8) {
      const y = Math.floor(i / 4 / w), above = y < reach ? 0 : src[i + 3 - reach * w * 4],
        lit = Math.min(1, Math.max(0, (lum - 52) / 60))
      mix(lum * 0.93, lum, lum * 1.1, 0.6)
      const snow = Math.min(0.94, Math.max(above < 90 ? 0.85 : 0, leaf * (0.35 + lit * 0.7), lit * 0.5))
      const v = 142 + lum * 0.62
      mix(v * 0.95, v * 0.99, v * 1.05, snow)
    } else if (z === 9) {
      mix(lum * 0.92, lum * 0.66, lum * 0.56, 0.5 + leaf * 0.5)
      r *= 0.72; g *= 0.7; b *= 0.72
    } else if (z === 10) {
      mix(lum * 0.92, lum * 0.8, lum * 0.86, 0.5 + leaf * 0.5)
      r *= 0.78; g *= 0.78; b *= 0.8
    } else if (z === 11) {
      mix(lum * 0.74, lum * 0.9, lum * 0.88, 0.55 + leaf * 0.4)
      r *= 0.8; g *= 0.82; b *= 0.84
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b
  }
}
// Aynı ev modeli farklı çatı renkleriyle mahalleye karışır.
function roofPixels(d, t, v) {
  const to = t === 15 ? [150, 78, 58] : [null, [150, 112, 66], [92, 106, 124], [104, 108, 76]][v]
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const r = d[i], g = d[i + 1], b = d[i + 2], lum = r * 0.3 + g * 0.59 + b * 0.11
    const k = t === 15 ? Math.min(1, Math.max(0, (b * 1.09 - r) / 9)) * (lum < 125 ? 1 : 0)
      : Math.min(1, Math.max(0, (r - g * 1.28 - 5) / 13)) * Math.min(1, Math.max(0, (g * 1.5 - (g - b) * 5) / 20)) * (r < 205 ? 1 : 0)
    if (!k) continue
    const q = (lum * 1.12) / (to[0] * 0.3 + to[1] * 0.59 + to[2] * 0.11)
    d[i] = r + (to[0] * q - r) * k; d[i + 1] = g + (to[1] * q - g) * k; d[i + 2] = b + (to[2] * q - b) * k
  }
}
function settlePixels(d, w, h, col, { reach = 0.2, tint = 0.2, light = 0.91, soil = 0.5, wear = 0, climate = 0 } = {}) {
  if (climate) climatePixels(d, w, h, climate)
  const [R, G, B] = col,
    L = (R * 0.3 + G * 0.59 + B * 0.11) || 1,
    foot = footLine(d, w, h, reach)
  for (let x = 0; x < w; x++) {
    const f = foot[x],
      bite = wear * w * (0.5 + 0.3 * Math.sin(x * 0.9) + 0.2 * Math.sin(x * 2.3 + 1))
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4
      if (!d[i + 3]) continue
      let r = d[i], g = d[i + 1], b = d[i + 2]
      const lum = r * 0.3 + g * 0.59 + b * 0.11,
        // Alev, kristal ve kumaş gibi canlı renkler kendi rengini korur.
        vivid = Math.min(1, Math.max(0, (Math.max(r, g, b) - Math.min(r, g, b) - 55) / 75)),
        t = tint * (1 - vivid), k = light + (1 - light) * vivid
      r = (r * (1 - t) + ((lum * R) / L) * t) * k
      g = (g * (1 - t) + ((lum * G) / L) * t) * k
      b = (b * (1 - t) + ((lum * B) / L) * t) * k
      if (f >= 0 && y <= f) {
        const up = (f - y) / w,
          dark = 1 - 0.46 * Math.exp(-up / 0.055),
          m = soil * Math.exp(-up / 0.024)
        r = r * dark * (1 - m) + R * 0.62 * m
        g = g * dark * (1 - m) + G * 0.62 * m
        b = b * dark * (1 - m) + B * 0.62 * m
        if (bite && f - y < bite) d[i + 3] *= (f - y) / bite
      } else if (f >= 0 && wear) d[i + 3] = 0
      d[i] = r; d[i + 1] = g; d[i + 2] = b
    }
  }
  return foot
}
// Gölge şekli iki parça: lineY altı yere değen ayak izi, üstü güneş yönünde yatan gövde.
function castShape(c, mask, bx, by, bw, bh, lineY, flip = 1, contact = false) {
  const cut = Math.max(0.05, Math.min(0.97, (lineY - by) / bh)),
    sh = mask.height * cut
  c.save()
  c.scale(flip, 1)
  c.drawImage(mask, 0, sh, mask.width, mask.height - sh, bx, lineY, bw, bh * (1 - cut))
  if (!contact) {
    c.translate(0, lineY)
    c.transform(1, 0, -SUN.x * flip, SUN.y, 0, 0)
    c.drawImage(mask, 0, 0, mask.width, sh, bx, -bh * cut, bw, bh * cut)
  }
  c.restore()
}
/*RUNTIME*/
const soilCache = [], soilMap = { d: null, w: 400, h: 320 }
function soilOf(z) {
  if (!soilMap.d) {
    const t = document.createElement('canvas')
    t.width = soilMap.w
    t.height = soilMap.h
    const c = t.getContext('2d', { willReadFrequently: true })
    c.imageSmoothingQuality = 'high'
    for (let i = 0; i < 48; i++) c.drawImage(images['zem_' + i], (i % 8) * 50, floor(i / 8) * (320 / 6), 50, 320 / 6)
    soilMap.d = c.getImageData(0, 0, t.width, t.height).data
  }
  if (!soilCache[z]) {
    const sum = [0, 0, 0], s = soilMap.w / W
    let n = 0
    for (let j = -17; j <= 17; j++)
      for (let i = -20; i <= 20; i++) {
        const x = clamp(round(PIN[z][0] * s) + i, 0, soilMap.w - 1),
          y = clamp(round(PIN[z][1] * s) + j, 0, soilMap.h - 1)
        const k = (y * soilMap.w + x) * 4
        for (let q = 0; q < 3; q++) sum[q] += soilMap.d[k + q]
        n++
      }
    soilCache[z] = sum.map((v) => v / n)
  }
  return soilCache[z]
}
// İşlemcide hesaplanan resmi ekran kartının doğrudan kullanacağı biçime çevirir.
// Aksi hâlde her karede her gölge ve yaratık yeniden belleğe kopyalanır.
function toTexture(canvas) {
  if (!window.OffscreenCanvas || !OffscreenCanvas.prototype.transferToImageBitmap) return canvas
  const o = new OffscreenCanvas(canvas.width, canvas.height)
  o.getContext('2d').drawImage(canvas, 0, 0)
  return o.transferToImageBitmap()
}
const maskCache = new Map()
function maskOf(key, img, r, size = 112) {
  let m = maskCache.get(key)
  if (m) return m
  m = document.createElement('canvas')
  m.width = size
  m.height = max(8, round((size * r[3]) / r[2]))
  const c = m.getContext('2d', { willReadFrequently: true })
  c.filter = 'blur(' + size * 0.011 + 'px)'
  c.drawImage(img, ...r, 0, 0, m.width, m.height)
  c.filter = 'none'
  const d = c.getImageData(0, 0, m.width, m.height)
  let low = 0
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = 5; d.data[i + 1] = 9; d.data[i + 2] = 16
    if (d.data[i + 3] > 110) low = floor(i / 4 / m.width) + 1
  }
  c.putImageData(d, 0, 0)
  const height = m.height
  m = toTexture(m)
  m.low = low / height
  if (maskCache.size > 420) maskCache.delete(maskCache.keys().next().value)
  maskCache.set(key, m)
  return m
}
const propSheet = (t) => t >= 60 ? images.walls : (t >= 24 ? images.realm : images.landmarks)
const wetProp = (t) => t === 28 || t === 29
function footDepth(t, w) {
  if (t < 5) return w * (t === 4 ? 0.13 : 0.07)
  if (t === 9 || t === 44 || t === 45) return w * 0.12
  if (t >= 12 && t <= 17) return w * 0.27
  if (t === 40) return w * 0.12
  if (t === 42) return w * 0.05
  return w * 0.15
}
// Dibi otla, taşla veya karla kapatılmış, zeminin rengine yaklaştırılmış obje resmi.
const settled = new Map()
function settledProp(t, z, px, v = 0) {
  const r = SCENE.layout[t],
    width = min(r[2], px < 112 ? 128 : px < 216 ? 224 : px < 320 ? 336 : 9999),
    key = ((t * 8 + v) * 16 + z) * 10000 + width
  let s = settled.get(key)
  if (s) return s
  const h = round((width * r[3]) / r[2]), pad = ceil(width * 0.06), col = soilOf(z)
  const c0 = document.createElement('canvas')
  c0.width = width
  c0.height = h
  const a = c0.getContext('2d', { willReadFrequently: true })
  a.imageSmoothingQuality = 'high'
  a.drawImage(propSheet(t), ...r, 0, 0, width, h)
  const d = a.getImageData(0, 0, width, h),
    built = (t >= 12 && t <= 17) || (t >= 40 && t <= 47) || t >= 60
  if (v) roofPixels(d.data, t, v)
  const foot = settlePixels(d.data, width, h, col, {
    reach: t < 5 ? 0.12 : built ? 0.3 : 0.24,
    tint: z ? 0.24 : 0.12,
    light: z ? 0.88 : 0.94,
    climate: isNatural(t) ? z : 0,
    soil: built ? 0.3 : 0.55,
    wear: built || wetProp(t) ? 0 : 0.022,
  })
  a.putImageData(d, 0, 0)
  const tile = document.createElement('canvas')
  tile.width = width + 2 * pad
  tile.height = h + pad
  const c = tile.getContext('2d')
  c.drawImage(c0, pad, 0)
  if (!wetProp(t)) skirt(c, foot, width, pad, col, z, built, t)
  s = { tile: toTexture(tile), pad, width, h }
  if (settled.size > 170) settled.delete(settled.keys().next().value)
  settled.set(key, s)
  return s
}
// Yeni bir ağaç veya ev ilk göründüğünde hazırlanması birkaç milisaniye sürer.
// Kare başına süre sınırı vardır. Sırası gelmeyen obje o kareyi ham veya başka boydaki resmiyle geçer.
let craftFrame = -1, craftLeft = 0
const rawProps = new Map()
function propTile(t, z, px, v = 0) {
  const r = SCENE.layout[t], width = min(r[2], px < 112 ? 128 : px < 216 ? 224 : px < 320 ? 336 : 9999),
    base = ((t * 8 + v) * 16 + z) * 10000, ready = settled.get(base + width)
  if (ready) return ready
  if (craftFrame !== frameCount) { craftFrame = frameCount; craftLeft = frameCount < 3 ? 1e9 : 5 }
  if (craftLeft > 0) {
    const from = performance.now(), made = settledProp(t, z, px, v)
    craftLeft -= performance.now() - from
    return made
  }
  for (const w of [128, 224, 336, r[2]]) { const s = settled.get(base + w); if (s) return s }
  let raw = rawProps.get(t)
  if (!raw) {
    const c = document.createElement('canvas')
    c.width = 224; c.height = round((224 * r[3]) / r[2])
    c.getContext('2d').drawImage(propSheet(t), ...r, 0, 0, c.width, c.height)
    rawProps.set(t, raw = { tile: c, pad: 0, width: 224, h: c.height })
  }
  return raw
}
function skirt(c, foot, w, pad, col, z, built, t) {
  let seed = t * 7919 + 13
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
    tone = (k, g = 0) => 'rgb(' + col.map((v, i) => round(min(255, v * k + (i === 1 ? g : i === 0 ? g * 0.7 : 0)))).join() + ')',
    step = max(1.5, w * 0.0085)
  if (!z && built) return
  for (let x = step; x < w - 1; x += step * (0.6 + rand())) {
    const f = foot[floor(x)]
    if (f < 0) continue
    const clump = 0.5 + 0.5 * sin(x / w * 23 + t) * sin(x / w * 9 + t * 2)
    if (rand() > 0.35 + clump * 0.65) continue
    const px = pad + x, py = f + w * (rand() * 0.022 - 0.004)
    if (z === 8) {
      // Dibe birikmiş yumuşak kar. Zemin rengine eriyen düzensiz öbekler.
      const s = w * (0.018 + rand() * 0.04), g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, 'rgba(' + col.map((v) => round(min(255, v * 1.1))).join() + ',.85)')
      g.addColorStop(0.5, 'rgba(' + col.map((v) => round(min(255, v * 1.04))).join() + ',.5)')
      g.addColorStop(1, 'rgba(' + col.map(round).join() + ',0)')
      c.save(); c.translate(px, py - s * 0.1); c.scale(s, s * 0.42)
      c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
      continue
    }
    if (z >= 9 ? rand() < 0.45 : rand() < 0.1) {
      const s = w * (0.007 + rand() * 0.015)
      c.fillStyle = tone(0.45)
      c.beginPath(); c.ellipse(px, py + s * 0.3, s * 1.1, s * 0.55, 0, 0, T); c.fill()
      c.fillStyle = tone(0.85 + rand() * 0.5, 4)
      c.beginPath(); c.ellipse(px - s * 0.1, py, s, s * 0.5, 0, 0, T); c.fill()
      continue
    }
    if (z < 8) for (let k = 0; k < 4; k++) {
      const u = px + (rand() - 0.5) * w * 0.02, b = py + rand() * w * 0.008,
        hh = w * (0.016 + rand() * 0.03) * (0.6 + clump * 0.6), lean = (rand() - 0.42) * hh * 0.95
      c.fillStyle = tone([0.55, 0.8, 1.05, 1.3][k], k * 4)
      c.beginPath()
      c.moveTo(u - w * 0.0032, b)
      c.quadraticCurveTo(u + lean * 0.2, b - hh * 0.6, u + lean, b - hh)
      c.quadraticCurveTo(u + lean * 0.4 + w * 0.002, b - hh * 0.5, u + w * 0.0032, b)
      c.fill()
    }
  }
}
// Komşu kareden taşan, kenara değen küçük kopuk parçaları siler.
function trimStray(d, n) {
  const seen = new Uint8Array(n * n), total = n * n
  for (let e = 0; e < n * 4; e++) {
    const q = e % n, start = [q, (n - 1) * n + q, q * n, q * n + n - 1][floor(e / n)]
    if (seen[start] || d[start * 4 + 3] < 20) continue
    const list = [start]
    seen[start] = 1
    for (let i = 0; i < list.length; i++) {
      const p = list[i], x = p % n
      for (const v of [x ? p - 1 : -1, x < n - 1 ? p + 1 : -1, p - n, p + n])
        if (v >= 0 && v < total && !seen[v] && d[v * 4 + 3] >= 20) { seen[v] = 1; list.push(v) }
    }
    if (list.length < total * 0.025) for (const p of list) d[p * 4 + 3] = 0
  }
}
// Yaratık zeminden ayrılsın: karşıtlık ve doygunluk artar, üst kenara ışık, dış kenara koyu çizgi gelir.
const rimOf = (z) => (z === 8 ? [214, 240, 255] : z === 10 ? [255, 176, 132] : z === 9 ? [255, 190, 120] : z === 11 ? [168, 240, 236] : z === 6 || z === 7 ? [206, 236, 196] : [255, 236, 190])
function standOut(d, w, h, z) {
  const A = new Uint8Array(w * h), step = Math.max(1, Math.round(w / 110)), rim = rimOf(z), dark = z === 10 || z === 8 ? 1 : 0.6
  for (let i = 0; i < A.length; i++) A[i] = d[i * 4 + 3]
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : A[y * w + x])
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, a = A[y * w + x]
      if (a > 60) {
        let r = d[i], g = d[i + 1], b = d[i + 2]
        const snow = z === 8, l = r * 0.3 + g * 0.59 + b * 0.11, k = snow ? 1.14 : 1.1 + 0.12 * dark, lift = snow ? -44 : 5 + 9 * dark
        r = (l + (r - l) * 1.2) * k + lift; g = (l + (g - l) * 1.2) * k + lift; b = (l + (b - l) * 1.2) * k + lift
        // Işık sol üstten: o yönde boşluk varsa kenar parlar.
        const open = 255 * 3 - at(x - step, y - 2 * step) - at(x, y - 2 * step) - at(x - 2 * step, y - step)
        const e = Math.min(1, Math.max(0, open / 765 - 0.12)) * (z === 8 ? 0.4 : 0.42 + 0.26 * dark) * (a / 255)
        d[i] = r + (rim[0] - r) * e; d[i + 1] = g + (rim[1] - g) * e; d[i + 2] = b + (rim[2] - b) * e
      }
      if (a < 200) {
        const near = Math.max(at(x - step, y), at(x + step, y), at(x, y - step), at(x, y + step))
        const o = (near * (z === 8 ? 0.86 : 0.62) - a) / 255
        if (o > 0.04) {
          const na = a / 255 + o, q = a / 255 / na
          d[i] = d[i] * q + 8 * (1 - q); d[i + 1] = d[i + 1] * q + 7 * (1 - q); d[i + 2] = d[i + 2] * q + 10 * (1 - q); d[i + 3] = na * 255
        }
      }
    }
}
// Mezarlık bekçileri hazır çizimleri kendi renkleriyle kullanır: 13 ejder, 14 zincirli, 15 öfkeli.
const SKINS = { 13: [[12, 34, 34], [150, 196, 158], 0.62], 14: [[10, 24, 36], [142, 186, 200], 0.42], 15: [[44, 10, 10], [240, 196, 160], 0.5] }
function dressBeast(d, n, z) {
  const pair = SKINS[z]
  if (pair) for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const l = min(1, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 215), k = pair[2]
    for (let q = 0; q < 3; q++) d[i + q] += (pair[0][q] + (pair[1][q] - pair[0][q]) * l ** 1.3 - d[i + q]) * k
  }
  settlePixels(d, n, n, soilOf(min(z, 11)), { reach: 0, tint: 0.05, light: 1 })
  standOut(d, n, n, min(z, 11))
}
// Yaratık kareleri: ayak ucu ölçülür, renk bölgeye uydurulur.
const beastCache = new Map()
function beastFrame(frame, action, z) {
  const key = (frame * 2 + Number(action)) * 16 + z
  let s = beastCache.get(key)
  if (s) return s
  const pack = images['pack' + (floor(frame / 16) + (action ? 2 : 0))], cell = pack.width / 4,
    r = [(frame % 4) * cell, (floor(frame / 4) % 4) * cell, cell, cell]
  const tile = document.createElement('canvas')
  tile.width = tile.height = cell
  const c = tile.getContext('2d', { willReadFrequently: true })
  c.drawImage(pack, ...r, 0, 0, cell, cell)
  const d = c.getImageData(0, 0, cell, cell)
  trimStray(d.data, cell)
  dressBeast(d.data, cell, z)
  c.putImageData(d, 0, 0)
  const mask = maskOf('b' + frame + (action ? 'a' : ''), tile, [0, 0, cell, cell], 96)
  s = { tile: toTexture(tile), mask, low: mask.low }
  if (beastCache.size > 140) beastCache.delete(beastCache.keys().next().value)
  beastCache.set(key, s)
  return s
}
const beastBase = (frame, action, z, gait) =>
  gait === 'wing' || gait === 'spirit' ? 0.19 : 1 - beastFrame(frame, action, z).low + 0.075
function heroSprite() {
  return G.worn[3] && items[G.worn[3]].baseId !== 'robe' ? 'mage2' : 'mage'
}
function castOne(c, o, contact) {
  if (Koru.shadow(c, o, contact) || canliTurler[o.species]?.shadow(c, o, contact)) return
  if (o.kind === 'land') {
    if (o.t >= 60) return // Surun gölgesi zemine işlenmiştir.
    const { t, w, f } = o, r = SCENE.layout[t], h = (w * r[3]) / r[2]
    if (t === 28) return
    castShape(c, maskOf('p' + t, propSheet(t), r), -w / 2, -h, w, h, -footDepth(t, w), f ? -1 : 1, contact)
  } else if (o.kind === 'person') {
    const { t, w } = o
    if (t === 22) castShape(c, maskOf('p43', images.realm, SCENE.layout[43]), -w / 2, -w * 0.996, w, w * 0.996, -w * 0.2, 1, contact)
    else if (t === 23) castShape(c, maskOf('scroll', images.forge, [221, 628, 803, 626]), -w / 2, -w * 0.78, w, w * 0.78, -w * 0.12, 1, contact)
    else {
      const id = [1, 2, 3, 0][t - 18], h = w * 1.035
      castShape(c, maskOf('s' + id, images.stalls, [(id % 2) * 610, floor(id / 2) * 630, 610, 630]), -w / 2, -h, w, h, -w * 0.2, 1, contact)
    }
  } else if (o.kind === 'box') {
    c.fillStyle = '#050910'
    c.beginPath()
    c.moveTo(-25, 3); c.lineTo(22, 5); c.lineTo(32, -8)
    if (!contact) { c.lineTo(50, -18); c.lineTo(0, -16) }
    c.lineTo(-25, -8)
    c.fill()
  } else if (o === G) {
    const idx = o.d * 30 + (o.pose || 0), img = images[heroSprite()], n = img.width / 10
    const m = maskOf(heroSprite() + idx, img, [(idx % 10) * n, floor(idx / 10) * n, n, n], 96)
    castShape(c, m, -120, -184, 240, 240, -9, 1, contact)
  } else {
    const { frame, gait, skin } = artIndex[o.species], hue = skin || G.zone, u = 138 * o.size, face = o.face || 1
    const mask = o.shade || beastFrame(frame, !!o.striking, hue).mask
    const age = o.dead ? now - o.died : 0
    if (o.dead) c.globalAlpha *= clamp(1.7 - age * 0.85, 0, 1)
    const lift = flightHeight(gait) * o.size
    if (lift || o.dead) {
      if (contact) return
      c.translate((lift + u * 0.1) * SUN.x, -lift * SUN.y)
      c.scale(face * 0.86, 0.36)
      c.globalAlpha *= lift ? 0.8 : 1
      c.drawImage(mask, -u / 2, -u / 2, u, u)
    } else {
      const sy = beastBase(frame, !!o.striking, hue, gait)
      castShape(c, mask, -u / 2, -u * (1 - sy), u, u, -u * 0.075, face, contact)
    }
  }
}
// Ekranı kaplayan yarı saydam katmanların yalnız dolu hücreleri çizilir.
const CX = 20, CY = 14
function cellMap() {
  const on = new Uint8Array(CX * CY)
  return {
    on,
    clear() { on.fill(0) },
    // Dünya koordinatında dikdörtgen işaretler.
    mark(x0, y0, x1, y1) {
      const sx = (CX * camera.k) / view.w, sy = (CY * camera.ky) / view.h
      const a = max(0, floor((x0 - camera.x) * sx)), b = min(CX - 1, floor((x1 - camera.x) * sx))
      const c = max(0, floor((y0 - camera.y) * sy)), d = min(CY - 1, floor((y1 - camera.y) * sy))
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) on[j * CX + i] = 1
    },
    // Hücre kenarları tam piksele ve tam doku noktasına oturur, ek yeri görünmez.
    blit(c, layer, W2, H2) {
      const X = (i) => round((i * layer.width) / CX), Y = (j) => round((j * layer.height) / CY),
        u = W2 / layer.width, v = H2 / layer.height
      for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) {
        if (!on[j * CX + i]) continue
        let e = i
        while (e < CX && on[j * CX + e]) e++
        const x = X(i), y = Y(j), w = X(e) - x, h = Y(j + 1) - y
        c.drawImage(layer, x, y, w, h, x * u, y * v, w * u, h * v)
        i = e
      }
    },
  }
}
const shadeCells = cellMap()
// Bütün yatan gölgeler tek katmanda birleşir. Üst üste gelince iki kat kararmaz.
const shadeLayer = document.createElement('canvas')
function castShadows(list) {
  const q = [0.24, 0.3, 0.36][G.opts.quality], sw = ceil(cv.width * q), sh = ceil(cv.height * q)
  if (shadeLayer.width !== sw || shadeLayer.height !== sh) {
    shadeLayer.width = sw
    shadeLayer.height = sh
  }
  const night = clamp((cos(((G.clock - 4500) * T) / 5400) + 0.48) * 0.73, 0, 1),
    s = shadeLayer.getContext('2d'), m = ctx.getTransform()
  shadeCells.clear()
  const pass = (c, contact) => {
    for (const o of list) {
      if (!contact) {
        // Güneş sağ alttan gelir, gölge sağ üste yatar. Pay bırakılmış dış sınır.
        const land = o.kind === 'land', r = land && SCENE.layout[o.t], b = o.w || 150 * (o.size || 1), tall = land ? (o.w * r[3]) / r[2] : b * 1.1
        if (canliTurler[o.species]?.ready()) shadeCells.mark(o.x - b * 0.72, o.y - b * 0.76, o.x + b * 0.72, o.y + b * 0.65)
        else shadeCells.mark(o.x - b * 0.55, o.y - tall * 0.3 - b * 0.3, o.x + b * 0.55 + tall * 0.58, o.y + b * 0.06 + 8)
      }
      c.save()
      c.translate(o.x, o.y)
      c.scale(1, 1 / camera.pitch)
      castOne(c, o, contact)
      c.restore()
    }
  }
  s.setTransform(1, 0, 0, 1, 0, 0)
  s.clearRect(0, 0, sw, sh)
  s.setTransform(m.a * q, 0, 0, m.d * q, m.e * q, m.f * q)
  // Dibe yapışık temas gölgesi de aynı katmandadır. Ana ekrana ikinci bir tur çizilmez.
  s.globalAlpha = 0.8
  pass(s, false)
  s.globalAlpha = 1
  s.translate(2, 3)
  pass(s, true)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = (G.zone === 8 ? 0.52 : [3, 4, 6, 7, 11].includes(G.zone) ? 0.88 : 0.72) * (1 - 0.5 * night) * (weather ? 0.62 : 1)
  shadeCells.blit(ctx, shadeLayer, cv.width, cv.height)
  ctx.restore()
}

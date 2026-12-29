// Doğal yerleşim: korular, kayalıklar ve bölgeye özgü küçük sahneler.
// Av alanları açık kalır. Yoğunluk açıklıkların kenarında başlar, içeri doğru artar.
module.exports = function ({ yard, bog, roadAt, W, H, N, rnd, span, pick, zoneAt, townDist, wet, open, free, reservedNear, sites }) {
  const { hypot, round, cos, sin, PI, max, abs } = Math
  const out = [], solid = sites.map((s) => s.slice())
  const add = (t, x, y, w, f = rnd() > 0.5) => {
    const o = [t, round(x), round(y), round(w), +!!f]
    out.push(o)
    solid.push(o)
  }
  function fits(t, x, y, w, gap, z) {
    if (x < 90 || y < 90 || x > W - 90 || y > H - 40 || (z && zoneAt(x, y) !== z)) return false
    if (townDist(x, y) < 1.22 || townDist(x, y - w * 0.4) < 1.12) return false
    for (const k of [-0.42, 0, 0.42]) if (wet(x + k * w, y) || free(x + k * w, y) || free(x + k * w, y - w * 0.25)) return false
    // Suda yalnız ölü ağaç, kütük ve kazıklı kulübe durur.
    if (![4, 36, 37].includes(t) && [-0.3, 0, 0.3].some((k) => bog(x + k * w, y) > -0.08)) return false
    if (free(x, y - 160) || reservedNear(x, y, max(176, w * 0.5 + 70))) return false
    for (const [, a, b, c] of solid) if (hypot(a - x, (b - y) * 1.55) < (w + c) * 0.5 * gap) return false
    return true
  }
  // Ağaç türleri büyük lekeler halinde değişir. İlk tür baskındır.
  const land = {
    1: { trees: [1, 3], rock: 0.27, open: 0.3 },
    2: { trees: [1, 3], rock: 0.33, open: 0.3 },
    3: { trees: [4, 0], rock: 0.27, open: 0.32 },
    4: { trees: [0, 2], rock: 0.2, open: 0.28 },
    5: { trees: [35, 3], rock: 0.16, open: 0.3 },
    6: { trees: [4, 1], rock: 0.36, open: 0.3 },
    7: { trees: [4, 0], rock: 0.24, open: 0.32 },
    8: { trees: [0, 2], rock: 0.1, open: 0.3 },
    9: { trees: [4, 4], rock: -0.06, open: 0.28 },
    10: { trees: [4, 4], rock: 0.04, open: 0.31 },
  }
  // Sahneler: parçaları birbirini açıklayan küçük kompozisyonlar. [tür, dx, dy, en, yön]
  const scenes = {
    1: [
      [2, [[10, 0, 0, 215, 0], [1, -215, -120, 300]]],
      [2, [[5, 0, 0, 330], [5, 215, 62, 190], [3, -190, -70, 270]]],
    ],
    2: [
      [4, [[31, -118, 0, 236, 0], [31, 118, 0, 236, 0], [30, 330, 30, 170, 0]]],
      [2, [[10, 0, 0, 220, 1], [30, 205, -40, 185, 0], [1, -240, -110, 310]]],
    ],
    3: [
      [3, [[24, 0, 0, 330, 0], [25, 325, 26, 300, 0], [8, -265, 50, 190, 0], [26, 130, 130, 130, 0]]],
      [2, [[27, 0, 0, 270, 0], [4, -255, -90, 330]]],
      [2, [[25, 0, 0, 310, 1], [8, 280, 40, 200, 0]]],
    ],
    4: [
      [3, [[33, 0, 0, 280, 0], [0, -230, -120, 270], [0, 235, -90, 300], [5, 250, 90, 190]]],
      [3, [[5, 0, 0, 400], [5, 280, 60, 270], [2, -240, -70, 320]]],
    ],
    5: [
      [4, [[34, 0, 0, 235, 0], [5, -235, -30, 300], [35, 220, -90, 330]]],
    ],
    6: [
      [3, [[36, 0, 0, 340, 0], [37, 265, 90, 150, 0], [4, -285, -40, 320]]],
      [8, [[37, 0, 0, 185], [4, 205, -80, 300]]],
    ],
    7: [
      [4, [[38, -210, 0, 200, 0], [38, 0, 0, 200, 0], [38, 210, 0, 200, 0], [38, -105, 150, 200, 0], [38, 105, 150, 200, 0], [4, 390, -30, 310]]],
      [2, [[39, 0, 0, 330, 0], [38, -290, 60, 190, 0], [38, 290, 60, 190, 0]]],
      [3, [[8, -180, 0, 215, 0], [8, 30, -12, 235, 0], [8, 240, 6, 200, 0]]],
    ],
    8: [
      [4, [[49, 0, 0, 400, 0], [5, -300, 30, 270], [5, 290, 50, 230, 1], [2, 310, -120, 300]]],
      [1, [[48, 0, 0, 380, 0], [5, -270, 60, 230]]],
    ],
    9: [
      [6, [[50, 0, 0, 390], [5, -290, 10, 310], [5, 285, 40, 260, 1]]],
    ],
    10: [
      [4, [[41, -262, 0, 215, 0], [42, 0, -8, 325, 0], [42, 322, -8, 325, 0], [5, 560, 20, 210]]],
      [2, [[38, 0, 0, 200, 0], [38, 208, 0, 200, 0], [4, -240, -30, 310]]],
    ],
  }
  const centers = []
  for (const [zone, list] of Object.entries(scenes))
    for (const [count, parts] of list)
      for (let n = 0, tries = 0; n < count && tries < 9000; tries++) {
        const x = span(300, W - 300), y = span(300, H - 200)
        if (zoneAt(x, y) !== +zone || (open(x, y) && rnd() > 0.12)) continue
        // Oyuncunun görebileceği yerde, açıklığın hemen kıyısında dursun.
        if (tries < 7000 && ![[0, 330], [0, -380], [390, 0], [-390, 0]].some(([a, b]) => open(x + a, max(0, Math.min(H - 1, y + b))))) continue
        if (centers.some(([a, b]) => hypot(a - x, (b - y) * 1.4) < 860)) continue
        if (!parts.every(([t, a, b, w]) => fits(t, x + a, y + b, w, 0.5, +zone))) continue
        centers.push([x, y])
        for (const [t, a, b, w, f] of parts) add(t, x + a, y + b, w * (f === undefined ? span(0.92, 1.1) : 1), f)
        n++
      }
  for (let i = 0; i < 42000; i++) {
    const x = rnd() * W, y = rnd() * H
    if (townDist(x, y) < 1.22) continue
    const z = zoneAt(x, y), l = land[z], edge = !open(x, y),
      grove = N(x, y, 610) * 1.3 + N(x + 900, y + 300, 190) * 0.55
    if (grove < (edge ? -0.13 : l.open)) continue
    if (!edge && rnd() < 0.45) continue
    const craggy = N(x + 4000, y + 2000, 470) + N(x + 70, y, 150) * 0.25 > l.rock,
      core = Math.min(1, max(0, (grove + 0.13) / 0.5))
    if (craggy) {
      // Büyük kütle, eteğinde küçülen kayalar. Hepsi aynı yöne yatar.
      const w = span(230, 330) * (0.8 + core * 0.55), dirc = N(x, y, 1500) > 0
      if (!fits(5, x, y, w, 0.78, 0)) continue
      add(5, x, y, w, dirc)
      for (let k = 0; k < 2; k++) {
        const s = w * span(0.45, 0.68), a = x + (dirc ? -1 : 1) * w * span(0.5, 0.72) * (k ? -1 : 1), b = y + w * span(0.06, 0.24)
        if (rnd() < 0.7 && fits(5, a, b, s, 0.5, 0)) add(5, a, b, s, dirc)
      }
    } else {
      const s = N(x + 2000, y + 5000, 820) + (rnd() - 0.5) * 0.16,
        t = l.trees[s > (z === 6 ? 0.2 : 0.1) ? 1 : 0],
        w = { 0: 215, 1: 310, 2: 300, 3: 260, 4: 290, 35: 320 }[t] * (0.7 + core * 0.4) * span(0.86, 1.14)
      if (fits(t, x, y, w, t === 0 ? 0.62 : t === 4 ? 0.88 : 0.7, 0)) add(t, x, y, w)
    }
  }
  // Şehir bahçeleri: ağaçlar yalnız avludaki toprakta, evlerin arkasında ve sur dibinde.
  const garden = []
  for (let i = 0, n = 0; i < 9000 && n < 50; i++) {
    const x = span(6250, 9750), y = span(3700, 6700), d = townDist(x, y), w = span(165, 250) * (0.85 + 0.3 * rnd())
    // Meydanın çevresi ve pazar yeri açık kalır.
    if (hypot((x - 8000) / 800, (y - 5200) / 520) < 1.32 || hypot((x - 8500) / 480, (y - 5860) / 260) < 1) continue
    if (d > 0.9 || !yard(x, y) || ![[-60, 0], [60, 0], [0, 45], [0, -70], [-95, -60], [95, -60]].every(([a, b]) => !roadAt(x + a, y + b))) continue
    if (N(x + 40, y + 900, 260) + (d > 0.72 ? 0.18 : 0) + rnd() * 0.14 < 0.06) continue
    if (solid.some(([t, a, b, c]) => { const tree = t < 5; return hypot(a - x, (b - y) * (tree ? 1.5 : 1.25)) < (tree ? (w + c) * 0.31 : c * 0.5 + w * 0.2) })) continue
    if (sites.some(([t, a, b, c]) => t > 17 && t < 23 && abs(a - x) < c * 0.75 && y > b - 40 && y < b + 330)) continue
    const o = [rnd() < 0.8 ? 1 : 3, round(x), round(y), round(w), +(rnd() > 0.5)]
    garden.push(o); solid.push(o); n++
  }
  // Çalı ve küçük taş yalnızca bir şeyin dibinde ya da öbek halinde büyür.
  const details = [], bush = (z) => z < 8 && z !== 7
  const put = (t, x, y, w) => details.push([t, round(x), round(y), round(w), rnd() > 0.5])
  for (const [t, x, y, w] of out) {
    const z = zoneAt(x, y), tree = t < 5 || t === 35, n = t === 5 ? 4 : tree ? 3 : 2
    for (let i = 0; i < n; i++) {
      const a = span(-0.25, PI + 0.25), q = span(0.34, 0.62)
      const u = x + cos(a) * w * q, v = y - w * 0.05 + sin(a) * w * q * 0.36
      const kind = t === 5 || !bush(z) || rnd() < 0.25 ? 6 : 7
      if (kind === 6 || rnd() < 0.85) put(kind, u, v, kind === 6 ? span(28, 74) : span(42, 92))
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * W, y = rnd() * H, z = zoneAt(x, y)
    if (N(x + 600, y + 80, 330) < 0.1 && rnd() > 0.05) continue
    const kind = bush(z) && rnd() < 0.72 ? 7 : 6, n = 2 + Math.floor(rnd() * 4), big = span(44, 84)
    for (let k = 0; k < n; k++)
      put(k && rnd() < 0.2 ? 6 : kind, x + (k ? span(-1, 1) * big * 1.25 : 0), y + (k ? span(-0.5, 0.5) * big : 0), big * (k ? span(0.38, 0.75) : 1))
  }
  for (const [, x, y, w] of garden) for (let i = 0; i < 3; i++) details.push([rnd() < 0.8 ? 7 : 6, round(x + span(-0.42, 0.42) * w), round(y + span(-14, 26)), round(span(34, 78)), rnd() > 0.5, 1])
  for (const [t, x, y, w] of sites)
    if (t > 11 && t < 16 && townDist(x, y) < 1)
      for (let i = 0; i < 7; i++) {
        const s = rnd() > 0.5 ? 1 : -1, u = x + s * w * span(0.33, 0.6), v = y - w * span(0.02, 0.32)
        if (!roadAt(u, v)) details.push([rnd() < 0.85 ? 7 : 6, round(u), round(v), round(span(36, 84)), rnd() > 0.5, 1])
      }
  for (let i = 0; i < 500; i++) {
    const x = span(6300, 9700), y = span(3750, 6650)
    if (yard(x, y) && N(x + 600, y + 80, 170) > 0.13) details.push([7, round(x), round(y), round(span(30, 72)), rnd() > 0.5, 1])
  }
  return { objects: [...out, ...garden], details }
}

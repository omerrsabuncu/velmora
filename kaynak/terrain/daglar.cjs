// Dağlar: kuzey, doğu, kara sırt (kırmızı kapı) ve kum sırtı (zindan). Zemine işlenir, oyunda ayrıca çizilmez.
// Oyuncu dağın hep önündedir; arkada kalan yer kapalıdır. Yerler world.js MOUNT ile aynıdır.
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const { round, abs, hypot, PI } = Math
module.exports = async function (c, S, { W, H, span, rnd, N, shade, FORGE, YARDFENCE }) {
  const P = {}
  for (const n of ['kara', 'kum', 'orman', 'kar']) P[n] = await Promise.all([0, 1, 2, 3].map((i) => loadImage(`terrain/source/dag_${n}_${i}.webp`)))
  const KAT = 1.85, list = []
  // [biçim, parça, x, taban y, boy, ters, koyuluk]
  const put = (n, i, x, y, s = 1, flip = false, dark = 1) => list.push({ n, i, x, y, s: s * (n === 'kum' ? 1.3 : 1), flip, dark })
  const flip = () => rnd() < 0.5
  // ---- Kuzey: arkadan öne üç sıra. Doğuya doğru kar başlar.
  const north = (x) => (x + N(x, 40, 300) * 700 > 12250 ? 'kar' : 'orman')
  const gates = [[2200, 900], [11000, 800], [13700, 820], [6480, 330]]
  for (const [y, s, step, dark] of [[470, 1.05, 780, 0.66], [820, 1, 700, 0.78], [1130, 0.82, 560, 0.92]]) {
    let last = 0
    for (let x = 820 + span(0, 200); x < W + 400; x += step * span(0.85, 1.15)) {
      if (y > 1000 && gates.some(([a, r]) => abs(a - x) < r * 0.36)) continue
      const k = north(x); last = last === 0 ? 3 : 0
      put(k, k === 'kar' && last === 0 && rnd() < 0.5 ? 1 : last, x, y + span(-50, 50), s * span(0.88, 1.08), flip(), dark)
    }
  }
  for (let x = 1000; x < 14700; x += 390) if (!gates.some(([a, r]) => abs(a - x) < r * 0.3)) put(north(x), 0, x, 1185 + span(-20, 20), 0.62, flip(), 0.88)
  // Ön sıra: alçak kayalar dağın eteğini kapatır.
  for (let x = 900; x < 14700; x += span(330, 520)) if (!gates.some(([a, r]) => abs(a - x) < r)) put(north(x), rnd() < 0.7 ? 0 : 3, x, 1290 + span(-45, 35), span(0.4, 0.6), flip())
  put('orman', 3, 620, 760, 0.7, false, 0.9); put('orman', 0, 700, 1180, 0.62); put('orman', 3, 520, 1330, 0.4)
  put('orman', 3, 2850, 1220, 0.9, true, 0.88); put('orman', 0, 1600, 1220, 0.8, false, 0.88); put('orman', 2, 2200, 1720, 1); put('orman', 0, 1500, 1500, 0.6); put('orman', 3, 2950, 1490, 0.5, true)
  put('orman', 3, 10650, 1230, 0.95, false, 0.88); put('orman', 0, 11420, 1200, 0.95, true, 0.88); put('orman', 1, 11000, 1820, 1.2); put('orman', 3, 10190, 1530, 0.55); put('orman', 0, 11850, 1510, 0.55, true)
  put('kar', 3, 14520, 1290, 0.95, false, 0.9); put('kar', 0, 14900, 1450, 0.85, true, 0.92); put('kar', 2, 13700, 1680, 1); put('kar', 0, 12930, 1480, 0.6); put('kar', 3, 14480, 1560, 0.6, true)
  put('orman', 3, 6020, 1240, 0.85, false, 0.92); put('orman', 3, 6990, 1240, 0.85, true, 0.92); put('orman', 0, 6480, 900, 0.9, false, 0.86); put('orman', 0, 5880, 1330, 0.5); put('orman', 0, 7150, 1330, 0.5, true)
  // ---- Doğu: tepeler üst üste biner.
  const east = (y) => (y < 5000 ? 'kar' : y < 9500 ? 'kara' : 'kum')
  for (let y = 1500; y < H + 500; y += span(300, 400)) { const k = east(y); put(k, 3, 15330 + span(-90, 90), y - 90, 1, flip(), 0.76); if (rnd() < 0.6) put(k, 0, 15180 + span(-80, 80), y - 190, 0.9, false, 0.84) }
  for (let y = 1640; y < H + 400; y += span(290, 380)) { const k = east(y); put(k, rnd() < 0.72 ? 3 : 0, 15010 + span(-60, 60), y, span(0.56, 0.72), flip(), 0.95) }
  for (let y = 1700; y < 12300; y += span(330, 520)) put(east(y), rnd() < 0.5 ? 3 : 0, 14800 + span(-40, 40), y, span(0.3, 0.42), flip())
  // ---- Kırmızı kapı ve zindan: sırtı doğudaki sıraya dayalı, yüzü sola, haritaya bakar.
  for (const [n, y] of [['kara', 6900]]) {
    P[n].push(await loadImage(`terrain/source/dag_${n}_yan.webp`))
    const k = n === 'kum' ? 1 / 1.3 : 1
    // Duvar kapının iki yanında kapıyla aynı hizaya gelir; kapı duvara oyulmuş durur, burun yapmaz.
    put(n, 3, 15120, y - 1150, 1.15 * k, false, 0.8); put(n, 3, 15300, y - 500, 1.2 * k, true, 0.85)
    for (const [i, x, dy, s2, f, d] of [
      [0, 14780, -1560, 0.6, 1, 0.92], [3, 14720, -1330, 0.62, 0, 0.92], [3, 14600, -1080, 0.72, 1, 0.94], [0, 14780, -960, 0.7, 0, 0.94], [3, 14560, -800, 0.62, 0, 0.97],
    ]) put(n, i, x, y + dy, s2 * k, !!f, d)
    put(n, 4, 14900, y, k)
    for (const [i, x, dy, s2, f] of [[0, 14960, 110, 0.62, 1], [3, 14800, 330, 0.72, 0], [0, 14740, 540, 0.6, 1], [3, 14760, 780, 0.56, 1], [0, 14880, 1010, 0.5, 0]]) put(n, i, x, y + dy, s2 * k, !!f)
  }

  // Zindan: yarısı kum dağının içinde kalmış dev çakal heykeli, kapı pençelerinin arasında.
  P.kum.push(await loadImage('terrain/source/dag_kum_cakal.webp'))
  // Sıradağ heykelin iki yanında öne gelir; dışarıda yalnız baş, göğüs ve pençeler kalır.
  for (const [i, x, y, s, f, d] of [[3, 15120, 10150, 0.95, 0, 0.82], [0, 14760, 10250, 0.6, 1, 0.9], [3, 15180, 10700, 0.95, 1, 0.88], [3, 14330, 10560, 0.5, 0, 0.9], [0, 14800, 10640, 0.62, 0, 0.9], [3, 14180, 10800, 0.42, 1, 0.94], [0, 15060, 10980, 0.7, 1, 0.92], [0, 14130, 10960, 0.36, 0, 0.98], [3, 15190, 11190, 0.62, 0, 0.95]]) put('kum', i, x, y, s, !!f, d)
  put('kum', 4, 14552, 11250, 1.2 / 1.85 / 1.3)
  for (const [i, x, y, s, f] of [[3, 15010, 11330, 0.6, 1], [0, 14960, 11440, 0.46, 0], [3, 14830, 11640, 0.52, 0], [0, 14780, 11860, 0.46, 1]]) put('kum', i, x, y, s, !!f)

  // ---- Köz: dağlar haritanın batı sınırından düzensiz burunlarla içeri girer. koz(parça, sol x, taban y, birim/piksel)
  // 1 sırt, 2 demirhane, 4 yanardağ (arkadan), 5 gömülü maden, 6 çapraz sırt, 7 sivri tepeler, 8 aynısının grisi
  P.koz = await Promise.all([1, 1, 2, 1, 4, 5, 6, 7, 8].map((i) => loadImage(`terrain/source/dag_koz_${i}.webp`)))
  const koz = (i, x, y, u, f = false, d = 1) => put('koz', i, x + (P.koz[i].width * u) / 2, y, u / 1.85, f, d)
  for (const [i, x, y, u, f, d] of [
    // demirhanenin arkası
    [7, -420, 5020, 1.25, 0, 0.84], [8, 60, 5110, 0.85, 1, 0.92], [6, -520, 5330, 1.3, 0, 0.9], [7, 330, 5330, 0.8, 0, 0.92], [8, 690, 5560, 0.6, 1, 0.96], [1, -560, 5620, 1.2, 1, 0.92],
    [2, FORGE[0], FORGE[1] + 424, 1.55, 0, 1],
    // avlunun altındaki burun, madene iner
    [7, -520, 6900, 1.1, 1, 0.92], [8, -40, 6900, 0.62, 0, 0.94], [6, -330, 7030, 1.05, 0, 0.92], [7, 860, 6990, 0.78, 1, 0.92], [8, 560, 6890, 0.5, 0, 0.9],
    [5, 230, 7260, 1.45, 0, 1],
    [8, 1130, 7170, 0.5, 1, 0.97], [7, -90, 7440, 0.82, 0, 1], [1, -520, 7420, 1.15, 0, 0.95], [6, 340, 7530, 0.5, 0, 1], [8, -160, 7600, 0.8, 1, 1],
    // iki yer arasındaki girinti
    [6, -470, 7760, 1.15, 0, 0.95], [7, -300, 8080, 0.95, 0, 0.94], [8, 250, 8110, 0.62, 1, 0.94], [1, -540, 8420, 1.15, 1, 0.95],
    // yanardağın çevresi
    [7, 1050, 8290, 0.72, 0, 0.9], [8, 420, 8260, 0.7, 0, 0.9],
    [4, 430, 8800, 2, 0, 1],
    [8, 1480, 8740, 0.6, 1, 1], [6, 10, 8890, 0.95, 0, 1], [7, -420, 8900, 1.05, 1, 1], [7, 1000, 8930, 0.5, 0, 1],
  ]) koz(i, x, y, u, !!f, d)

  const TW = round(W * S), TH = round(H * S), layer = createCanvas(TW, TH), l = layer.getContext('2d')
  l.imageSmoothingQuality = 'high'
  // Dağların arasından çimen görünmesin: içi koyu kaya.
  l.save(); l.scale(S, S)
  const fill = (col, x, y, w, h) => { l.fillStyle = col; l.fillRect(x, y, w, h) }
  fill('#23261f', 900, 0, 11600, 1130); fill('#4b535a', 12300, 0, W, 1200)
  fill('#4b535a', 14900, 1000, 900, 4100); fill('#1c1a1b', 14900, 5000, 900, 4600); fill('#6b5540', 14900, 9400, 900, H)
  l.restore()
  for (const { n, i, x, y, s, flip, dark } of list.sort((a, b) => a.y - b.y)) {
    const im = P[n][i], w = im.width * KAT * s * S, h = im.height * KAT * s * S
    let src = im
    if (dark < 1) { src = createCanvas(im.width, im.height); const q = src.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(10,13,18,${1 - dark})`; q.fillRect(0, 0, im.width, im.height) }
    // Öndekinin arkasına düşen gölge, sıraları birbirinden ayırır.
    if (y > 300) { l.save(); l.globalCompositeOperation = 'source-atop'; l.translate(x * S, (y - 60) * S); l.scale(w * 0.6, h * 0.55); const g = l.createRadialGradient(0, -0.3, 0.2, 0, -0.3, 1); g.addColorStop(0, 'rgba(6,8,12,.5)'); g.addColorStop(1, 'rgba(6,8,12,0)'); l.fillStyle = g; l.fillRect(-1, -1.3, 2, 2); l.restore() }
    l.save(); l.translate(x * S, y * S); if (flip) l.scale(-1, 1); l.drawImage(src, -w / 2, -h, w, h); l.restore()
  }
  // Etek gölgesi: kaya yere oturur.
  const foot = createCanvas(TW, TH), f = foot.getContext('2d')
  f.filter = 'blur(16px)'; f.globalAlpha = 0.75; f.drawImage(layer, 0, 9); f.filter = 'none'; f.globalAlpha = 1
  f.globalCompositeOperation = 'source-in'; f.fillStyle = '#07090d'; f.fillRect(0, 0, TW, TH)
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.72; c.drawImage(foot, 0, 0); c.globalAlpha = 1; c.drawImage(layer, 0, 0); c.restore()

  // ---- Yürünmez hücreler (16 birim): dağın gövdesi. Etekteki çakıllar engel değildir.
  const nx = W / 16, ny = H / 16, small = createCanvas(nx, ny), q = small.getContext('2d')
  q.drawImage(layer, 0, 0, nx, ny)
  const d = q.getImageData(0, 0, nx, ny).data, rock = Uint8Array.from({ length: nx * ny }, (_, i) => +(d[i * 4 + 3] > 150)), at = (a, i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? 1 : a[j * nx + i])
  const near = (a, R, on) => Uint8Array.from(a, (_, k) => { const i = k % nx, j = (k - i) / nx; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (hypot(u, v) <= R + 0.3 && at(a, i + u, j + v) === on) return on; return 1 - on })
  // Görünen kayanın hiçbir yerine basılmaz: yalnız tek tük çakıl silinir, dar cepler kapanır.
  const core = near(near(near(near(rock, 1, 0), 1, 1), 3, 1), 3, 0)
  // Demirhane avlusu: önü ve sağı açık, alçak taş sırası ve kömür yığınları engeldir. Ocağın önündeki taş zemin yürünür.
  { const [X, Y, K] = FORGE, at2 = (px, py) => [X + px * K, Y + py * K]
    for (let j = round((Y + 294) / 16); j <= round((Y + 470) / 16); j++) for (let i = round((X + 740) / 16); i <= round((X + 1060) / 16); i++) core[j * nx + i] = 0
    // Rayın önü: madenin ağzına kadar yaklaşılır
    for (let j = round(7130 / 16); j <= round(7290 / 16); j++) for (let i = round(850 / 16); i <= round(1100 / 16); i++) if (i * 16 > 850) core[j * nx + i] = 0
    const bar = (pts, r) => { for (let k = 1; k < pts.length; k++) { const [a, b] = [at2(...pts[k - 1]), at2(...pts[k])], n = 40; for (let t = 0; t <= n; t++) { const x = a[0] + ((b[0] - a[0]) * t) / n, y = a[1] + ((b[1] - a[1]) * t) / n; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) if (hypot(u * 16, v * 16 * 1.5) <= r) core[(round(y / 16) + v) * nx + round(x / 16) + u] = 1 } } }
    bar([[210, 820], [560, 818]], 26); bar([[975, 818], [1380, 812], [1450, 740], [1480, 690]], 26); bar([[1395, 370], [1430, 500]], 26)
    bar([[215, 385], [310, 365]], 40); bar([[310, 540], [430, 490]], 34)
    // Mezarlığın çiti; güneyde kapı açıktır.
    const F = YARDFENCE, wbar = (L) => { for (let k = 1; k < L.length; k++) for (let t = 0; t <= 60; t++) { const i = round((L[k - 1][0] + ((L[k][0] - L[k - 1][0]) * t) / 60) / 16), j = round((L[k - 1][1] + ((L[k][1] - L[k - 1][1]) * t) / 60) / 16); core[j * nx + i] = core[j * nx + i + 1] = 1 } }
    const uc = (L) => L.flatMap(([x, y]) => [[x - 98, y], [x + 98, y]])
    wbar([...F.sol.slice().reverse(), ...uc(F.ust), ...F.sag]); wbar([F.sol.at(-1), ...uc(F.alt.slice(0, 2)), [F.kapi[0] - 86, F.kapi[1]]]); wbar([[F.kapi[0] + 86, F.kapi[1]], ...uc(F.alt.slice(2)), F.sag.at(-1)]) }
  // Basamaklar açık kalır.
  for (const [x, y, w, h] of [[14430, 6640, 300, 170], [14302, 11200, 250, 190], [2200, 1720, 260, 110]]) for (let j = round((y - h) / 16); j <= round((y + 40) / 16); j++) for (let i = round((x - w / 2) / 16); i <= round((x + w / 2) / 16); i++) core[j * nx + i] = 0
  return core
}

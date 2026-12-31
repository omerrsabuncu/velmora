// Haritadaki her şeyin yeri. bake.cjs çağırır; sonuç scene-taban.json ve camps.js olur.
// Kurallar: savaş alanının içi boş, kenarı süslü. Bir bölgenin eşyası, ağacı ve kayası yalnız o bölgede. Büyük eşya haritada en fazla iki kez.
const fs = require('fs'), UC = JSON.parse(fs.readFileSync('terrain/uc.json', 'utf8'))
module.exports = function ({ bog, roadAt, W, H, townDist, wet, sites, baseZone, PIN, landGap, coastGap, WEIGHT, TOWN, river, crossings, FORGE, RUNE, GRAVE, YARDFENCE, TIER }) {
  const { hypot, round, cos, sin, PI, max, min, abs, floor, sqrt } = Math
  let seed = 777123
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const span = (a, b) => a + (b - a) * rnd(), pick = (a) => a[floor(rnd() * a.length)]
  const wide = (id) => (UC[id] ? UC[id][7] : id[0] === 'c' && id.startsWith('crag') ? 230 : 300), kind = (id) => (UC[id] ? UC[id][8] : /^crag/.test(id) ? 'k' : 'a')
  const zone = (x, y) => (y > 9080 && x > 9100 ? 11 : baseZone(x, y)), water = (x, y) => wet(x, y) || bog(x, y) > -0.1
  // Bölgenin içi: komşu bölgenin renginin karıştığı sınır şeridine eşya ve ağaç konmaz.
  let soft = false // yer bulamayan sahneye ikinci, biraz gevşek deneme
  const pure = (x, y, z) => { if (!z || z > 10) return true; let own = 0, other = 1e12; for (let i = 1; i < 11; i++) { const d = (x - PIN[i][0]) ** 2 + 1.45 * (y - PIN[i][1]) ** 2 - WEIGHT[i]; if (i === z) own = d; else if (d < other) other = d } return other - own > (soft ? 5e5 : 1.5e6) }
  // Dağa gömülü kapıların önü açıktır: yüzleri haritaya bakar. [x, y, yarı en, yarı boy]
  const FRONT = [[14030, 6880, 620, 420], [6280, 1500, 560, 260], [2200, 1950, 560, 420], [11000, 2050, 420, 420], [13700, 1800, 420, 260]]
  const clear = (x, y, w = 0) => FRONT.every(([a, b, u, v]) => hypot((x - a) / (u + w * 0.4), (y - b) / (v + w * 0.3)) > 1)
  // Kendi zemini olan alanların içine rastgele hiçbir şey konmaz.
  const yard = (x, y, m = 0) => hypot((x - RUNE[0]) / (RUNE[2] + 60 + m), (y - RUNE[1]) / (RUNE[3] + 60 + m)) < 1 || (x > GRAVE[0] - 70 - m && x < GRAVE[2] + 70 + m && y > GRAVE[1] - 90 - m && y < GRAVE[3] + 150 + m)
  // Yola uzaklık (kaba ızgara)
  const q = 32, gx = Math.ceil(W / q), gy = Math.ceil(10400 / q), road = new Float32Array(gx * gy).fill(1e9)
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) if (roadAt(i * q, j * q)) road[j * gx + i] = 0
  const pass = (a, b, s, n) => { for (let i = a; i !== b; i += s) for (const [o, c] of n) { const v = road[i + o]; if (v + c < road[i]) road[i] = v + c } }
  pass(0, gx * gy, 1, [[-1, q], [-gx, q], [-gx - 1, q * 1.41], [-gx + 1, q * 1.41]]); pass(gx * gy - 1, -1, -1, [[1, q], [gx, q], [gx + 1, q * 1.41], [gx - 1, q * 1.41]])
  const roadGap = (x, y) => road[max(0, min(gy - 1, round(y / q))) * gx + max(0, min(gx - 1, round(x / q)))]

  const objects = [], solid = [...sites.map(([, x, y, w]) => [x, y, w]), [10815, 4760, 760]]
  const put = (id, x, y, w = wide(id), z) => { objects.push([kind(id) === 'a' ? 4 : kind(id) === 'k' ? 5 : kind(id) === 's' ? 7 : 8, round(x), round(y), round(w), 0, 0, z, id]); solid.push([x, y, w, id]) }

  // ---- 0) Yeri belli eşyalar: savaş alanları bunlardan uzak durur.
  const fix = (z, list) => { for (const [id, x, y] of list) put(id, x, y, wide(id), z) }
  // Yitik Avlu: mezar kapısının önünde yolun iki yanında sıra sıra mezarlar.
  fix(7, [['yasheykel', 1830, 1880], ['yasheykel', 2570, 1880], ['mavifener', 2120, 2110], ['mavifener', 2480, 2110]])
  // Büyük mezarlık: kıvrımlı eski çit, kapıdan lahde dolanan yol, eğri büğrü mezar sıraları, köşede yeni kazılmış mezar.
  { const F = YARDFENCE, L = [], dist = (P, x, y) => { let d = 1e9; for (let i = 1; i < P.length; i++) for (let t = 0; t <= 1; t += 0.1) d = min(d, hypot(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t - x, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t - y)); return d }
    F.ust.forEach(([x, y], i) => { if (i === F.yikik) return; L.push(['mzcit', x, y]); const n = F.ust[i + 1]; if (n && i + 1 !== F.yikik && abs(n[1] - y) > 45) L.push(['mzyan', x + 98, (n[1] + y) / 2 + 20]) })
    // çöken yerin iki ucunda direk, arasında kaya ve çalı
    { const [x, y] = F.ust[F.yikik]; L.push(['mzdirek', x - 92, y - 18], ['avlukaya', x + 4, y + 26], ['mzdirek', x + 92, y + 52]); objects.push([7, x - 62, y + 48, 82, 0, 0, 7, 'avlucali'], [7, x + 74, y + 78, 74, 0, 0, 7, 'avluegrelti']) }
    for (const p of F.alt) L.push(['mzcit', ...p])
    for (const S of [F.sol, F.sag]) S.forEach(([x, y], i) => { if (i && i < S.length - 1) L.push(['mzyan', x, y]) })
    for (const p of [F.sol[0], F.sol.at(-1), F.sag[0], F.sag.at(-1)]) L.push(['mzdirek', p[0], p[1] + 2])
    L.push(['mzkapi', ...F.kapi], ['sovalyelahit', ...F.lahit], ['mz7', F.lahit[0] - 12, F.lahit[1] - 165], ['mumlar', F.lahit[0] - 118, F.lahit[1] + 92], ['mumlar', F.lahit[0] + 104, F.lahit[1] + 70])
    L.push(['acikmezar', ...F.cukur], ['mezararaba', F.cukur[0] - 30, F.cukur[1] + 150], ['kova', F.cukur[0] - 165, F.cukur[1] + 78], ['mzfener', F.kapi[0] - 128, F.kapi[1] - 92], ['mzfener', F.kapi[0] + 132, F.kapi[1] - 112], ['mavifener', 2872, 2730], ['mavifener', 3868, 2760])
    const S = ['mz1', 'mz6', 'mz3', 'mz2', 'mz9', 'mz5', 'mz10', 'mz4', 'mz3', 'mz8', 'mz1', 'mz11', 'mz2', 'mz9', 'mz3', 'mz10', 'mz5', 'mz1', 'mz4', 'mz9', 'mz2', 'mz11', 'mz3', 'mz6', 'mz1', 'mz10'], got = []
    const inside = (x, y, m) => { let c = 0; const P = F.ic; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c ^= 1; return c && dist([...P, P[0]], x, y) > m }
    // Sıralar dalgalı ve eğiktir, aralarında boşluk kalır.
    let k = 0
    for (let q = 0; q < 6; q++) for (let x = 2830 + (q % 2) * 58 + span(0, 40); x < 3920; x += span(96, 138)) {
      const y = 2700 + q * 136 + 34 * sin(x / 190 + q * 1.7) + (x - 3340) * 0.05 + span(-16, 16)
      if (!inside(x, y, 60) || y < 2690 + (x > 3480 && x < 3760 ? 60 : 0) || dist(F.yol, x, y) < 86 || dist(F.kol, x, y) < 78 || rnd() < 0.05) continue
      if (hypot(x - F.lahit[0], (y - F.lahit[1]) * 1.1) < 185 || L.some(([id, a, b]) => !/^mz(cit|yan|direk|kapi)/.test(id) && hypot(a - x, (b - y) * 1.15) < wide(id) * 0.5 + 46) || got.some(([a, b]) => hypot(a - x, (b - y) * 1.1) < 96)) continue
      got.push([x, y]); L.push([S[k++ % S.length], x, y])
    }
    // Köşede tek yaşlı ağaç
    for (const [id, x, y] of L) put(id, x, y, wide(id) * (/^mz\d/.test(id) ? span(0.86, 1.08) : 1), 7)
    for (let n = 0, t = 0; n < 26 && t < 900; t++) { const x = span(2800, 3960), y = span(2560, 3400); if (!inside(x, y, 26) || dist(F.yol, x, y) < 62 || L.some(([id, a, b]) => !/^mz(cit|yan)/.test(id) && hypot(a - x, b - y) < 52)) continue; objects.push([7, round(x), round(y), round(span(42, 86)), 0, 0, 7, pick(['solgun', 'avluot', 'avluot', 'avluegrelti', 'avlucali'])]); n++ }
    // Dışarıda çitin dibine otlar tırmanır
    for (const [x, y] of [...F.sol, ...F.sag, ...F.alt]) if (rnd() < 0.6) objects.push([7, round(x + span(-50, 50)), round(y + span(18, 34)), round(span(60, 95)), 0, 0, 7, pick(['avluot', 'avlucali', 'avluegrelti'])])
    console.log('eşya: mezar', got.length) }
  // Taş Köprü: iskele nehrin kıyısında, balıkçı evi yanında.
  fix(1, [['iskeletekne', 5570, 4760], ['balikciev', 5230, 4560], ['agkurutma', 5480, 4500], ['filesandik', 5440, 4640], ['balikkova', 5030, 4660], ['koybank', 5250, 4690], ['oltatabure', 5420, 4790], ['koyfener', 5060, 4560]])
  // Köz Demirhanesi: avlunun içi. Vagon rayın üstünde, girişlerde ateş.
  { const [X, Y, K] = FORGE, koy = (list) => fix(9, list.map(([id, x, y]) => [id, X + x * K, Y + y * K]))
    koy([['maden', 226, 512], ['bakirates', 640, 838], ['bakirates', 990, 838], ['bakirates', 1440, 505], ['bakirates', 1462, 690], ['demirsandik', 1372, 462], ['demirsandik', 1318, 440], ['bakirfici', 1360, 420], ['cevher', 560, 600], ['bakirfici', 1330, 742], ['demirsandik', 1255, 768]])
    // Ejder tapınağı: kendi taş halkasının içinde.
    const [a, b, u, v] = RUNE
    fix(9, [['ejder', a, b - 95], ['runtas', a - u * 0.78, b - 60], ['runtas', a + u * 0.78, b - 60], ['runtas', a - u * 0.62, b + v * 0.62], ['runtas', a + u * 0.62, b + v * 0.62], ['bakirates', a - 85, b + v * 0.86], ['bakirates', a + 85, b + v * 0.86]]) }
  // Eski Değirmen: tarla iki yandan çitli, yel değirmeni arkasında.
  fix(2, [['yeldegirmeni', 11930, 4330], ['uncuvali', 12150, 4390], ['degirmentasi', 11710, 4400], ['bugdaycuvali', 12240, 4430], ['bugdayaraba', 12430, 4640], ['basak', 11570, 4880], ['basak', 11720, 4965], ['tirmik', 12230, 4870]])
  // Buğday: kenarları kıvrımlı, yer yer seyrelen tek tarla. Demetler iç içe geçer, ızgara görünmez.
  for (const [x, y, w] of [[11745, 4478, 215], [11905, 4462, 285], [12085, 4490, 235], [11650, 4545, 230], [11830, 4540, 300], [12010, 4552, 315], [12195, 4572, 225], [11590, 4628, 205], [11755, 4622, 310], [11945, 4634, 320], [12130, 4650, 275], [11680, 4708, 255], [11865, 4716, 300], [12050, 4732, 270], [11795, 4792, 215], [11965, 4806, 225], [12215, 4712, 150], [11560, 4712, 130], [11880, 4862, 140]]) put('bugdaytarla', x, y + 62, w, 2)
  for (const [x, y, w] of [[11500, 4590, 85], [11530, 4660, 100], [11610, 4790, 95], [11700, 4830, 105], [12080, 4850, 100], [12180, 4790, 90], [12300, 4690, 95], [12290, 4600, 80], [11600, 4490, 85], [12030, 4890, 80]]) objects.push([7, x, y + 62, w, 0, 0, 2, 'bugdayot'])
  // Sis Bataklığı: cadının kulübesi göletin kıyısında.
  fix(6, [['cadikulube', 9700, 7830], ['kazan', 9930, 7960], ['iksirmasa', 9490, 7930], ['otkupu', 9570, 8000], ['yesilfener', 9890, 7830], ['kayik', 10560, 8560], ['halatdirek', 10420, 8580]])
  for (const [a, b, w, h] of [[10040, 8215, 265, 330], [11385, 8110, 245, 340], [10270, 7770, 400, 165], [11790, 7600, 360, 170], [10480, 7390, 280, 120], [11560, 8690, 430, 165], [10760, 8590, 300, 135]]) for (const [u, v] of [[-0.35, -0.3], [0.3, 0.35]]) if (bog(a + u * w, b + v * h) > 0.12 && roadGap(a + u * w, b + v * h) > 140) objects.push([7, round(a + u * w), round(b + v * h), 100, 0, 0, 6, 'nilufer'])
  // Nehir kıyısında kamışlar
  for (let v = 3700; v < 6700; v += 260) for (const s of [-1, 1]) { const u = river(v) + s * 205; if (zone(u, v) === 1 && roadGap(u, v) > 90 && rnd() < 0.6 && solid.every(([a, b, w]) => hypot(a - u, b - v) > w * 0.6)) objects.push([7, round(u), round(v), 85, 0, 0, 1, 'derekamis']) }

  // ---- 1) Savaş alanları: her bölgede 2 tekli, 1 zor tekli, 1 parti, 1 elit.
  const LEVEL = [, [1, 2, 2, 2], [3, 4, 4, 4], [5, 6, 7, 7, 7], [8, 9, 10, 10, 10], [11, 13, 14, 14, 14], [15, 17, 18, 18, 18], [19, 21, 22, 22, 22], [23, 25, 26, 26, 26], [27, 29, 30, 30, 30], [31, 33, 35, 35, 35]]
  const PARTY = [, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1], ELITE = [, , , 1, 2, 0, 1, 2, 0, 1, 2]
  const RX = 610, RY = 440, arenas = [], camps = [[]]
  // Çok daha kolay bir bölgeye yakınlık: 0 uzak, 1 dibinde. Zor yaratıklar kolay bölgenin sınırına kurulmaz.
  const risk = (x, y, z) => { let n = 0; for (const [r, k] of [[600, 3], [850, 2], [1100, 1]]) for (let i = 0; i < 16; i++) { const q = zone(x + cos((i * PI) / 8) * r, y + sin((i * PI) / 8) * r * 0.85); if (q > 0 && q < 11 && TIER[z] - TIER[q] >= 3) n += k } return n / 48 }
  const clearSite = (x, y, m = 1) => !yard(x, y, 0) && ![[RX, 0], [-RX, 0], [0, RY], [0, -RY], [430, 310], [-430, 310], [430, -310], [-430, -310]].some(([a, b]) => yard(x + a, y + b)) && solid.every(([a, b, w]) => abs(a - x) > (RX * 0.8 + w * 0.45) * m || y - b > (RY + 60) * m || b - y > (RY + 150) * m)
  for (let z = 1; z <= 10; z++) {
    const L = TIER[z], rows = [['tek', 0], ['tek', 1], ['tek', 2], ['parti', PARTY[L]]]
    if (ELITE[L] !== undefined) rows.push(['elit', ELITE[L]])
    const boss = z === 4 || z === 10 ? [[PIN[z][0], PIN[z][1] - 239]] : [], spots = []
    let best = null, bestV = -1
    // Bütün alanları birlikte dağıt: en yakın ikisi en uzak olsun.
    for (let t = 0; t < 900; t++) {
      const set = [], n = rows.length
      for (let k = 0; k < n; k++) {
        let c = null, v = -1
        for (let i = 0; i < (z === 6 ? 90 : 26); i++) {
          const x = PIN[z][0] + span(-2600, 2600), y = PIN[z][1] + span(-2300, 2300)
          if (landGap(x, y) < 460 || coastGap(x, y) < 760 || zone(x, y) !== z || townDist(x, y) < 1.4) continue
          if ([[RX, 0], [-RX, 0], [0, RY], [0, -RY]].some(([a, b]) => zone(x + a * 0.8, y + b * 0.8) !== z || landGap(x + a * 0.8, y + b * 0.8) < 60)) continue
          if ([[0, 0], [260, 0], [-260, 0], [0, 190], [0, -190], [420, 0], [-420, 0], [0, 320], [0, -320]].some(([a, b]) => water(x + a, y + b))) continue
          if (!clearSite(x, y)) continue
          const d = min(...[...set, ...boss.map((b) => [...b])].map(([a, b]) => hypot(a - x, (b - y) * 1.25)), 3000)
          const s = d + min(0, roadGap(x, y) - 200) * 1.2 - risk(x, y, z) * 2600
          if (s > v) { v = s; c = [x, y] }
        }
        if (!c) break
        set.push(c)
      }
      if (set.length < n) continue
      let v = 1e9
      const all = [...set, ...boss]
      for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) v = min(v, hypot(all[i][0] - all[j][0], (all[i][1] - all[j][1]) * 1.25))
      v -= max(...set.map(([a, b]) => risk(a, b, z))) * 2600
      if (v > bestV) { bestV = v; best = set }
    }
    if (!best) throw Error('alan sığmadı ' + z)
    // Kolay bölgeye en yakın alana en düşük seviyeli tekli gelir, elit ve parti içeride kalır.
    best.sort((a, b) => risk(b[0], b[1], z) - risk(a[0], a[1], z))
    camps.push(rows.map(([k, sort], n) => {
      const [cx, cy] = best[n], N = k === 'elit' ? 1 : k === 'parti' ? 5 : 4, got = [], turn = span(0, 6)
      for (let i = 0; i < N; i++) {
        let f = null
        for (let t = 0; t < 400 && !f; t++) {
          const a = turn + (i * 2 * PI) / (N === 5 ? 4 : N) + span(-0.25, 0.25), r = N === 1 || i === 4 ? 0 : span(0.45, 0.62), x = cx + cos(a) * r * RX + span(-t, t) * 0.4, y = cy + sin(a) * r * RY + span(-t, t) * 0.3
          if (!water(x, y) && !water(x + 60, y) && !water(x - 60, y) && got.every(([u, v]) => hypot(u - x, (v - y) * 1.3) > (k === 'parti' ? 215 : 270))) f = [round(x), round(y)]
        }
        got.push(f)
      }
      arenas.push([cx, cy, z, k]); return [k, sort, LEVEL[L][n], got]
    }))
    for (const [x, y] of boss) arenas.push([x, y + 200, z, 'boss'])
    console.log('eşya: bölge', z, 'sınıra yakınlık', best.map(([a, b]) => risk(a, b, z).toFixed(2)).join(' '))
  }
  // Çöl bekçileri areas.js içindedir; alanları burada da boş tutulur.
  const guards = [...fs.readFileSync('areas.js', 'utf8').match(/const GUARDS = \[[\s\S]*?\n\]/)[0].matchAll(/\[(\d{4,5}), (\d{4,5})\]/g)].map((m) => [+m[1], +m[2]])
  fs.writeFileSync('camps.js', '// Yaratık slotları. terrain/yerlesim.cjs üretir, elle değiştirilebilir. [tür, bölgedeki yaratık sırası, seviye, [[x, y]…]]\nconst CAMPS = [[],\n' + camps.slice(1).map((r, i) => '  [ // ' + (i + 1) + '\n' + r.map((v) => '    ' + JSON.stringify(v)).join(',\n') + ']').join(',\n') + ',\n]\n')

  // Alanın içi ve hemen önü (uzun şeyler yaratığı kapatmasın)
  const inArena = (x, y, tall, w = 0) => arenas.some(([a, b, , k]) => { const s = (k === 'elit' ? 0.8 : 1) * (soft ? 0.84 : 1), u = (x - a) / (RX * s + w * 0.35), v = y - b; return v < 0 ? hypot(u, v / (RY * s + 20)) < 1 : hypot(u, v / (RY * s + tall)) < 1 })
  const tallOf = (id) => { const v = UC[id]; return v ? (v[7] * v[4]) / v[3] * 0.72 : /^crag/.test(id) ? 90 : 230 }
  const okAt = (id, x, y, z, w = wide(id), gap = 0.5, roadMin = 95) => {
    const tree = kind(id) === 'a', r = tree ? w * 0.22 : w * 0.5
    if (zone(x, y) !== z || landGap(x, y) < 95 || coastGap(x, y) < 330 || townDist(x, y) < 1.3 || townDist(x, y - 200) < 1.16) return false
    if (yard(x, y, w * 0.4)) return false
    if (!pure(x, y, z) || (z === 10 && (x < 12750 || y < 5800)) || !clear(x, y, w)) return false
    if (roadGap(x, y) < roadMin * (tree ? 0.8 : 0.55) + r || roadGap(x, y - r * 0.6) < 40 + r * 0.8) return false
    if (crossings.some(([a, b, u]) => abs(x - a) < u / 2 + 170 + w * 0.3 && y > b - 160 && y < b + 420)) return false
    for (const k of [-1, 0, 1]) if (water(x + k * r, y) || water(x + k * r, y - r * 0.5)) return false
    if (inArena(x, y, tallOf(id), w)) return false
    // Ağaç hiçbir eşyanın önünü kapatmaz.
    if (tree && solid.some(([a, b, c, o]) => o && kind(o) !== 'a' && kind(o) !== 's' && abs(a - x) < (w * 0.75 + c) * 0.5 && y > b && y - b < tallOf(id) * 1.25)) return false
    return solid.every(([a, b, c, o]) => { const t2 = o && kind(o) === 'a', s = o && kind(o) === 's' ? 0.25 : 1; return hypot(a - x, (b - y) * 1.35) > (tree && t2 ? (w + c) * 0.56 : (w + c * s) * gap) })
  }

  // ---- 2) Şehir
  for (const [id, dx, dy] of TOWN) put(id, 8000 + dx, 5200 + dy, wide(id), 0)

  // ---- 3) Sahneler: birbirini tamamlayan eşyalar. Hepsi öne bakar, o yüzden yolun ya da alanın üst kıyısına kurulur.
  const SCENE = {
    1: [
      [['cobanaraba', 0, 0], ['ekmeksepet', -190, 80], ['koycit', 250, 40], ['koybank', 235, 130]],
      [['duyuru', 0, 0], ['miltasi', 160, 60], ['koyfener', -160, 50]],
      [['derekaya', 0, 0], ['papatya', -150, 50], ['mavicice', 150, 40], ['gelincik2', 70, 105]],
      [['koycit', -65, 0], ['koycit', 65, 14], ['gelincik2', -140, 70], ['papatya', 10, 90]],
    ],
    2: [
      [['ciftlikev', 0, 0], ['sutgugum', 255, 80], ['aycicegi', -250, 40], ['aycicegi', -190, 100], ['kovan_', -330, 70]],
      [['ahir', 0, 0], ['samanbalya', 260, 70], ['samanbalya', 330, 130], ['yemlik', -260, 90], ['ciftcit', -330, 20]],
      [['saban', 0, 0], ['elarabasi', 170, 50], ['tirmik', -150, 30]],
      [['ciftcit', -65, 0], ['ciftcit', 65, 0], ['aycicegi', -140, 60], ['kovan_', 180, 30]],
    ],
    3: [
      [['agliaraba', 0, 0], ['agsandik', -240, 70], ['agfici', 225, 60], ['agcanta', 150, 140]],
      [['yumurtayuva', 0, 0], ['yumurta', -215, 60], ['yumurta', 215, 75], ['koza', -150, -20]],
      [['sonmusates', 0, 0], ['agcanta', 140, 40], ['agsandik', -140, 30]],
      [['aglikutuk', 0, 0], ['mavimantar', 205, 60], ['kahvemantar', -180, 70]],
      [['aglikok', 0, 0], ['agkutuk', 210, 60], ['mavimantar', -190, 50]],
      [['agtabela', 0, 0], ['agsirik', 180, 10]],
      [['aglikaya', 0, 0], ['orumkaya', 190, 50], ['koza', -170, 40]],
    ],
    5: [
      [['madenciev', 0, 0], ['kehfener', 245, 90], ['kehodun', -265, 60], ['kehfici', 225, 10], ['baltakutuk', -215, 150]],
      [['yontmatezgah', 0, 0], ['kehribarsandik', 190, 60], ['kazma', -185, 50]],
      [['kehribarkaya', 0, 0], ['kehribar1', 235, 70], ['kazma', -230, 80]],
      [['kehribararaba', 0, 0], ['kehribar1', -195, 60], ['kehribarsandik', 180, 60]],
      [['samanyigin', 0, 0], ['kabaklar', 205, 70], ['elmasepeti', -180, 80]],
      [['kehtabela', 0, 0], ['kabaklar', 140, 40], ['kehfener', -140, 20]],
      [['yaprakkaya', 0, 0], ['kehkaya', 185, 50], ['yaprakyigin', -170, 50]],
    ],
    6: [
      [['kurutma', 0, 0], ['baliksepet', 170, 50], ['baliktuzak', -180, 60]],
      [['mantarkutuk', 0, 0], ['yesilmantar', 205, 60], ['yesilmantar', -190, 50]],
      [['yosunkutuk', 0, 0], ['yosunfici', 125, 30], ['kavanozsandik', -130, 30], ['yesilfener', 215, 50]],
      [['sazkaya', 0, 0], ['sistas', 180, 50], ['saz', -160, 40]],
    ],
    8: [
      [['karkule', 0, 0], ['karsandik', 235, 70], ['karfici', 190, 120], ['karfener', -225, 80]],
      [['kurkcadir', 0, 0], ['karates', 30, 180], ['postlar', 270, 60], ['karodun', -230, 70]],
      [['kizak', 0, 0], ['karraket', 220, 50], ['karsandik', -205, 60]],
      [['buzkristal', 0, 0], ['buz1', 205, 60], ['buz2', -190, 60]],
      [['runtasi', 0, 0], ['kartas', -170, 50], ['buz2', 160, 50]],
      [['kartabela', 0, 0], ['karfener', 140, 20]],
      [['karkaya', 0, 0], ['karyigin', 190, 55], ['buz1', -190, 60]],
    ],
    4: [
      [['kulube', 0, 0], ['cit', 250, 60], ['odun', -270, 40], ['fenerdirek', 190, 130], ['fici', -150, 100]],
      [['avcicadir', 0, 0], ['ates', 40, 175], ['kurkaraba', 285, 60], ['sandik', -185, 60], ['fici', -140, 110]],
      [['kule', 0, 0], ['hedef', 210, 80], ['sandik', -150, 70], ['tabela', 120, 130]],
      [['kurttasi', 0, 0], ['mavicicek', -140, 40], ['egrelti', 140, 30], ['uctas', 95, 95]],
      [['bosagac', 0, 0], ['mantarlar', 170, 60], ['kutuk', -210, 50], ['egrelti', -90, 95]],
      [['yosunkaya', 0, 0], ['ardic', 165, 40], ['tekkaya', -190, 45]],
      [['egreltikaya', 0, 0], ['dal', 190, 60], ['kozalak', -130, 60]],
    ],
    9: [
      [['obsidyen', 0, 0], ['kucukobsid', 200, 60], ['kucukobsid', -190, 70]],
      [['bazalt', 0, 0], ['kucukbazalt', 215, 50], ['kucukbazalt', -210, 40]],
    ],
    10: [
      [['silahlik', 0, 0], ['silahsandik', 200, 50], ['karafici', 185, 110], ['mizraklar', -180, 60], ['kafesfener', -240, 110]],
      [['mancinik_', 0, 0], ['gulleler', 235, 80], ['tekerlek', -225, 70], ['yirtikbayrak', 160, 150]],
      [['dikenli', -150, 0], ['dikenli', 150, 20], ['kalkan', 0, 120], ['mizraklar', 330, 60]],
      [['karakule', 0, 0], ['demirates', 225, 60], ['silahsandik', -205, 70]],
      [['kilic', 0, 0], ['gelincik', -95, 40], ['gelincik', 90, 45], ['kalkan', 160, -10]],
      [['sleyt', 0, 0], ['sleytkaya', 205, 60]],
      [['mancinik_', 0, 0], ['gulleler', -240, 60], ['tekerlek', 230, 60]],
    ],
    7: [
      [['mezarkulube', 0, 0], ['avluodun', -240, 60], ['kova', -170, 120]],
      [['avlubank', 0, 0], ['mezar4', -190, 20], ['mumlar', 140, 30]],
      [['avlukaya', 0, 0], ['avlucali', 170, 30]],
    ],
  }
  const scenesPlaced = []
  for (const [zs, list] of Object.entries(SCENE)) {
    const z = +zs
    for (const parts of list) {
      let best = null, bv = -1e9
      soft = false
      for (let t = 0; t < 16000; t++) {
        if (t === 8000) { if (best) break; soft = true }
        const x = PIN[z][0] + span(-2700, 2700), y = PIN[z][1] + span(-2500, 2500)
        if (zone(x, y) !== z) continue
        if (!parts.every(([id, a, b]) => okAt(id, x + a, y + b, z, wide(id), 0.5, 80))) continue
        // Önünde (altında) yol ya da savaş alanı olsun, öteki sahnelerden uzak dursun.
        const front = min(...[120, 200, 280, 360].map((d) => roadGap(x, y + 80 + d) + d * 0.3)), near = min(...arenas.filter((a) => a[2] === z).map(([a, b]) => hypot(a - x, (b - y - RY * 0.9) * 1.2)))
        const far = min(900, ...scenesPlaced.map(([a, b]) => hypot(a - x, b - y)))
        const v = far * 1.1 - min(front, 260) * 1.6 - min(near, 900) * 0.25 + rnd() * 60
        if (v > bv) { bv = v; best = [x, y] }
      }
      soft = false
      if (!best) { console.log('sahne sığmadı', z, parts[0][0]); continue }
      scenesPlaced.push(best)
      for (const [id, a, b] of parts) put(id, best[0] + a, best[1] + b, wide(id), z)
    }
  }

  // ---- 4) Ağaçlar: 3-5'lik korular. Bölge başına sayı sabit.
  const TREES = {
    1: ['mese', 'mese2', 'ihlamur', 'yabanelma', 'mese2'], 2: ['hus', 'hus2', 'kavak', 'kavak', 'zeytin'], 3: ['kuruagac', 'agliagac', 'kozaagac', 'kovukagac', 'kuruagac'],
    4: ['cam', 'cam2', 'camyasli', 'cam3', 'cam3'], 5: ['akcaagac', 'kizilakca', 'altinhus', 'kizilmese'], 6: ['sogut', 'sogut2', 'bataklikservi', 'kizilagac'],
    7: ['porsuk2', 'yosunagac', 'yosunagac'], 8: ['karlicam', 'karcam1', 'karcam2', 'karcam1', 'buzagac'], 9: ['yanikagac', 'yanik2', 'yanik3'], 10: ['dikenagac', 'bezagac'],
  }
  const COUNT = { 1: 32, 2: 28, 3: 21, 4: 48, 5: 30, 6: 28, 7: 24, 8: 46, 9: 15, 10: 24 }
  const ROCKS = { 1: ['deretas'], 2: ['ciftkaya'], 3: ['orumkaya'], 4: ['tekkaya', 'uctas'], 5: ['kehkaya'], 6: ['sistas'], 7: [], 8: ['kartas', 'karyigin'], 9: ['bazaltkaya', 'karatas', 'kucukbazalt', 'lavkaya'], 10: ['sleytkaya', 'karataslar'] }
  const RN = { 1: 6, 2: 6, 3: 6, 4: 12, 5: 6, 6: 6, 7: 0, 8: 9, 9: 16, 10: 14 }
  // Küçük süsler: yürünür, önünü kapatmaz.
  const DECO = {
    0: [], 1: ['papatya', 'mavicice', 'gelincik2', 'yuvarlakcali', 'yesilot', 'yesilot', 'yesilot', 'acikegrelti'], 2: ['saricali', 'bugdayot', 'bugdayot', 'bugdayot'], 3: ['orumcali', 'orumdal', 'orumegrelti', 'orumot', 'orumot', 'kahvemantar'], 4: ['cali', 'egrelti', 'ardic', 'mavicicek', 'mantarlar', 'kozalak'], 5: ['yaprakyigin', 'kehmantar', 'turuncucali', 'altinot', 'altinot', 'kizilegrelti'], 6: ['saz', 'karasaz', 'genisyaprak', 'siscali'], 7: ['avlucali', 'avluegrelti', 'avluot', 'avluot', 'solukmantar'],
    8: ['karcali', 'karot', 'karot', 'karkuru', 'kartumsek'], 9: ['korcali', 'kulot', 'kulot'], 10: ['dikencali', 'kizilot', 'kizilot', 'olucali', 'gelincik'],
  }
  for (let z = 1; z <= 10; z++) {
    // Haritaya eşit yayılır: en çok üç ağaç bir arada, taçlar değmez, aynı ağaç yan yana gelmez.
    const grove = [], near = (x, y, w) => grove.filter(([a, b, c]) => hypot(a - x, (b - y) * 1.35) < (w + c) * 0.74)
    const cluster = (x, y, w) => { const q = near(x, y, w); for (const g of q) for (const o of near(g[0], g[1], g[2])) if (!q.includes(o)) q.push(o); return q.length }
    let left = COUNT[z], cocoon = 0
    for (let t = 0; t < 5000 && left > 0; t++) {
      const pair = grove.length && rnd() < 0.36 ? pick(grove) : null
      let best = null, bv = -1
      for (let i = 0; i < (pair ? 24 : 40); i++) {
        const id = pick(TREES[z]), w = wide(id) * span(0.82, 1.12), a = rnd() * 2 * PI, q = pair ? (w + pair[2]) * span(0.58, 0.74) : 0
        const x = pair ? pair[0] + cos(a) * q : PIN[z][0] + span(-3000, 3000), y = pair ? pair[1] + (sin(a) * q) / 1.35 : PIN[z][1] + span(-2700, 2700)
        if ((id === 'kozaagac' && cocoon > 1) || !okAt(id, x, y, z, w)) continue
        const by = near(x, y, w)
        if (pair ? cluster(x, y, w) > 2 : by.length) continue
        if (grove.some(([a, b, , o]) => o === id && hypot(a - x, (b - y) * 1.35) < 440)) continue
        const v = pair ? rnd() : min(4000, ...grove.map(([a, b]) => hypot(a - x, (b - y) * 1.35)))
        if (v > bv) { bv = v; best = [x, y, w, id] }
      }
      if (!best) continue
      const [x, y, w, id] = best
      if (objects.some((o) => o[7] === 'ejder' && abs(o[1] - x) < 430 && y > o[2] - 160 && y < o[2] + 640)) continue
      put(id, x, y, w, z); grove.push(best); left--; if (id === 'kozaagac') cocoon++
    }
    { // ölçüm: birbirine yakın ağaçların en büyük öbeği
      const seen = new Set(); let big = 0
      grove.forEach((g, i) => { if (seen.has(i)) return; const q = [i]; seen.add(i); for (const k of q) grove.forEach((o, j) => { if (!seen.has(j) && hypot(o[0] - grove[k][0], (o[1] - grove[k][1]) * 1.35) < (o[2] + grove[k][2]) * 0.72) { seen.add(j); q.push(j) } }); big = max(big, q.length) })
      console.log('eşya: bölge', z, 'ağaç', grove.length, 'en büyük öbek', big) }
    for (let t = 0, n = 0; t < 4000 && n < RN[z] && ROCKS[z].length; t++) {
      const x = PIN[z][0] + span(-3000, 3000), y = PIN[z][1] + span(-2700, 2700), id = pick(ROCKS[z]), w = wide(id) * span(0.7, 1.15)
      if (okAt(id, x, y, z, w, 0.6)) { put(id, x, y, w, z); n++ }
    }
    if (left) console.log('ağaç kaldı', z, left)
  }
  // ---- 5) Alan kenarı ve boşluklar: çalı, ot, çiçek, taş
  const deco = (id, x, y, z, w) => objects.push([7, round(x), round(y), round(w), 0, 0, z, id])
  const small = (id) => (UC[id] ? wide(id) : { bracken: 105, blight: 95, leafbed: 130, leafbed7: 0, bolete: 80, marsh: 120, tuft0: 100, tuft1: 110, tuft2: 105, tuft3: 100 }[id])
  const freeDeco = (x, y, z, m = 60) => zone(x, y) === z && !yard(x, y) && landGap(x, y) > 60 && townDist(x, y) > 1.25 && roadGap(x, y) > 34 && !water(x, y) && !water(x, y + 25) && solid.every(([a, b, w]) => hypot(a - x, (b - y) * 1.5) > w * 0.36 + m * 0.4)
  for (const [cx, cy, z] of arenas) {
    const list = DECO[z]
    if (!list || !small(list[0])) continue
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * 2 * PI + span(-0.15, 0.15), r = span(0.92, 1.2), x = cx + cos(a) * RX * r, y = cy + sin(a) * RY * r, id = pick(list)
      if (freeDeco(x, y, z)) deco(id, x, y, z, small(id) * span(0.75, 1.1))
    }
  }
  for (let z = 1; z <= 10; z++) for (let n = 0, t = 0; n < (z === 4 ? 45 : 50) && t < 4000; t++) {
    const x = PIN[z][0] + span(-3000, 3000), y = PIN[z][1] + span(-2700, 2700), id = pick(DECO[z])
    if (!freeDeco(x, y, z) || arenas.some(([a, b]) => hypot((a - x) / RX, (b - y) / RY) < 0.9)) continue
    deco(id, x, y, z, small(id) * span(0.7, 1.05)); n++
  }
  console.log('eşya', objects.length, 'ağaç', objects.filter((o) => o[0] === 4).length, 'kaya', objects.filter((o) => o[0] === 5).length)
  return { objects, arenas, guards }
}

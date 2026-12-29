// Yaratık slotlarının yerini hesaplar → camps.js. node terrain/camps.cjs <tek kişilik html> (playwright ve Chrome ister).
// Yürünebilir zemini oyunun kendisinden okur; sonuç sabit sayılardır, böylece herkeste aynıdır.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.BROWSER_PATH || '/usr/bin/google-chrome' }), p = await b.newPage()
  await p.goto('file://' + path.resolve(process.argv[2])); await p.waitForSelector('#loader', { state: 'hidden', timeout: 120000 })
  const out = await p.evaluate(() => {
    const flat = (a, b) => hypot(a.x - b.x, (a.y - b.y) * 1.3), all = []
    const road = (x, y) => highway[indexAt(x, y)]
    const trees = scenery.filter((o) => o.t < 60)
    for (let z = 1; z <= 10; z++) {
      const boss = spawn.find((m) => m.zone === z && bestiary[m.species][1] === 3), cand = []
      const reach = (q) => route(areas[z], q).length > 0
      for (let y = 40; y < H; y += 48) for (let x = 40; x < W; x += 48) {
        if (zoneAt(x, y) !== z || !onFloor(null, x, y) || townDist(x, y) < (y < 5200 ? 1.6 : 1.55)) continue
        const c = pos(x, y)
        let open = 0, lane = 0
        for (const r of [95, 185]) for (let k = 0; k < 12; k++) { const q = stepAt(c, (k * T) / 12, r); if (zoneAt(q.x, q.y) === z && onFloor(null, q.x, q.y) && walkLine(c, q)) open++; if (road(q.x, q.y)) lane++ }
        if (road(x, y)) lane += 4
        if (open < 17 || lane > 7) continue
        if (crossings.some(([a, d, w, h]) => abs(x - a) < w / 2 + 330 && abs(y - d) < h / 2 + 300)) continue
        if (boss && flat(boss, c) < 640) continue
        // Güneyindeki ağaç ve yapı yaratığı örter.
        const hide = trees.reduce((n, o) => { const h = (o.w * SCENE.layout[o.t][3]) / SCENE.layout[o.t][2]; return n + (o.y > y - 60 && o.y - h * 0.8 < y + 80 && abs(o.x - x) < o.w * 0.4 + 150 ? 1 : 0) }, 0)
        const town = max(0, 1.7 - townDist(x, y))
        cand.push({ x, y, s: open * 9 - lane * 13 - hide * 26 - town * 120 })
      }
      all.push({ z, boss: boss && { x: boss.x, y: boss.y }, cand })
    }
    // Slotlar bölge sınırında da birbirinden uzak durur.
    const chosen = [], rnd0 = (() => { let s = 77; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296 })()
    for (const { z, cand, boss } of all) {
      const want = z > 2 ? 5 : 4
      let best = null
      for (let t = 0; t < 900; t++) {
        const set = []
        let score = 0
        for (let k = 0; k < want; k++) {
          let top = null
          for (let j = 0; j < 26; j++) {
            const c = cand[floor(rnd0() * cand.length)]
            let near = 2100
            for (const o of set) near = min(near, flat(o, c))
            for (const o of chosen) near = min(near, flat(o, c))
            const v = near * 0.42 + c.s * 0.8 - (near < 1000 ? 900 : 0)
            if (!top || v > top.v) top = { ...c, v, near }
          }
          if (top.near < 850) { score -= 1200; continue }
          set.push(top)
        }
        let low = 2100
        for (const a of set) { score += a.s * 0.8; for (const o of set) if (o !== a) low = min(low, flat(a, o)) }
        score += low * 1.3 + set.length * 700
        if (!best || score > best.score) best = { score, set, low }
      }
      const home = areas[0], set = best.set.filter((s) => reachable(s))
      function reachable(s) { return route(areas[z], s).length > 0 || dst(areas[z], s) < 60 }
      set.forEach((s) => chosen.push(s))
      best.set = set; best.z = z
      chosen[z + 'r'] = best
    }
    // Slot içindeki yerler
    const spread = (c, n, gap, z) => {
      let best = null
      for (let t = 0; t < 260; t++) {
        const pts = [], turn = rnd0() * T
        for (let k = 0; k < n * 14 && pts.length < n; k++) {
          const r = gap * (n <= 3 ? 0.62 : n === 4 ? 0.74 : 0.86) * (0.82 + rnd0() * 0.4), a = turn + (pts.length * T) / n + (rnd0() - 0.5) * 0.7, q = n === 1 ? c : n === 5 && pts.length === 4 ? pos(c.x + (rnd0() - 0.5) * 40, c.y + (rnd0() - 0.5) * 40) : stepAt(c, n === 5 ? turn + (pts.length * T) / 4 + (rnd0() - 0.5) * 0.4 : a, r)
          if (!onFloor(null, q.x, q.y) || zoneAt(q.x, q.y) !== z || !walkLine(c, q) || road(q.x, q.y)) continue
          if (pts.every((o) => dst(o, q) > gap * 0.76)) pts.push(pos(round(q.x), round(q.y)))
        }
        let low = 999
        for (const a of pts) for (const o of pts) if (a !== o) low = min(low, dst(a, o))
        const v = pts.length * 1000 + low
        if (!best || v > best.v) best = { v, pts }
      }
      return best.pts
    }
    const res = []
    for (let z = 1; z <= 10; z++) {
      const { set } = chosen[z + 'r'], town = (s) => hypot(s.x - 8000, (s.y - 5200) * 1.3), sorted = set.slice().sort((a, b) => town(a) - town(b)), hard = z > 2
      const lo = areas[z].low, hi = z === 10 ? 35 : areas[z + 1].low - 1, at = (f) => round(lo + (hi - lo) * f)
      // En uzak ve sakin yer elitin, en açık yer partinindir. Kalanlar şehirden uzaklaştıkça zorlaşır.
      const elite = hard ? sorted.pop() : null, party = sorted.slice().sort((a, b) => b.s - a.s)[0], solo = sorted.filter((s) => s !== party)
      const row = []
      solo.forEach((s, k) => { const f = solo.length > 1 ? k / (solo.length - 1) : 0; row.push(['tek', k % 3, at(f), spread(s, 4, 215, z)]) })
      row.push(['parti', z % 3, hi, spread(party, 5, 178, z)])
      if (elite) row.push(['elit', (z + 1) % 3, hi, [pos(elite.x, elite.y)]])
      res.push({ z, low: round(chosen[z + 'r'].low), n: set.length, cand: all[z - 1].cand.length, row })
    }
    return res
  })
  for (const r of out) console.log(r.z, 'aday', r.cand, 'slot', r.n, 'en yakın iki slot', r.low, r.row.map((v) => v[0] + ':' + v[3].length + ' sv' + v[2]).join(' '))
  fs.writeFileSync(path.join(__dirname, '..', 'camps.js'), '// Yaratık slotları. terrain/camps.cjs üretir, elle değiştirilebilir. [tür, bölgedeki yaratık sırası, seviye, [[x, y]…]]\nconst CAMPS = [[],\n' + out.map((r) => '  [ // ' + r.z + '\n' + r.row.map((v) => '    ' + JSON.stringify([v[0], v[1], v[2], v[3].map((q) => [q.x, q.y])])).join(',\n') + '],\n').join('') + ']\n')
  await b.close()
})()

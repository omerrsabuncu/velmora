const $ = (id) => document.getElementById(id),
  { hypot, sin, cos, atan2, PI, max, min, abs, round, floor, ceil, sqrt } = Math,
  T = PI * 2,
  ratio = 0.69
const clamp = (x, l, h) => max(l, min(h, x)),
  rnd = (l, h) => l + Math.random() * (h - l),
  pick = (a) => a[floor(Math.random() * a.length)],
  pos = (x, y) => ({ x, y }),
  dst = (a, b) => hypot(a.x - b.x, (a.y - b.y) / ratio),
  ang = (a, b) => atan2((b.y - a.y) / ratio, b.x - a.x),
  dir = (a) => (8 + round((a * 8) / T)) % 8,
  stepAt = (p, a, r) => pos(p.x + cos(a) * r, p.y + sin(a) * r * ratio)
const areas = PIN.map(([x, y, name, sub, desc], i) => ({
  x,
  y,
  name,
  sub,
  desc,
  low: [0, 1, 3, 5, 8, 11, 15, 19, 23, 27, 31, 28][i],
}))
const citizens = sites
  .filter(([t]) => t >= 18 && t < 22)
  .map(([t, x, y, w], i) => ({
    kind: 'person',
    t,
    x,
    y,
    w,
    name: ['Potçu', 'Büyü Ustası', 'Muhafız', 'Depocu'][i],
    action: ['shop', 'skills', 'guide', 'bank'][i],
  }))
citizens.push(
  {kind:'person', t:22, x:8000, y:5255, w:280, name:'Büyülü Örs',action:'forge'},
  {kind:'person', t:23, x:8340, y:5260, w:218, name:'Parşömenci',action:'scrolls'}
)
const scenery = SCENE.forest.map(([t, x, y, w, f, v, zone]) => ({ kind: 'land', x, y, t, w, f, v, zone }))
// Slotlar camps.js içindedir: tek kişilik (4), parti (5) ve elit (1). Her slotta tek tür ve tek seviye bulunur.
const spawn = CAMPS.flatMap((rows, z) =>
  rows.flatMap(([kind, sort, level, spots], n) =>
    spots.map(([x, y]) => ({ species: sort, level, x, y, zone: z, camp: z * 10 + n, pack: { parti: 2 }[kind] || 0, elite: kind === 'elit' })),
  ),
)
for (const z of [4, 10]) spawn.push({ species: z === 4 ? 'alpha' : 'emperor', level: z === 4 ? 10 : 35, x: PIN[z][0], y: PIN[z][1] - 239, zone: z, camp: z * 10 + 9, pack: 0, elite: false })
// Batık Mezarlık bekçileri. Sıraları (anahtarları) değişmesin diye listenin sonuna eklenir. [tür, seviye, yerler]
const GUARDS = [
  ['warden', 28, [[12700, 9430], [12770, 9600], [12900, 9480]]],
  ['fury', 30, [[13010, 9700], [13200, 9790], [13170, 9640]]],
  ['warden', 32, [[13330, 9190], [13540, 9180], [13450, 9310]]],
  ['fury', 34, [[13450, 9760], [13640, 9690], [13490, 9620]]],
  ['wyrm', 35, [[13880, 9590]]],
  ['wyrm', 35, [[14700, 9440]]],
]
GUARDS.forEach(([species, level, spots], n) => spots.forEach(([x, y]) => spawn.push({ species, level, x, y, zone: 11, camp: 110 + n, pack: 0, elite: species === 'wyrm' })))
// Zindanın kapısı. İçi yapılana kadar yalnız bilgi penceresi açar.
const gate = { kind: 'gate', x: CRYPT.gate[0], y: CRYPT.gate[1], w: CRYPT.gate[2], name: 'Batık Mezarlık · Zindan', action: 'kapi' }
const camps = [] // assignHabitats doldurur
// A shared, 16-unit navigation lattice keeps both banks connected only at bridges.
const grid = 16,
  nx = W / grid,
  ny = H / grid,
  ncells = nx * ny,
  nav = new Uint8Array(ncells)
const indexAt = (x, y) => round(x / grid) + round(y / grid) * nx,
  cell = (n) => pos((n % nx) * grid, floor(n / nx) * grid)
const highway = new Uint8Array(ncells)
const dirs = [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -nx - 1]
function makeGrids() {
  const tmp = document.createElement('canvas')
  tmp.width = nx
  tmp.height = ny
  const c = tmp.getContext('2d', { willReadFrequently: true })
  c.scale(1 / grid, 1 / grid)
  c.lineCap = c.lineJoin = 'round'
  for (let track of [...paths, ...CITY.lanes]) {
    smoothTrack(c, track)
    c.lineWidth = track[0] * 0.81
    c.stroke()
  }
  let ink = c.getImageData(0, 0, nx, ny).data
  for (let i = 0; i < ncells; i++)
    highway[i] = ink[i * 4 + 3] >= 112 || hypot(((i % nx) * grid - 8000) / 800, (floor(i / nx) * grid - 5200) / 520) < 1
  for (let track of paths) {
    smoothTrack(c, track)
    c.lineWidth = track[0] + 545
    c.stroke()
  }
  const oval = (x, y, w, h) => {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, T)
    c.fill()
  }
  for (let [x, y, w, h] of clearings) oval(x, y, w + 60, h + 60)
  // Ada, kapı önü ve oraya giden patikalar
  oval(...CRYPT.isle); oval(...CRYPT.glade)
  for (const track of CRYPT.trails) { smoothTrack(c, track); c.lineWidth = track[0] + 170; c.stroke() }
  c.globalCompositeOperation = 'destination-out'
  for (let { t, x, y, w } of scenery) {
    if (t >= 60) continue
    if (t < 5) oval(x, y - w * 0.04, w * (t === 2 ? 0.23 : 0.15) + 14, w * 0.09 + 14)
    else if (t === 5) oval(x, y - w * 0.21, w * 0.4, w * 0.23)
    else if (t === 9) oval(x, y - 7, 32, 25)
    else if (t === 16) oval(x, y - 80, 158, 98)
    else if (t === 8 || t === 10 || t === 11) oval(x, y - w * 0.17, w * 0.43, w * 0.23)
    else if(t>=24){
      const tower=[40,41,48,51].includes(t)
      oval(x,y-w*(tower?.22:.115),w*([44,45,35].includes(t)?.235:.43),w*(tower?.26:.146)+6)
    }
    else if (t >= 12) {
      let a = t === 14 ? 0.4 : 0.29
      oval(x, y - w * a, w * 0.5 + 10, w * (t === 14 ? 0.42 : 0.31) + 8)
    }
  }
  for (const [x, y, w, h] of POOLS) oval(x, y, w * 0.74, h * 0.74)
  { // Adanın çevresindeki su halkası
    const [x, y, w, h] = CRYPT.isle, [, , W2, H2] = CRYPT.moat
    c.beginPath(); c.ellipse(x, y, W2 - 30, H2 - 20, 0, 0, T); c.ellipse(x, y, w - 22, h - 14, 0, 0, T); c.fill('evenodd')
  }
  c.globalCompositeOperation = 'source-over'
  for (const line of [...BOARDS, ...CRYPT.boards]) {
    c.beginPath()
    line.forEach((p) => c.lineTo(...p))
    c.lineWidth = 112
    c.stroke()
  }
  c.globalCompositeOperation = 'destination-out'
  for (const { x, y, w } of citizens) oval(x, y - w * 0.3, w * 0.48, w * 0.27)
  // Walls meet the navigation mask, with two openings on the east-west road.
  c.save()
  c.lineCap = 'butt'
  c.lineWidth = 150
  for (const line of CITY.walls) {
    c.beginPath()
    // Çizgi surun ortasından geçer. Sur kalınlığı içeri doğrudur.
    line.forEach(([x, y]) => c.lineTo(8000 + (x - 8000) * 0.972, 5200 + (y - 5200) * 0.968))
    c.stroke()
    for (const [x, y] of line) oval(x, y, 122, 84)
  }
  for (const [[a, y], [b], dir] of CITY.arches)
    for (const [p, q] of [[a, (a + b) / 2 - 92], [(a + b) / 2 + 92, b]]) c.fillRect(p, min(y, y + dir * 128), q - p, 128)
  c.restore()
  for (let [x, y, w, h] of crossings)
    for (let dy of [-1, 1]) c.fillRect(x - w * 0.5 - 24, y + h * 0.5 * dy - 30, w + 48, dy > 0 ? 92 : 48)
  let raw = c.getImageData(0, 0, nx, ny).data
  for (let i = 0; i < ncells; i++) {
    const x = (i % nx) * grid,
      y = floor(i / nx) * grid
    nav[i] = raw[i * 4 + 3] > 128 && !wet(x, y) ? 1 : 0
  }
  let cardinal = dirs.slice(0, 4)
  let q = [indexAt(HOME.x, HOME.y)]
  nav[q[0]] = 2
  for (let j = 0; j < q.length; j++)
    for (let d of cardinal) {
      let v = q[j] + d
      if (nav[v] === 1) {
        q.push(v)
        nav[v] = 2
      }
    }
  for (let i = 0; i < ncells; i++) nav[i] = +(nav[i] === 2)
  for (let s of spawn) if (!onFloor(null, s.x, s.y)) Object.assign(s, cell(nearest(s)))
}
function onFloor(_, x, y) {
  return !!nav[indexAt(x, y)] && x > 0 && y > 0 && x < W && y < H
}
function nearest(p) {
  let x = round(p.x / grid),
    y = round(p.y / grid),
    candidate = -1,
    dBest = Infinity
  const test = (a, b) => {
    let n = b * nx + a
    if (a < 0 || b < 0 || a >= nx || b >= ny || !nav[n]) return
    let score = (p.x - a * grid) ** 2 + (p.y - b * grid) ** 2
    if (score < dBest) {
      candidate = n
      dBest = score
    }
  }
  for (let ring = 0; ring < max(nx, ny); ring++) {
    for (let k = -ring; k <= ring; k++) {
      test(x + k, y - ring)
      test(x + k, y + ring)
      test(x - ring, y + k)
      test(x + ring, y + k)
    }
    if (dBest < ((ring + 0.45) * grid) ** 2) break
  }
  return candidate < 0 ? indexAt(HOME.x, HOME.y) : candidate
}
// Visit every lattice square touched by the continuous segment, even near corners.
function walkLine(a, b) {
  let x = round(a.x / grid),
    y = round(a.y / grid)
  const tx = round(b.x / grid),
    ty = round(b.y / grid)
  const sx = Math.sign(tx - x),
    sy = Math.sign(ty - y)
  const dx = abs(b.x - a.x),
    dy = abs(b.y - a.y)
  const stepX = sx ? grid / dx : Infinity,
    stepY = sy ? grid / dy : Infinity
  let tX = sx ? abs((x + sx * 0.5) * grid - a.x) / dx : Infinity
  let tY = sy ? abs((y + sy * 0.5) * grid - a.y) / dy : Infinity
  while (x !== tx || y !== ty) {
    if (x === tx) {
      y += sy
      tY += stepY
    } else if (y === ty) {
      x += sx
      tX += stepX
    } else if (abs(tX - tY) < 1e-7) {
      if (!nav[y * nx + x + sx] || !nav[(y + sy) * nx + x]) return false
      x += sx
      y += sy
      tX += stepX
      tY += stepY
    } else if (tX < tY) {
      x += sx
      tX += stepX
    } else {
      y += sy
      tY += stepY
    }
    if (!nav[y * nx + x]) return false
  }
  return !!nav[y * nx + x]
}
// A* uses a binary heap and projects blocked destinations to the nearest accessible ground.
const back = new Int32Array(ncells),
  cost = new Float64Array(ncells)
function route(a, b, roads = false) {
  if (!roads && walkLine(a, b)) return [pos(b.x, b.y)]
  let s = nearest(a),
    e = nearest(b),
    ex = e % nx,
    ey = floor(e / nx)
  const heap = []
  function push(n, g) {
    let dx = abs((n % nx) - ex),
      dy = abs(floor(n / nx) - ey)
    let f = g + dx + 1.45 * dy - 0.68 * min(dx, dy),
      i = heap.length
    while (i > 0) {
      let p = (i - 1) >> 1
      if (heap[p].f <= f) break
      heap[i] = heap[p]
      i = p
    }
    heap[i] = { n, f, g }
  }
  function pop() {
    let first = heap[0],
      last = heap.pop()
    if (heap.length) {
      let i = 0
      while (i * 2 + 1 < heap.length) {
        let k = i * 2 + 1
        if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++
        if (heap[k].f >= last.f) break
        heap[i] = heap[k]
        i = k
      }
      heap[i] = last
    }
    return first
  }
  cost.fill(Infinity)
  cost[s] = 0
  push(s, 0)
  while (heap.length) {
    let { n, g } = pop()
    if (n === e) break
    if (g > cost[n]) continue
    for (let d of dirs) {
      let m = n + d
      if (!nav[m]) continue
      let diag = abs(d) !== 1 && abs(d) !== nx
      if (diag) {
        let dy = d > 0 ? nx : -nx
        if (!nav[n + dy] || !nav[m - dy]) continue
      }
      let c = g + (diag ? 1.77 : abs(d) === 1 ? 1 : 1.45) * (roads && !highway[m] ? 3.4 : 1)
      if (c < cost[m]) {
        back[m] = n
        cost[m] = c
        push(m, c)
      }
    }
  }
  if (!Number.isFinite(cost[e])) return []
  let raw = []
  if (onFloor(null, b.x, b.y)) raw.push(pos(b.x, b.y))
  for (let n = e; n !== s; n = back[n]) raw.push(cell(n))
  raw.push(cell(s))
  let res = [],
    at = a
  // Leave slight clearance around corners so that steering and simulation agree.
  while (raw.length) {
    let i = raw.length - 1
    while (i > 0 && (!roads || dst(at, raw[i - 1]) < 260) && walkLine(at, raw[i - 1])) i--
    if (!walkLine(at, raw[i])) break
    at = raw[i]
    res.push(at)
    raw.length = i
  }
  return res
}

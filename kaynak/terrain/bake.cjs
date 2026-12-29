// Generates offline terrain, static scenery and the cartographer's base from world.js.
const { createCanvas, loadImage } = require('@napi-rs/canvas'),
  sharp = require('sharp'),
  fs = require('fs')
const lookup = Function(
  fs.readFileSync('world.js', 'utf8') +
    ';return {W,H,paths,clearings,crossings,stream,river,bank,townDist,sites,smoothTrack,spawnGroups,wet,crossing,PIN:PIN.slice(0,11),zoneAt:baseZone,CITY,POOLS,BOARDS}',
)()
const {
  W,
  H,
  paths,
  clearings,
  crossings,
  river,
  bank,
  townDist,
  sites,
  smoothTrack,
  spawnGroups,
  wet,
  crossing,
  PIN,
} = lookup
const {settlePixels,castShape,isNatural,roofPixels}=Function(fs.readFileSync('ground.js','utf8').split('/*RUNTIME*/')[0]+';return {settlePixels,castShape,isNatural,roofPixels}')()
const {CITY,POOLS,BOARDS}=lookup,layout = require('./rect.json').slice(0,56)
let seed = 4256
const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const { ceil, sin, cos, floor, round, hypot, abs, min, max, PI } = Math,
  clamp = (q) => min(1, max(0, q)),
  pick = (a) => a[floor(rnd() * a.length)],
  span = (a, b) => a + (b - a) * rnd()
const noise = new Float32Array(512 * 512).map(() => rnd() - 0.5)
function N(x, y, s) {
  let xx = x / s,
    yy = y / s,
    i = floor(xx),
    j = floor(yy),
    u = xx - i,
    v = yy - j,
    a = (j % 512) * 512,
    b = ((j + 1) % 512) * 512,
    k = i % 512,
    l = (i + 1) % 512
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  return (
    (noise[a + k] * (1 - u) + noise[a + l] * u) * (1 - v) + (noise[b + k] * (1 - u) + noise[b + l] * u) * v
  )
}
// Bölge sınırı düz çizgi yerine girintili çıkıntılı ilerler; komşu ağaçlar birbirine karışır.
function zoneAt(x, y) {
  const own = lookup.zoneAt(x, y)
  if (!own) return 0
  const a = min(W - 1, max(0, x + N(x + 500, y + 100, 520) * 900 + N(x + 900, y + 700, 150) * 330)),
    b = min(H - 1, max(0, y + N(x + 200, y + 1400, 520) * 900 + N(x + 1600, y + 300, 150) * 330))
  return lookup.zoneAt(a, b) || own
}
// Bataklık suyu: 0 kıyı, artı değer su. Kıyı çizgisi gürültüyle girintili olur.
function bog(x, y) {
  if (x < 9450 || x > 12850 || y < 6980 || y > 9120) return -1
  let k = -1
  for (const [a, b, w, h] of POOLS) k = max(k, 1 - hypot((x - a) / w, (y - b) / h))
  return k < -0.6 ? -1 : k + N(x + 40, y + 60, 150) * 0.62 + N(x, y, 48) * 0.24 + N(x, y, 15) * 0.07
}
const crossingPool = (x, y) => POOLS.some(([a, b, w, h, cut]) => cut && hypot((x - a) / w, (y - b) / h) < 1.35)
function stroke(c, style, width) {
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.lineWidth = width
  c.strokeStyle = style
  c.stroke()
}
function oval(c, x, y, w, h, col) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, PI * 2)
  c.fillStyle = col
  c.fill()
}
function poly(c, p, fill, edge, w = 1) {
  c.beginPath()
  c.moveTo(...p[0])
  for (let v of p.slice(1)) c.lineTo(...v)
  c.closePath()
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (edge) stroke(c, edge, w)
}
const mx = W / 4,
  my = H / 4,
  mask = createCanvas(mx, my).getContext('2d')
mask.scale(0.25, 0.25)
for (let [d, ...p] of [...paths, ...CITY.lanes]) {
  smoothTrack(mask, [d, ...p])
  stroke(mask, '#fff', d)
}
let road = mask.getImageData(0, 0, mx, my).data
const roadAt = (x, y) => road[(floor(y / 4) * mx + floor(x / 4)) * 4 + 3] > 100
// Yol kenarına işaretli uzaklık (dünya birimi): içeride eksi, dışarıda artı.
const roadGap = (() => {
  const far = 40, run = (inside) => {
    const d = new Float32Array(mx * my).fill(far)
    for (let i = 0; i < d.length; i++) if ((road[i * 4 + 3] > 100) === inside) d[i] = 0
    const pass = (from, to, step, near) => { for (let i = from; i !== to; i += step) { let v = d[i]; for (const [o, c] of near) { const q = d[i + o]; if (q !== undefined && q + c < v) v = q + c } d[i] = v } }
    pass(0, d.length, 1, [[-1, 1], [-mx, 1], [-mx - 1, 1.41], [-mx + 1, 1.41]])
    pass(d.length - 1, -1, -1, [[1, 1], [mx, 1], [mx + 1, 1.41], [mx - 1, 1.41]])
    return d
  }
  const out = run(true), inn = run(false)
  return (x, y) => {
    const a = min(mx - 2, max(0, x / 4 - 0.5)), b = min(my - 2, max(0, y / 4 - 0.5)), i = floor(a), j = floor(b), u = a - i, v = b - j, at = (k) => out[k] - inn[k], k = j * mx + i
    return 4 * ((at(k) * (1 - u) + at(k + 1) * u) * (1 - v) + (at(k + mx) * (1 - u) + at(k + mx + 1) * u) * v)
  }
})()
// Taş hücresi: her taş bütün olarak vardır ya da yoktur, kenar taş taş dağılır.
const cellAt = (x, y) => {
  let best = 1e9, second = 1e9, id = 0
  const ci = floor(x / 26), cj = floor(y / 19)
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
    const h = noise[((j * 97 + 40960) % 512) * 512 + ((i * 57 + 40960) % 512)], g = noise[((j * 31 + 40960) % 512) * 512 + ((i * 113 + 40960) % 512)]
    const d = ((x - (i + 0.5 + h * 0.75) * 26) / 26) ** 2 + ((y - (j + 0.5 + g * 0.75) * 19) / 19) ** 2
    if (d < best) { second = best; best = d; id = h + g } else if (d < second) second = d
  }
  return [id, Math.sqrt(second) - Math.sqrt(best)]
}
mask.clearRect(0, 0, W, H)
for (let [d, ...p] of paths) {
  smoothTrack(mask, [d, ...p])
  stroke(mask, '#fff', d + 460)
}
for (let [x, y, w, h] of clearings) oval(mask, x, y, w, h, 'white')
const wide = mask.getImageData(0, 0, mx, my).data
const open = (x, y) => wide[(floor(y / 4) * mx + floor(x / 4)) * 4 + 3] > 50
mask.clearRect(0, 0, W, H)
for (let [d, ...p] of paths) {
  smoothTrack(mask, [d, ...p])
  stroke(mask, '#fff', d + 168)
}
const small = mask.getImageData(0, 0, mx, my).data
const free = (x, y) => small[(floor(y / 4) * mx + floor(x / 4)) * 4 + 3] > 50
let forest = [],
  details = [],
  candles = []
function prop(t, x, y, w, flip = 0, roof = 0) {
  forest.push([t, round(x), round(y), round(w), +!!flip, roof])
}
const reserved = [...PIN.map(([x, y]) => [x, y]), ...spawnGroups.flatMap((g) => g[2])]
function reservedNear(x, y, r) {
  return reserved.some(([px, py]) => abs(x - px) < r && abs(y - py) < r * 0.75)
}
// Yola taşan büyük parçalar en yakın boş zemine kayar.
const onRoad = (x, y, w) => [-0.48, -0.24, 0, 0.24, 0.48].some((k) => roadAt(x + k * w, y - w * 0.04) || roadAt(x + k * w, y - w * 0.24) || roadAt(x + k * w, y + 16))
for (const s of sites) {
  const [t, x, y, w] = s
  if (t <= 23 || (t >= 40 && t <= 47) || t === 28 || t === 51 || !onRoad(x, y, w)) continue
  search: for (let r = 20; r < 520; r += 20)
    for (let k = 0; k < 24; k++) {
      const a = round(x + cos((k * PI) / 12) * r), b = round(y + sin((k * PI) / 12) * r * 0.8)
      if (onRoad(a, b, w) || wet(a, b) || sites.some((o) => o !== s && hypot(o[1] - a, (o[2] - b) * 1.5) < (o[3] + w) * 0.42) || reservedNear(a, b, max(120, w * 0.45))) continue
      console.log('kaydı', t, x, y, '->', a, b)
      s[1] = a
      s[2] = b
      break search
    }
}
for(let [t,x,y,w,f,v] of sites) if(t<18||t>=24)prop(t,x,y,w,f,v)
// Şehir zemini: evlerin önü taş, avlular toprak, boş köşeler çim.
mask.clearRect(0, 0, W, H)
for (const [t, x, y, w] of sites)
  if (townDist(x, y) < 1 && ![44, 45, 47, 9].includes(t)) {
    mask.save(); mask.translate(x, y - w * (t < 18 ? 0.2 : 0.1)); mask.scale(w * 0.82, w * 0.52)
    const g = mask.createRadialGradient(0, 0, 0.35, 0, 0, 1)
    g.addColorStop(0, '#ffff'); g.addColorStop(1, '#fff0'); mask.fillStyle = g; mask.fillRect(-1, -1, 2, 2); mask.restore()
  }
const apronMap = mask.getImageData(0, 0, mx, my).data
const apron = (x, y) => apronMap[(floor(y / 4) * mx + floor(x / 4)) * 4 + 3] / 255
const square = (x, y) => hypot((x - 8000) / 800, (y - 5200) / 520)
const yard = (x, y) => townDist(x, y) < 0.95 && !roadAt(x, y) && square(x, y) > 1.04 && apron(x, y) < 0.42
const natural = require('./placement.cjs')({ yard, bog, roadAt, W, H, N, rnd, span, pick, zoneAt, townDist, wet, open, free, reservedNear, sites })
forest.push(...natural.objects)
for (const v of natural.details)
  if (v[1] > 0 && v[2] > 0 && v[1] < W && v[2] < H && (townDist(v[1], v[2]) > 1.05 || v[5]) && !wet(v[1], v[2]) && !roadAt(v[1], v[2]) && !reservedNear(v[1], v[2], 80)) details.push(v)
forest.sort((a, b) => a[2] - b[2])
for (const o of forest) { o[5] ||= 0; o[6] = townDist(o[1], o[2]) < 1.04 ? 0 : sites.some((s) => s[1] === o[1] && s[2] === o[2]) ? lookup.zoneAt(o[1], o[2]) : zoneAt(o[1], o[2]) }
// Şehir ağaçlarının altı çimdir.
mask.clearRect(0, 0, W, H)
for (const [t, x, y, w] of forest)
  if (t < 5 && townDist(x, y) < 1) {
    mask.save(); mask.translate(x, y - w * 0.05); mask.scale(w * 0.95, w * 0.6)
    const g = mask.createRadialGradient(0, 0, 0.3, 0, 0, 1)
    g.addColorStop(0, '#ffff'); g.addColorStop(1, '#fff0'); mask.fillStyle = g; mask.fillRect(-1, -1, 2, 2); mask.restore()
  }
const lawnMap = mask.getImageData(0, 0, mx, my).data
const lawnAt = (x, y) => lawnMap[(floor(y / 4) * mx + floor(x / 4)) * 4 + 3] / 255
function dec(c, img, t, x, y, w, f) {
  const rect = layout[t],
    h = (rect[3] / rect[2]) * w
  c.save()
  c.translate(x, y)
  if (f) c.scale(-1, 1)
  c.drawImage(img, ...rect, -w / 2, -h, w, h)
  c.restore()
}
function shade(c, x, y, w, h, k) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  let g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, 'rgba(6,11,12,' + k + ')')
  g.addColorStop(0.58, 'rgba(7,10,16,' + k * 0.58 + ')')
  g.addColorStop(1, 'rgba(8,10,16,0)')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function brick(c, x, y, w, h, v) {
  let color = (k) => 'rgb(' + round(k * 1.02) + ',' + round(k * 0.96) + ',' + round(k * 0.83) + ')'
  let q = span(2, 5)
  poly(
    c,
    [
      [x + 2, y + q],
      [x + w - 4, y],
      [x + w, y + h - 4],
      [x + w - 4, y + h],
      [x, y + h - 2],
    ],
    color(v),
    '#35312a',
    1.35,
  )
  poly(
    c,
    [
      [x, y + 4],
      [x + 5, y],
      [x + w - 4, y - 1],
      [x + w, y + 2],
      [x + 6, y + 5],
      [x + 2, y + h - 5],
    ],
    color(v + 39),
  )
  for (let i = 0; i < w / 2; i++) {
    let a = x + rnd() * w,
      b = y + 3 + rnd() * (h - 4)
    c.fillStyle = pick(['#2419102b', '#fbe8c520', '#17191129'])
    c.fillRect(a, b, span(1, 6), span(1, 3))
  }
}
const bridge = require('./bridge.cjs')
const Scale = 0.55,
  TW = round(W * Scale),
  TH = round(H * Scale)
function noisePixel(x, y) {
  return (
    N(x + 200, y + 200, 210) * 0.46 +
    N(x + 53, y + 28, 58) * 0.26 +
    N(x + 40, y + 10, 18) * 0.18 +
    N(x, y, 5) * 0.1
  )
}
async function bake() {
  let read = async (name, x, y, width, height) =>
    sharp('terrain/source/' + name + '.webp')
      .extract({ left: x, top: y, width, height })
      .removeAlpha()
      .raw()
      .toBuffer()
  let grass = await read('mill', 654, 255, 287, 179),
    cobbles = await read('town', 817, 390, 364, 315)
  const colors=[[103,109,66],[101,117,52],[135,121,57],[72,88,73],[78,86,55],[138,93,43],[70,86,54],[94,92,81],[167,181,186],[97,55,39],[71,54,51]]
  const biomes=new Uint8Array(mx*my*3),peat=new Uint8Array(mx*my),dist=[]
  for(let j=0;j<my;j++)for(let i=0;i<mx;i++){
    // Her bölge yumuşak bir ağırlıkla katılır. Sınırın iki yanında aynı sonuç çıkar.
    const a=i*4,b=j*4,k=3*(j*mx+i)
    let lo=Infinity,sum=0,marsh=0,R=0,G=0,B=0
    for(let z=1;z<PIN.length;z++){
      const base=(a-PIN[z][0])**2+1.45*(b-PIN[z][1])**2
      dist[z]=base
      if(base<lo)lo=base
    }
    for(let z=1;z<PIN.length;z++){
      if(dist[z]-lo>1.9e7)continue
      const d=dist[z]-lo+N(a+z*411,b+z*173,460)*8.5e6+N(a+z*97,b+z*331,130)*4.2e6+N(a+z*31,b,38)*1.8e6
      const w=Math.exp(-d/1.55e6)
      if(z===6)marsh=w
      sum+=w;R+=colors[z][0]*w;G+=colors[z][1]*w;B+=colors[z][2]*w
    }
    peat[j*mx+i]=255*marsh/sum
    biomes[k]=R/sum;biomes[k+1]=G/sum;biomes[k+2]=B/sum
  }
  let pix = Buffer.alloc(TW * TH * 4)
  const mirror = (n, w) => (n % (w * 2) >= w ? 2 * w - 1 - (n % (w * 2)) : n % (2 * w))
  for (let j = 0; j < TH; j++) {
    let y = j / Scale,
      xr = river(y),
      bw = bank(y)
    for (let i = 0; i < TW; i++) {
      let x = i / Scale,
        p = (j * TW + i) * 4
      let v = noisePixel(x, y),
        b = N(x, y, 21),
        a = N(x, y, 121),
        m = N(x, y, 379)
      let u = (mirror(floor(x), 287) + mirror(floor(y), 179) * 287) * 3,
        gr = (grass[u] + grass[u + 1]) / 2 - 68
      let dx = townDist(x,y),
        city = dx < 1.02,
        dg = city ? min(square(x, y) - 1, (0.7 - apron(x, y) + lawnAt(x, y) * 0.5) * 0.8) + 0.081 * b + 0.12 * v : 1,
        d = abs(x - xr) - bw + 17 * b + v * 32
      const span0=crossings.some(([a,b,w,h])=>abs(x-a)<w/2&&abs(y-b)<h/2)
      // Kenarda yol: çiğnenmiş toprak bandı, dağılan taşlar, aralarında ot.
      const gapNow = city ? 99 : roadGap(x, y), onEdge = !city && !span0 && gapNow > -46 && gapNow < 78
      let lane=span0||(onEdge?false:roadAt(x+b*22+v*23,y+N(x,y,17)*22+v*25)), verge = 0, stone = 0, seam = 1
      if (onEdge) {
        const g = gapNow + N(x + 70, y + 20, 95) * 44 + N(x, y, 28) * 22, [id, joint] = cellAt(x, y)
        lane = g + id * 40 < -6
        seam = clamp(joint * 5.5)
        stone = lane ? 1 : 0
        verge = clamp(1 - (g - 4) / 50) * clamp(0.92 + N(x + 11, y + 5, 12) * 0.9)
      }
      const light=.94+v*.61+m*.13+N(x,y,900)*.18
      let grain=gr*1.25+15*(rnd()-.5)+9*b
      const ci=(Math.min(my-1,floor(y/4))*mx+floor(x/4))*3
      const rich=N(x,y,218)*14
      let R=(biomes[ci]+grain+rich)*light,G=(biomes[ci+1]+grain-rich*.28)*light,B=(biomes[ci+2]+grain*.81)*light
      if (city) {
        // Avlu: çiğnenmiş toprak ile çim arasında yumuşak geçiş
        const lawn = clamp(0.42 + N(x + 90, y + 40, 230) * 1.7 + N(x, y, 62) * 0.8 - apron(x, y) * 0.8 + lawnAt(x, y) * 0.85),
          k = clamp((1.02 - dx) * 30)
        const er = 118 + grain * 0.9, eg = 101 + grain * 0.85, eb = 75 + grain * 0.7
        R += ((er + (90 + grain - er) * lawn) * light - R) * k
        G += ((eg + (101 + grain - eg) * lawn) * light - G) * k
        B += ((eb + (57 + grain * 0.8 - eb) * lawn) * light - B) * k
      }
      if (verge > 0 && !lane) {
        // Patika toprağı bölgenin rengini taşır; karda ezilmiş kar gibi durur.
        const k = verge * 0.8, br = biomes[ci], bg = biomes[ci + 1], bb = biomes[ci + 2], peb = N(x + 3, y + 9, 7) > 0.3 ? 26 : 0
        const er = (br * 0.46 + 58 + grain * 1.1 + peb) * light, eg = (bg * 0.46 + 48 + grain * 1.05 + peb) * light, eb = (bb * 0.46 + 34 + grain + peb) * light
        R += (er - R) * k; G += (eg - G) * k; B += (eb - B) * k
      }
      const mire = bog(x, y), wetland = peat[ci / 3] / 255
      if (wetland > 0.05 && !lane && !city) {
        // Turba: koyu çamur dilleri, aralarında ıslak parıltı ve yosun öbekleri
        const n = N(x + 150, y * 1.7 + 80, 210) * 1.5 + N(x, y * 1.8, 58) * 0.9 + N(x, y, 19) * 0.35,
          m = clamp((n + 0.02) * 3.2) * 0.72 * wetland, gloss = max(0, N(x + 31, y * 3.4, 26) - 0.2) * 120 * m, moss = clamp((-n - 0.16) * 3) * 0.4 * wetland
        R += (57 + grain * 0.7 + gloss - R) * m; G += (54 + grain * 0.7 + gloss * 1.1 - G) * m; B += (39 + grain * 0.6 + gloss * 1.1 - B) * m
        R += (92 + grain - R) * moss; G += (105 + grain - G) * moss; B += (44 + grain * 0.7 - B) * moss
      }
      if (lane && mire > 0 && crossingPool(x, y)) lane = false
      let track = lane || dg < 0
      if (mire > -0.5 && !track) {
        // Islak toprak kıyıya yaklaştıkça koyulaşır, sonra sığ su ve yosunlu derinlik gelir.
        const mud = clamp((mire + 0.24) / 0.24) * 0.85
        R += (74 + grain * 0.7 - R) * mud; G += (69 + grain * 0.7 - G) * mud; B += (50 + grain * 0.6 - B) * mud
        if (mire > 0) {
          const deep = clamp(mire / 0.3), wave = N(x, y * 3.2, 17) * 11 + N(x, y * 3, 70) * 20, scum = clamp(N(x + 700, y * 1.7, 120) * 3.2 + N(x, y * 2, 24) * 1.1 - 0.35) * (1 - deep * 0.35),
            q = clamp(0.45 + mire * 6), sky = max(0, N(x + 90, y * 4.5, 30) - 0.17) * 95
          const wr = 52 - 25 * deep + wave * 0.7 + sky, wg = 70 - 13 * deep + wave + sky * 1.15, wb = 50 - 6 * deep + wave + sky * 1.1
          R += (wr + (82 - wr) * scum - R) * q; G += (wg + (99 - wg) * scum - G) * q; B += (wb + (45 - wb) * scum - B) * q
          if (mire < 0.028) { R += 15; G += 18; B += 14 }
        }
      }
      if (track) {
        let k = (mirror(floor(x), 364) + mirror(floor(y), 315) * 364) * 3,
          cc = (dg<0?1.26:1.48) + 0.33 * v + 0.12 * m,
          dirt = clamp(0.39 + v * 1.4 + 0.22 * b)
        let l = dg < 0 ? 1 : clamp(1.23 - dirt * 0.71)
        if (onEdge) {
          // Kenar taşlarının arası toprakla dolar, dibine gölge düşer.
          l *= 0.35 + 0.65 * seam
          R = biomes[ci] * 0.4 + 40 + grain; G = biomes[ci + 1] * 0.4 + 33 + grain; B = biomes[ci + 2] * 0.4 + 24 + grain
        }
        R = R * (1 - l) + (cobbles[k] * cc + 9 + grain * 0.28) * l
        G = G * (1 - l) + (cobbles[k + 1] * cc + 6 + grain * 0.27) * l
        B = B * (1 - l) + (cobbles[k + 2] * cc + 4 + grain * 0.3) * l
        if (!city) {
          // Yol bölgenin iklimine uyar: karda üstü kar tutar, kara topraklarda koyulaşır.
          const br = biomes[ci], bg = biomes[ci + 1], bb = biomes[ci + 2], avg = (br + bg + bb) / 3, lum = (R * 0.3 + G * 0.59 + B * 0.11) / (avg || 1), cold = clamp((bb - br + 6) / 16) * clamp((avg - 105) / 45), t = 0.2 + 0.25 * cold
          R += (br * lum - R) * t; G += (bg * lum - G) * t; B += (bb * lum - B) * t
          const dim = 1 - 0.24 * clamp((82 - avg) / 26); R *= dim; G *= dim; B *= dim
          const drift = 0.8 * cold * clamp(0.16 + N(x + 50, y * 1.5 + 30, 88) * 2.2 + N(x, y, 19) * 0.7 + (gapNow + 52) / 90)
          R += (br * 1.05 + grain - R) * drift; G += (bg * 1.05 + grain - G) * drift; B += (bb * 1.05 + grain - B) * drift
        }
      }
      if (d < 32 && !span0) {
        let f = clamp(0.65 - d * 0.024),
          bankLight = 55 + grain * 0.9 + v * 57
        R = R * (1 - f) + bankLight * f
        G = G * (1 - f) + bankLight * 0.93 * f
        B = B * (1 - f) + bankLight * 0.8 * f
        if (d < 0) {
          let ref = N(x, y * 3, 14) * 6 + N(x, y * 3, 64) * 26 + v * 42 + N(x, y * 4, 6) * 9 + 8 * rnd(),
            edge = Math.exp(d / 51)
          R = 24 + ref + 23 * edge
          G = 72 + ref + 39 * edge
          B = 80 + ref + 26 * edge
          if (d > -5) ((R += 30), (G += 26), (B += 22))
        }
      }
      pix[p] = max(0, min(255, R))
      pix[p + 1] = max(0, min(255, G))
      pix[p + 2] = max(0, min(255, B))
      pix[p + 3] = 255
    }
  }
  console.log('ground ready', forest.length, details.length)
  let base = createCanvas(TW, TH),
    c = base.getContext('2d'),
    data = c.createImageData(TW, TH)
  data.data.set(pix)
  c.putImageData(data, 0, 0)
  c.scale(Scale, Scale)
  let atlas = await loadImage('art/landmarks.webp')
  const walls = await require('./walls.cjs')({ CITY, realm: await loadImage('art/realm.webp'), first: 60 })
  walls.rects.forEach((r, i) => (layout[60 + i] = r))
  forest.push(...walls.entries)
  forest.sort((a, b) => a[2] - b[2])
  fs.writeFileSync('terrain/scene.json', JSON.stringify({ forest, layout }))
  for (let i = 0; i < 2000; i++) {
    let y = rnd() * H,
      x = river(y) + (rnd() < 0.5 ? -1 : 1) * (bank(y) + span(-32, 28)),
      r = span(3, 21)
    if (crossings.some(([a, b, w, h]) => abs(x - a) < w / 2 && abs(y - b) < h / 2 + 6)) continue
    shade(c, x, y, r * 1.7, r, 0.55)
    oval(c, x, y - r * 0.3, r, r * 0.56, pick(['#5e5d4f', '#4f493d', '#645e53', '#383c36']))
    oval(c, x - r * 0.2, y - r * 0.58, r * 0.72, r * 0.29, '#a1a29488')
  }
  const banks = []
  for (let i = 0; i < 620; i++) {
    let y = rnd() * H,
      x = river(y) + (rnd() < 0.5 ? -1 : 1) * (bank(y) + span(0, 64))
    const z = zoneAt(x, y), lush = N(x, y, 260)
    if (crossings.some((b) => abs(y - b[1] - 20) < b[3] * 0.5 + 105) || lush < -0.04) continue
    const t = lush > 0.12 ? pick([7, 7, 6]) : 6, w = span(35, 78) + max(0, lush) * 190
    banks.push([t, round(x), round(y), round(w), i % 2])
  }
  for (let i = 0; i < 80000; i++) {
    let x = rnd() * W,
      y = rnd() * H
    if (zoneAt(x, y) > 7 || N(x + 300, y + 900, 170) < 0.02 && rnd() < 0.8) continue
    if (bog(x, y) > -0.06) continue
    if (!open(x, y) || (townDist(x, y) < 1 && !yard(x, y)) || wet(x, y) || (roadAt(x, y) && rnd() < 0.96)) continue
    let n = span(4, 12),
      l = span(5, 18)
    for (let j = 0; j < n; j++) {
      let a = x + span(-15, 15),
        b = y + span(-6, 6)
      let hh = span(0.35, 1) * l,
        k = span(-5, 7)
      poly(
        c,
        [
          [a, b],
          [a + k, b - hh],
          [a + 2, b],
        ],
        pick(['#c6b85786', '#bdb75c94', '#2534117e', '#536b1fa1', '#cdd48668']),
      )
      if (i % 43 === 0) oval(c, a + k, b - hh, 2.6, 2, pick(['#f6dec7', '#f2bc3f', '#ed8c63', '#c2bef5']))
    }
  }
  // Yol kenarını örten ot öbekleri ve çakıllar.
  for (let i = 0; i < 260000; i++) {
    const x = rnd() * W, y = rnd() * H, g = roadGap(x, y)
    if (g < -30 || g > 44 || townDist(x, y) < 1.02 || wet(x, y) || bog(x, y) > -0.06 || N(x + 210, y + 40, 120) < -0.12) continue
    const z = zoneAt(x, y)
    if (rnd() < 0.2) { const r = span(2, 5.5); shade(c, x + 1, y + 1, r * 1.7, r, 0.4); oval(c, x, y, r, r * 0.62, z === 8 ? '#aeb8bd' : z >= 9 ? '#5b4a42' : pick(['#8d8571', '#777060', '#9b927a'])); oval(c, x - r * 0.2, y - r * 0.22, r * 0.55, r * 0.26, '#e9e2c83a'); continue }
    if (z === 8) { const w = span(9, 30); shade(c, x + 2, y + 3, w * 1.1, w * 0.4, 0.16); oval(c, x, y, w, w * 0.36, '#cfdce33c'); oval(c, x - w * 0.1, y - w * 0.07, w * 0.72, w * 0.23, '#edf5f950'); continue }
    if (z === 9 || z === 10 ? rnd() < 0.75 : g < -8 && rnd() < 0.6) continue
    const tones = z === 8 ? ['#dfe9ee', '#c9d6dc', '#9fb0b6'] : z === 5 ? ['#a8742f', '#8d5b24', '#c48f43'] : z >= 9 ? ['#4a352c', '#5a4033'] : z === 2 ? ['#a89a48', '#8b8a3e', '#c4b25a'] : z === 6 || z === 7 || z === 4 ? ['#4f5e34', '#5d6b3b', '#3e4a2a'] : ['#5f7331', '#74863c', '#4a5a27', '#8c9446']
    for (let j = 0; j < 7; j++) { const a = x + span(-11, 11), b = y + span(-4, 4), hh = span(7, 19), k = span(-6, 6); poly(c, [[a - 1.4, b], [a + k, b - hh], [a + 1.6, b]], pick(tones)) }
  }
  details.push(...banks)
  // Yerdeki çalı ve taşlar da aynı güneşi, bölge rengini ve temas gölgesini kullanır.
  const small = {}, dark = {}
  const smallTile = (t, z) => {
    if (small[t + '|' + z]) return small[t + '|' + z]
    const [sx, sy, w, h] = layout[t], tile = createCanvas(w, h), a = tile.getContext('2d')
    a.drawImage(atlas, sx, sy, w, h, 0, 0, w, h)
    const d = a.getImageData(0, 0, w, h)
    settlePixels(d.data, w, h, colors[z], { reach: 0.3, tint: 0.3, light: 0.84, wear: 0.02, climate: z })
    a.putImageData(d, 0, 0)
    return (small[t + '|' + z] = tile)
  }
  for (const t of [6, 7]) {
    const [sx, sy, w, h] = layout[t], m = createCanvas(96, round((96 * h) / w)), a = m.getContext('2d')
    a.drawImage(atlas, sx, sy, w, h, 0, 0, 96, m.height)
    a.globalCompositeOperation = 'source-in'
    a.fillStyle = '#050910'
    a.fillRect(0, 0, 96, m.height)
    dark[t] = m
  }
  for (let v of details.sort((a, b) => a[2] - b[2])) {
    if (townDist(v[1], v[2]) < 1.02 && !v[5]) continue
    if (bog(v[1], v[2]) > -0.02) continue
    const [t, x, y, w, f] = v, h = (w * layout[t][3]) / layout[t][2]
    c.save()
    c.translate(x, y)
    c.globalAlpha = 0.42
    castShape(c, dark[t], -w / 2, -h, w, h, -w * 0.15, f ? -1 : 1)
    c.translate(1, 2)
    castShape(c, dark[t], -w / 2, -h, w, h, -w * 0.15, f ? -1 : 1, true)
    c.globalAlpha = 1
    c.translate(-1, -2)
    if (f) c.scale(-1, 1)
    c.drawImage(smallTile(t, zoneAt(x, y)), -w / 2, -h, w, h)
    c.restore()
  }
  let paving = await loadImage(
    await sharp(cobbles, { raw: { width: 364, height: 315, channels: 3 } })
      .modulate({ brightness: 1.35 })
      .png()
      .toBuffer(),
  )
  for (let b of crossings) bridge(c, b, { river, bank, rnd, span, pick, poly, oval, shade })
  const realm=await loadImage('art/realm.webp')
  require('./edges.cjs')(c,{bog,BOARDS,clump:(x,y)=>N(x+300,y+80,120),forest,roadAt,zoneAt,oval,shade,rnd,span,pick,poly,dec,realm,brick,open,wet})
  require('./plaza.cjs')(c)
  // Gövde gölgeleri oyunda çizilir. Burada yalnız tabandaki nemli toprak izi kalır.
  // Surun güneşten kaçan yüzünde tek parça gölge ve dipte temas izi
  c.save()
  for (const [k, al] of [[1, 0.2], [0.93, 0.24]]) {
    c.beginPath()
    for (const line of CITY.walls)
      for (let i = 1; i < line.length; i++) {
        let [[a, b], [d, e]] = [line[i - 1], line[i]]
        const sx = 0.56 * 300 * k, sy = -0.27 * 300 * k, q = [[a, b], [d, e], [d + sx, e + sy], [a + sx, b + sy]]
        if ((d - a) * sy - (e - b) * sx < 0) q.reverse()
        q.forEach((p, j) => (j ? c.lineTo(...p) : c.moveTo(...p)))
        c.closePath()
      }
    c.fillStyle = `rgba(5,9,16,${al})`
    c.fill()
  }
  c.restore()
  for (const line of CITY.walls)
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [d, e]] = [line[i - 1], line[i]], n = ceil(hypot(d - a, e - b) / 40), low = b + e < 10400 ? 90 : 0
      for (let j = 0; j <= n; j++) {
        const u = a + ((d - a) * j) / n, v = b + ((e - b) * j) / n + low
        shade(c, u, v, 62, 34, 0.34)
        for (let k = 0; k < 5; k++) { const g = u + span(-24, 24), q = v + span(4, 22); if (!roadAt(g, q)) poly(c, [[g - 2, q], [g + span(-6, 6), q - span(8, 24)], [g + 2, q]], pick(['#5a6632', '#6d7838', '#47522a', '#838a48'])) }
      }
    }
  for (let [t, x, y, w] of forest) {
    const r = t < 5 ? 0.27 : 0.47
    if (zoneAt(x, y)) for (let i = 0; i < 9; i++) {
      const a = i * 2.4, q = 0.3 + 0.08 * (i % 3)
      shade(c, x + cos(a) * w * r * 0.5, y - w * 0.09 + sin(a) * w * r * 0.2, w * r * q * 1.9, w * r * q * 0.8, 0.13)
    }
  }
  const bgBuffer = base.data()
  const canvas = sharp(bgBuffer, { raw: { width: TW, height: TH, channels: 4 } }).removeAlpha()
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++)
      await canvas
        .clone()
        .extract({ left: (TW / 4) * i, top: (TH / 2) * j, width: TW / 4, height: TH / 2 })
        .webp({ quality: 81 })
        .toFile('art/valley' + (j * 4 + i) + '.webp')
  console.log('terrain ready')
  const mini = createCanvas(2400, 1560),
    a = mini.getContext('2d')
  a.drawImage(base, 0, 0, 2400, 1560)
  a.scale(0.15, 0.15)
  const mapTiles = {}
  for (const [t, x, y, w, f, v, z] of forest) {
    const r = layout[t], key = t + '|' + z + '|' + v, h = (w * r[3]) / r[2]
    if (!mapTiles[key]) {
      const m = createCanvas(r[2], r[3]), q = m.getContext('2d')
      q.drawImage(t >= 60 ? walls.sheet : t >= 24 ? realm : atlas, ...r, 0, 0, r[2], r[3])
      const d = q.getImageData(0, 0, r[2], r[3])
      if (v) roofPixels(d.data, t, v)
      settlePixels(d.data, r[2], r[3], colors[z], { climate: z && isNatural(t) ? z : 0 })
      q.putImageData(d, 0, 0)
      mapTiles[key] = m
    }
    a.save(); a.translate(x, y); if (f) a.scale(-1, 1)
    a.drawImage(mapTiles[key], -w / 2, -h, w, h); a.restore()
  }
  dec(a,realm,43,8000,5260,292)
  await sharp(mini.data(), { raw: { width: 2400, height: 1560, channels: 4 } })
    .removeAlpha()
    .webp({ quality: 86 })
    .toFile('art/overview.webp')
}
bake().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

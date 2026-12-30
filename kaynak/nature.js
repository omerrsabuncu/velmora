function sceneryAir(){
  const z=G.zone,t=now
  if(!z)return
  const ice=z===8,fire=z===9||z===10,mist=[3,6,7,11].includes(z)
  const w=view.w/camera.k,h=view.h/camera.ky
  ctx.save()
  if(mist){
    ctx.globalAlpha=z===11?.3:z===6?.21:.13
    for(let j=0;j<8;j++){
      const x=camera.x+w*(.5+.57*sin(j*42+t*.04)),y=camera.y+h*(.51+.46*cos(j*54+t*.026))
      ctx.drawImage(halo(z===3||z===11?'#c0e6f9':'#b1dcc2'),x-480,y-75,960,150)
    }
  }
  const gap=ice?177:fire?259:312
  for(let a=floor(camera.x/gap)-1;a<=(camera.x+w)/gap+1;a++)
    for(let b=floor(camera.y/gap)-1;b<=(camera.y+h)/gap+1;b++){
      let n=a*341+b*227,phase=(t*(fire?.27:.135)+.5+.5*sin(n))%1
      let x=a*gap+sin(n*1.2)*64+sin(n+t)*26,y=b*gap+(fire?-1:1)*phase*gap
      ctx.globalAlpha=.87*sin(phase*PI)
      if(fire||mist){
        ctx.fillStyle=fire?'#ff9636':z===11?'#9ff4ff':'#ddf591';ctx.fillRect(x,y,3,4)
        ctx.drawImage(halo(fire?'#ff630c':z===11?'#3fd0ff':'#bcfc8e'),x-12,y-12,24,24)
      }else if(ice){ctx.fillStyle='#fff';ctx.fillRect(x,y,4,4)}
      else if(z===5||z===1||z===2){
        line(x,y,x+sin(n+t*3)*9,y+6,z===5?'#ffae40':'#d5bf61',3)
      }
    }
  ctx.restore()
}
// Scene rendering is view culled. Only ground, undergrowth and contact shadows are baked.
let needsFrame = true
const inView = (o, pad = 170) =>
  o.x > camera.x - pad &&
  o.x < camera.x + view.w / camera.k + pad &&
  o.y > camera.y - pad &&
  o.y < camera.y + view.h / camera.ky + pad
function setCameraPreset(classic=false){
  G.view=zoom=classic?cameraPreset.original:cameraPreset.wide
  G.elevation=classic?0:cameraPreset.angle
  aimCamera(true)
  needsFrame=true
  save()
  showScale()
}
function showScale() {
  $('scale').textContent = 'Görüş %' + round(zoom * 100) + '  ·  Yükseklik %' + G.elevation
  $('scale').style.opacity = 1
  clearTimeout(showScale.timer)
  showScale.timer = setTimeout(() => ($('scale').style.opacity = 0), 1350)
}
// Reuse a viewport-sized crop when the camera is still. Animated water stays live.
const groundLayer = document.createElement('canvas')
let cachedCamera = ''
function ground() {
  const { x, y, k } = camera
  if (player.walk || abs(camera.span - zoom) > 0.00001) {
    groundBase(ctx)
    riverHighlights()
    return
  }
  const key = [x, y, k, camera.ky, cv.width, cv.height].join('|')
  if (key !== cachedCamera) {
    if (groundLayer.width !== cv.width || groundLayer.height !== cv.height) {
      groundLayer.width = cv.width
      groundLayer.height = cv.height
    }
    const dest = groundLayer.getContext('2d', { alpha: false })
    dest.setTransform(ctx.getTransform())
    groundBase(dest)
    cachedCamera = key
  }
  ctx.save()
  ctx.resetTransform()
  ctx.drawImage(groundLayer, 0, 0)
  ctx.restore()
  riverHighlights()
}
function groundBase(ctx) {
  const w = view.w / camera.k,
    h = view.h / camera.ky
  // Reflect only the outer terrain margin to avoid a hard cutoff at maximum zoom.
  const tw = W / 4,
    th = H / 2
  for (let j = floor(camera.y / th); j <= floor((camera.y + h) / th); j++) {
    for (let i = floor(camera.x / tw); i <= floor((camera.x + w) / tw); i++) {
      const ci = clamp(i, 0, 3),
        cj = clamp(j, 0, 1)
      const fx = i !== ci,
        fy = j !== cj
      ctx.save()
      ctx.translate((i + Number(fx)) * tw, (j + Number(fy)) * th)
      ctx.scale(fx ? -1 : 1, fy ? -1 : 1)
      ctx.drawImage(images['valley' + (cj * 4 + ci)], 0, 0, tw + 1 / camera.k, th + 1 / camera.ky)
      if (fx || fy) {
        let edge = ctx.createLinearGradient(0, 0, fx ? 515 : 0, fy ? 390 : 0)
        edge.addColorStop(0, '#080e0b00')
        edge.addColorStop(1, '#0c140ee8')
        ctx.fillStyle = edge
        if (i === 4 || j === 2) {
          ctx.translate(i === 4 ? tw : 0, j === 2 ? th : 0)
          ctx.scale(i === 4 ? -1 : 1, j === 2 ? -1 : 1)
        }
        ctx.fillRect(0, 0, tw, th)
      }
      ctx.restore()
    }
  }
}
function riverHighlights() {
  const w = view.w / camera.k,
    h = view.h / camera.ky
  // Whitewater and glints flow downstream. Rock and bridge edges remain dry.
  if (camera.x < 6880 && camera.x + w > 5320)
    for (let i = 0; i < 1950; i++) {
      let y = (i * 955.317 + now * 42) % H
      if (y < camera.y - 60 || y > camera.y + h) continue
      let x = river(y) + sin(i * 710.11) * bank(y) * 0.82
      if (
        x < camera.x - 35 ||
        x > camera.x + w ||
        crossing(x, y) ||
        crossings.some(b=>abs(y-b[1])<155)
      )
        continue
      let a = 0.5 + 0.5 * sin(i * 3 + now * 3)
      ctx.globalAlpha = a * 0.48
      line(x, y, x + 5 + a * (i % 23), y - 2 * sin(i * 0.3 + now), '#b8edeb', 1.7)
      if (i % 8 === 0) line(x - 3, y - 5, x + 5, y - 5, '#bbe5e1', 1)
    }
  ctx.globalAlpha = 1
}
function sceneryObject(o) {
  if(o.t>=22&&o.kind==='person')return drawWorkshop(o)
  if (o.kind === 'person') {
    let { t, x, y, w } = o,
      id = [1, 2, 3, 0][t - 18],
      h = w * 1.035
    ctx.save()
    if (G.y < y && G.y > y - h/camera.pitch && abs(x - G.x) < w * 0.45) ctx.globalAlpha = 0.43
    ctx.drawImage(images.stalls, (id % 2) * 610, floor(id / 2) * 630, 610, 630, x - w * 0.5, y - h, w, h)
    ctx.globalCompositeOperation = 'lighter'
    glow(
      x + w * [0.17, 0.14, 0.337, 0.107][t - 18],
      y - w * [0.548, 0.8, 0.3, 0.66][t - 18],
      w * 0.23,
      t === 19 ? '#449bff' : '#ff9d31',
      0.31 + 0.09 * sin(now * 4) + Number(hover === o) * 0.22,
    )
    ctx.restore()
    return
  }
  let { x, y, t, w, f } = o,
    r = SCENE.layout[t],
    h = (w * r[3]) / r[2],
    tree = t < 5
  const behind = (p) => p.y < y + 3 && p.y > y - h/camera.pitch && abs(p.x - x) < w * 0.44 + 28
  let obscure = (behind(G) || (target && behind(target))) && t !== 9 && t !== 10
  let opacity = obscure ? 0.28 : 1
  o.fade = (o.fade ?? opacity) + (opacity - (o.fade ?? opacity)) * (1 - Math.exp(-frameTime * 16))
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = o.fade
  if (tree) {
    let gust = 0.008 * sin(now * 1.47 + x * 0.013) + 0.004 * cos(now * 2 + y * 0.012)
    ctx.transform(f ? -1 : 1, 0, gust, 1, 0, 0)
  } else if (f) ctx.scale(-1, 1)
  if(t===24||t===25)webStrands(x,w,h)
  o.zone ??= zoneAt(x, y)
  const s = propTile(t, o.zone, w * camera.k * view.p, o.v), k = w / s.width
  ctx.drawImage(s.tile, -w * 0.5 - s.pad * k, -h, s.tile.width * k, s.tile.height * k)
  ctx.restore()
  if([26,34,37,49,50,51].includes(t)||(o.zone===11&&(t===38||t===39))){
    const color=({26:'#42cfff',34:'#f9a428',37:'#beff40',49:'#85ddff',50:'#ff6324',51:'#fc173a',38:'#4fd6ff',39:'#4fd6ff'})[t]
    glow(x,y-h*.38,w*.42,color,.18+.06*sin(now*3+x))
  }
  if(t===29){
    for(let j=0;j<16;j++){const v=(now*1.45+j*.17)%1,a=x+w*(.02+sin(j*21)*.065)
      line(a,y-h*(.68-v*.39),a+5,y-h*(.61-v*.39),'#cbe3ee88',2.3)}
  }
  if (t === 16) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w / 334, w / 334)
    ctx.translate(-x, -y)
    for (let i = 0; i < 12; i++) {
      let a = (now * 1.65 + i * 0.341) % 1,
        dx = x + 36 + sin(i * 3) * 7
      line(dx, y - 303 + a * 152, dx + 1, y - 292 + a * 152, '#b3efef87', 1.8)
    }
    for (let i = 0; i < 5; i++) {
      let q = (now * 0.89 + i / 5) % 1
      ellipse(x + 37, y - 137, 6 + 42 * q, 3 + 16 * q, 'rgba(216,254,255,' + 0.57 * (1 - q) + ')', false, 2)
    }
    ctx.restore()
  }
  if (t === 17) {
    for (let i = 0; i < 21; i++) {
      let q = (now * 1.6 + i * 0.619) % 1
      line(
        x - 239 + sin(i * 17) * 55,
        y - 38 + q * 47,
        x - 235 + sin(i * 17) * 55,
        y - 32 + q * 47,
        '#ccf8ff66',
        2,
      )
    }
  }
}
// Radial threads hang between exposed arches and fallen stone, behind the masonry.
function webStrands(x,w,h){
  ctx.save()
  if(x%2)ctx.scale(-1,1)
  ctx.translate(-w*.29,-h*.73)
  ctx.strokeStyle='#dfe3d05c';ctx.lineWidth=1.35
  const pt=(i,r)=>[w*(.04+.52*i/7)*r,h*(.71-.62*(i/7)**1.8)*r]
  for(let j=0;j<8;j++)line(0,0,...pt(j,1),'#d1d2c655',1.3)
  for(let j=1;j<8;j++){
    const r=j*.12
    ctx.beginPath();ctx.moveTo(...pt(0,r))
    for(let n=1;n<8;n++){
      const [u,v]=pt(n-.5,r)
      ctx.quadraticCurveTo(u-4,v+6,...pt(n,r))
    }
    ctx.stroke()
  }
  ctx.restore()
}
const flames = [

  ...scenery.flatMap(({ x, y, t, f, w }) => {
    const light=(x0,dy,r)=>[x0,y+dy,r,y]
    let side = f ? -1 : 1
    if(t===44)return [light(x,-w*1.48,103)]
    if (t === 9) return [light(x + side * w * 0.33, -w * 1.23, 92)]
    if (t === 14) return [light(x, -1.49 * w, 132)]
    if (t === 12)
      return [
        light(x + side * w * 0.41, -w * 0.43, 76),
        light(x + side * w * 0.27, -w * 0.46, 70),
      ]
    if (t === 13)
      return [
        light(x + 0.2 * w, -0.47 * w, 127),
        light(x + 0.03 * w, -0.39 * w, 99),
      ]
    if (t === 15)
      return [
        light(x - 0.29 * w, -0.23 * w, 101),
        light(x + 0.2 * w, -0.36 * w, 78),
      ]
    if (t === 17) return [light(x + 0.18 * w, -0.207 * w, 78)]
    if (t === 11) return [light(x + 0.08 * w, -0.39 * w, 65)]
    return []
  }),
].filter(([x, y, , base]) => !scenery.some((o) =>
  // Surun veya bir evin arkasında kalan pencere ışığı öne sızmaz.
  (o.t >= 60 || (o.t >= 12 && o.t < 18)) && o.y > base + 20 && abs(o.x - x) < o.w * 0.45 && y > o.y - (o.w * SCENE.layout[o.t][3]) / SCENE.layout[o.t][2] * 0.86))
// Render additive light in a separate, reduced-resolution buffer. Keep sprites and HUD sharp.
const auraLayer = document.createElement('canvas'),
  aura = auraLayer.getContext('2d')

const gloomLayer = document.createElement('canvas'),
  gloom = gloomLayer.getContext('2d')
let cloudy = 0
let companyLights = () => [] // Birlikte oyunda diğer oyuncular (son.js)
const tintMix = new Float32Array(12), auraCells = cellMap()
function lightWorld() {
  const x = camera.x,
    y = camera.y,
    w = view.w / camera.k,
    h = view.h / camera.ky,
    t = now
  const night = clamp((cos(((G.clock - 4500) * T) / 5400) + 0.48) * 0.73, 0, 1)
  // Bölge ışığı sınırda bir anda değişmez, yürürken yavaşça karışır.
  const jump = !tintMix.some((v) => v), blend = jump ? 1 : 1 - Math.exp(-frameTime * 1.1)
  for (let z = 0; z < 12; z++) tintMix[z] += ((z === G.zone ? 1 : 0) - tintMix[z]) * blend
  let forest = .64 * (tintMix[3] + tintMix[4] + tintMix[6] + tintMix[7] + tintMix[11])
  const sw = round(view.w * 0.27),
    sh = round(view.h * 0.27)
  if (auraLayer.width !== sw || auraLayer.height !== sh) {
    auraLayer.width = sw
    auraLayer.height = sh
  }
  // Bölge tonları ve gece aynı anda hesaplanır, ekran bir kez boyanır.
  let ca = 0, cr = 0, cg = 0, cb = 0
  const over = (r, g, b, a) => { cr = r * a + cr * (1 - a); cg = g * a + cg * (1 - a); cb = b * a + cb * (1 - a); ca = a + ca * (1 - a) }
  for (let z = 5; z < 12; z++) if (tintMix[z] >= 0.01) {
    const [r, g, b, a] = [[234, 120, 37, 19], [58, 122, 74, 22], [100, 88, 135, 11], [181, 220, 255, 28], [206, 67, 40, 22], [132, 27, 19, 28], [34, 96, 112, 34]][z - 5]
    over(r, g, b, (a / 255) * tintMix[z])
  }
  if (night > 0.01 || weather || forest > 0.01) over(9, 20, 52, 0.015 + night * (G.zone ? 0.56 : 0.66) + forest * 0.12 + (weather ? 0.11 : 0))
  // Gündüz ve yavaş makinede tek düz boya yeter; bulut gölgesi yalnız rahat çalışan makinede geçer.
  const clouded = night < 0.7 && G.zone !== 10 && G.opts.quality > 0 && pace.scale > 0.95 && frameTime < 0.021
  cloudy += ((clouded ? 1 : 0) - cloudy) * (1 - Math.exp(-frameTime * 1.5))
  if (night <= 0.02 && cloudy < 0.03) {
    if (ca > 0.004) {
      ctx.fillStyle = `rgba(${round(cr / ca)},${round(cg / ca)},${round(cb / ca)},${ca})`
      ctx.fillRect(x, y, w, h)
    }
  } else {
  // Karanlık ayrı bir katmandır; ateş, pencere, büyü ve oyuncuların ışığı onu deler.
  if (gloomLayer.width !== sw || gloomLayer.height !== sh) { gloomLayer.width = sw; gloomLayer.height = sh }
  gloom.setTransform(1, 0, 0, 1, 0, 0)
  gloom.globalCompositeOperation = 'copy'
  gloom.globalAlpha = 1
  gloom.fillStyle = `rgba(${round(cr / (ca || 1))},${round(cg / (ca || 1))},${round(cb / (ca || 1))},${ca})`
  gloom.fillRect(0, 0, sw, sh)
  gloom.setTransform(sw / w, 0, 0, sh / h, (-x * sw) / w, (-y * sh) / h)
  gloom.globalCompositeOperation = 'source-over'
  if (cloudy >= 0.03) {
    // Gündüz bulut gölgeleri yavaşça geçer.
    gloom.globalAlpha = cloudy * (weather ? 0.34 : 0.2) * max(0, 1 - night / 0.7)
    const S = 2600, ox = (t * 26) % S, oy = (t * 11) % S
    for (let i = floor((x - ox) / S); i * S + ox < x + w; i++) for (let j = floor((y - oy) / S); j * S + oy < y + h; j++) gloom.drawImage(images.fxcold, 1281, 513, 254, 254, i * S + ox, j * S + oy, S, S)
  }
  gloom.globalCompositeOperation = 'destination-out'
  const pierce = (a, b, r, k) => {
    if (a < x - r || a > x + w + r || b < y - r || b > y + h + r) return
    gloom.globalAlpha = clamp(k, 0, 1)
    gloom.drawImage(halo('#ffffff'), a - r, b - r, 2 * r, 2 * r)
  }
  if (night > 0.02) {
    pierce(G.x, G.y - 30, 620, 0.95 * night)
    for (const o of scenery) if ((o.t === 26 || (o.zone === 11 && (o.t === 38 || o.t === 39)) || o.t === 34 || o.t === 37 || (o.t >= 49 && o.t <= 51)) && inView(o, 300)) pierce(o.x, o.y - o.w * 0.2, o.w * 1.5, 0.7 * night)
    for (const p of companyLights()) pierce(p.x, p.y - 30, 480, 0.85 * night)
    for (const [a, b, r, foot] of flames) pierce(a, foot == null ? b : foot + (b - foot) / camera.pitch, r * 3.1, 0.85 * night)
    for (const e of effects) if (e.type === 'impact' || e.type === 'missile' || e.type === 'level' || e.type === 'prize' || e.type === 'bolt') {
      const q = clamp((t - e.t) / e.life, 0, 1), m = e.type === 'missile'
      pierce(m ? e.x + (e.to.x - e.x) * q : e.x, m ? e.y + (e.to.y - e.y) * q : e.y, m ? 260 : max(230, (e.r || 90) * 2.1), night * (m ? 0.75 : 0.95 * (1 - q)))
    }
  }
  if (night > 0.02) for (const [a, b, r] of flameLights()) pierce(a, b, r, 0.9 * night)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(gloomLayer, 0, 0, cv.width, cv.height)
  ctx.restore()
  }
  aura.setTransform(1, 0, 0, 1, 0, 0)
  aura.clearRect(0, 0, sw, sh)
  aura.setTransform(sw / w, 0, 0, sh / h, (-x * sw) / w, (-y * sh) / h)
  aura.globalCompositeOperation = 'lighter'
  auraCells.clear()
  function glow(x, y, r, color, intensity) {
    auraCells.mark(x - r, y - r, x + r, y + r)
    aura.globalAlpha = intensity
    aura.drawImage(halo(color), x - r, y - r, 2 * r, 2 * r)
    aura.globalAlpha = 1
  }
  if (!weather && night < 0.98) {
    // Moving, diffuse breaks in the canopy, anchored in the world.
    aura.globalAlpha = (1 - night) * 0.9
    for (let k = floor((x - 1800) / 1400); k < ceil((x + w + 1100) / 1400); k++) {
      let a = k * 1400 + 340 * sin(k * 78) + y * 0.24 + 57 * sin(t * 0.128 + k)
      let beam = aura.createLinearGradient(a, y, a + 710, y + 220)
      for (let [at, col] of [
        [0.2, '#ffda8c00'],
        [0.32, '#f5e3ae08'],
        [0.35, '#ffdc9411'],
        [0.55, '#ffc76c09'],
        [0.63, '#ffce8404'],
        [0.72, '#ffce8909'],
        [0.84, '#ffda8c00'],
      ])
        beam.addColorStop(at, col)
      aura.fillStyle = beam
      aura.fillRect(x, y, w, h)
      // Işık demeti eğik bir şerittir. Satır satır yalnız geçtiği hücreler işaretlenir.
      for (let j = 0; j < CY; j++) {
        const y0 = y + (j * h) / CY, y1 = y0 + h / CY, at = (t2, yy) => a + (t2 * 552500 - (yy - y) * 220) / 710
        auraCells.mark(at(0.2, y1), y0 + 1, at(0.84, y0), y1 - 1)
      }
    }
    aura.globalAlpha = 1
  }
  for (let [a, b, r, foot] of flames) {
    if(foot!=null)b=foot+(b-foot)/camera.pitch
    if (a < x - r * 2 || a > x + w + r * 2 || b < y - r * 2 || b > y + h + r * 2) continue
    let q = 0.965 + 0.05 * sin(t * 5 + a) + 0.024 * cos(t * 20 + a)
    glow(a, b, r * q * (1.38 + night * 1.1), '#ff982e', 0.26 + night * 0.2)
    glow(a, b, 23 * q, '#ff9727', 0.49)
    if (r >= 90 && r !== 99 && r !== 127)
      for (let i = 0; i < 4; i++) {
        let f = (t * 0.76 + i * 0.251 + a) % 1
        glow(a + sin(i * 4 + t * 1.2) * f * 20, b - f * 51, 3.1, '#ffc069', 1 - f)
      }
  }
  glow(G.x, G.y - 40, 192, '#ffcb80', 0.055 + night * 0.16)
  if (cast) glow(G.x, G.y - 45, 214, spells[cast.i].c, 0.32)
  for (const [a, b, r] of flameLights()) glow(a, b, r * (0.95 + 0.05 * sin(t * 17 + a)), '#ff7a24', 0.2 + 0.16 * night)
  for (let z of effects) {
    let q = clamp((t - z.t) / z.life, 0, 1)
    if (z.type === 'missile') glow(z.x + (z.to.x - z.x) * q, z.y + (z.to.y - z.y - 32) * q, 112, z.c, 0.18)
    else if (z.type === 'impact' || z.type === 'ring' || z.type === 'nova' || z.type === 'quake')
      glow(z.x, z.y, z.r * 1.4, z.c, 0.27 * (1 - q))
  }
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  auraCells.blit(ctx, auraLayer, cv.width, cv.height)
  ctx.restore()
  for (let i = 0; i < 110; i++) {
    let a = (i * 617.21 + now * 12 + sin(i + t) * 8) % w,
      b = (i * 516.4 + cos(i + t * 0.8) * 18 + h * 1000 - t * 6) % h
    ctx.globalAlpha = 0.14 + 0.13 * sin(i * 45 + t * 1.3)
    ctx.fillStyle = forest > 0.5 ? '#bbdeff' : '#ffe68d'
    ctx.fillRect(x + a, y + b, 3, 3)
  }
  ctx.restore()
  if (G.zone >= 8 && G.zone < 11) {
    let snow = G.zone === 8
    for (let i = 0; i < (G.opts.quality ? 145 : 54); i++) {
      let f = (i * 0.443 + t * 0.076) % 1,
        u = x + ((i * 1329.3 + sin(t * 0.62 + i) * 76 + w) % w),
        v = y + (snow ? f : 1 - f) * h
      if (snow) ellipse(u, v, 1.4 + (i % 3), 1.4 + (i % 3), '#e3f7ff91', true)
      else glow(u, v, 4 + (i % 5), '#ff7826', 0.42 + 0.3 * sin(i + t * 4))
    }
  } else if (weather) {
    for (let i = 0; i < 215; i++) {
      let b = (i * 271 + t * 754) % h,
        a = (i * 329.64 - b * 0.26 + W) % w
      line(x + a, y + b, x + a - 5, y + b + 21, '#cbdff534', 1.5)
    }
  }
}

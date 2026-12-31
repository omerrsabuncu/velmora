const cv = $('world'),
  ctx = cv.getContext('2d', { alpha: false }),
  radar = $('mini').getContext('2d'),
  images = {},
  view = { w: 0, h: 0, p: 1 },
  gold = '#f8d27f'
let labels = [],
  hover = null,
  ui = 1
function resize() {
  const w = innerWidth,
    h = innerHeight,
    q = min(
      (devicePixelRatio || 1) * [1, 1, 1.25][G.opts.quality],
      2.5,
      sqrt([4200000, 6000000, 8400000][G.opts.quality] / (w * h)),
    )
  const p = q
  Object.assign(view, { w, h, p })
  cv.width = round(w * p)
  cv.height = round(h * p)
  syncScale()
  needsFrame = true
  aimCamera(true)
}
function aimCamera(instant) {
  const dt = min(0.1, frameTime),
    a = instant ? 1 : 1 - Math.exp(-dt * 10.5)

  camera.span = instant ? zoom : camera.span + (zoom - camera.span) * a
  let k = (max(view.w / 1672, view.h / 941) * 1.085) / camera.span
  // Change the projected depth of the floor independently of distance.
  // The simulation's distances, speed and path grid always use the old ratio.
  const pitch = 1 + G.elevation * .0024
  camera.pitch = instant ? pitch : camera.pitch+(pitch-camera.pitch)*a
  camera.ky = k*camera.pitch
  // Anchor the avatar to the same screen pixel during walking, turning and casting.
  // Dünyanın dışı görünmez: kenarda kamera durur, büyücü yürümeye devam eder.
  camera.x = clamp(G.x - view.w / (2 * k), 0, max(0, W - view.w / k))
  camera.y = clamp(G.y - (view.h * 0.554) / camera.ky, 0, max(0, H - view.h / camera.ky))
  camera.k = k
  if (lastMouse) point = worldPoint(lastMouse.x, lastMouse.y)
}
function worldPoint(x, y) {
  return pos(camera.x + x / camera.k, camera.y + y / camera.ky)
}
function screenPoint(p) {
  return pos((p.x - camera.x) * camera.k, (p.y - camera.y) * camera.ky)
}
function effect(type, p, c, life, r, extra = {}) {
  effects.push({ type, x: p.x, y: p.y, c, life, t: now, r, ...extra })
}
function floating(p, str, c, h, large = false) {
  // Yeni sayı, hâlâ görünen bir sayının üstüne binmez; boş ilk sıraya çıkar.
  let x = p.x, y = p.y - h/camera.pitch
  const wide = 19 * (String(str).length + 1) * (large ? 1.3 : 1), gap = large ? 58 : 44
  for (let turn = 0; turn < 6; turn++) {
    const f = floats.find((f) => f.end - now > 0.3 && abs(f.x - x) < (wide + f.wide) / 2 && abs(f.y - 120 * (1 - f.end + now) - y) < gap)
    if (!f) break
    y = f.y - 120 * (1 - f.end + now) - gap
    x = p.x + (turn % 2 ? -1 : 1) * 12
  }
  floats.push({ x, y, wide, str, c, end: now + 1, large })
}
function burst(p, c, n, vel, h) {
  if (!G.opts.quality) n = ceil(n * 0.57)
  for (let i = 0; i < n; i++) {
    let a = rnd(0, T),
      v = rnd(0.2, 1) * vel
    sparks.push({
      x: p.x,
      y: p.y - h,
      vx: cos(a) * v,
      vy: sin(a) * v * 0.7 - 50,
      grav: 186,
      c,
      end: now + rnd(0.23, 0.69),
      s: rnd(0.7, 3.4),
    })
  }
}
function orbAt(d, f, local=false) {
  let [x, y] = TIPPOS[d * 30 + f]
  return pos(G.x + x - 120, G.y + (y - 184) / (local ? 1 : camera.pitch))
}
function ellipse(x, y, w, h, c, fill = false, l = 1.6) {
  ctx.beginPath()
  ctx.ellipse(x, y, max(0, w), max(0, h), 0, 0, T)
  if (fill) {
    ctx.fillStyle = c
    ctx.fill()
  } else {
    ctx.strokeStyle = c
    ctx.lineWidth = l
    ctx.stroke()
  }
}
function line(x1, y1, x2, y2, c, w = 1) {
  ctx.strokeStyle = c
  ctx.lineWidth = w
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}
const halos = new Map()
function halo(color) {
  let t = halos.get(color)
  if (!t) {
    t = document.createElement('canvas')
    t.width = t.height = 160
    let a = t.getContext('2d'),
      v = a.createRadialGradient(80, 80, 0, 80, 80, 80)
    v.addColorStop(0, color)
    v.addColorStop(0.46, color + '73')
    v.addColorStop(1, color + '00')
    a.fillStyle = v
    a.fillRect(0, 0, 160, 160)
    halos.set(color, t)
  }
  return t
}
function glow(x, y, r, c, a = 0.7) {
  if (r < 0.1) return
  let saved = ctx.globalAlpha
  ctx.globalAlpha = saved * clamp(a, 0, 1)
  ctx.drawImage(halo(c), x - r, y - r, r * 2, r * 2)
  ctx.globalAlpha = saved
}
function shade(x, y, w, h) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, h / w)
  glow(0, 0, w, '#080508', 0.91)
  ctx.restore()
}
function label(x, y, txt, c, size = 16, bold = false) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px Plex,sans-serif'
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 3
  ctx.strokeStyle = '#100b09dd'
  ctx.strokeText(txt, x, y)
  ctx.fillStyle = c
  ctx.fillText(txt, x, y)
}
let frameCount = 0
const kalis = (m) => canliTurler[m.species]?.linger || 2.1 // cesedin görünme süresi
function drawWorld() {
  frameCount++
  aimCamera(false)
  let c = camera,
    t = now,
    w = view.w,
    h = view.h,
    p = view.p
  ctx.setTransform(p * c.k, 0, 0, p * c.ky, -c.x * c.k * p, -c.y * c.ky * p)
  ground()
  Koru.land()
  aimingGuide()
  if (path.length && dst(G, path.at(-1)) > 380) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.setLineDash([3, 21])
    ctx.lineDashOffset = -now * 24
    ctx.lineWidth = 4.1
    ctx.strokeStyle = '#ffdf8870'
    ctx.beginPath()
    ctx.moveTo(G.x, G.y)
    for (let a of path) ctx.lineTo(a.x, a.y)
    ctx.stroke()
    ctx.restore()
  }
  if (go || path.length) {
    let p = path[path.length - 1]
    if (p) {
      ellipse(p.x, p.y, 14 + 2 * sin(t * 7), 8, '#ffdc88cd', false, 2)
      ellipse(p.x, p.y, 4, 2, gold, true)
    }
  }
  for (let m of monsters) {
    if (raging(m)) { ellipse(m.x, m.y, 66 + 5 * sin(t * 9), 36, '#ff3b2ac0', false, 3); ellipse(m.x, m.y, 62, 34, '#ff2a1a2a', true) }
    if (m.guard > now && !m.dead) ellipse(m.x, m.y, 77, 43, '#fbe28a', false, 3)
    if (m.pending?.heavy) {
      let o = m.pending,
        a = clamp(1 - (o.end - now) / o.duration, 0, 1)
      ellipse(o.x, o.y, o.radius, o.radius * ratio, '#c533213a', true)
      ellipse(o.x, o.y, o.radius, o.radius * ratio, '#fa653f', false, 3)
      ellipse(o.x, o.y, o.radius * a, o.radius * ratio * a, '#fc44363c', true)
      ellipse(o.x, o.y, o.radius * a, o.radius * ratio * a, '#ffa056', false, 2)
    }
  }
  if (townTime) {
    ellipse(G.x, G.y, 70, 35, '#7cd8fe')
    ellipse(G.x, G.y, 50, 25, '#75d2fd')
    for (let i = 0; i < 22; i++) {
      let a = i * 4 + t * 3
      glow(G.x + sin(a) * 54, G.y + cos(a) * 28 - ((i * 0.721 + t * 0.8) % 1) * 183, 6, '#55cffe', 0.95)
    }
  }
  if(network?.end>now){
    for(let j=1;j<network.nodes.length;j++){
      const p=network.nodes[j-1],q=network.nodes[j]
      if(p.dead||q.dead||dst(p,q)>=475)continue
      line(p.x,p.y-34,q.x,q.y-34,'#9964dd66',5)
      line(p.x,p.y-34,q.x,q.y-34,'#d1b3ffba',1.6)
    }
  }
  if(voltage&&!voltage.m.dead){
    const p=orbAt(G.d,18)
    lightningPath(p.x,p.y,voltage.m.x,voltage.m.y-44,floor(now*20),.65)
  }
  flameGround()
  groundHits()
  channel()
  // Patlamanın arkada kalan yarısı yaratıklardan önce çizilir; yaratık büyünün içinde görünür kalır.
  fxPass = 1
  for (const z of effects) if (z.type === 'impact') drawSpell(z)
  fxPass = 0
  let sorted = [
    G,
    ...citizens.filter((o) => inView(o)),
    ...monsters.filter((m) => (!m.dead || now - m.died < kalis(m)) && inView(m, 250)),
    ...G.boxes.filter((o) => inView(o)),
  ]
  for (let o of scenery) {
    if (o.y < c.y - 10) continue
    if (o.y > c.y + h / c.ky + 884) break
    if (o.x < c.x - o.w * 1.35 || o.x > c.x + w / c.k + o.w * 0.54 || o.y > c.y + h / c.ky + o.w * 1.86)
      continue
    sorted.push(o)
  }
  Koru.add(sorted)
  sorted.sort((a, b) => a.y - b.y)
  castShadows(sorted)
  const fires = flameUnits()
  if (fires.length) { sorted.push(...fires); sorted.sort((a, b) => a.y - b.y) }
  for (let o of sorted) {
    // Draw standing artwork at its original aspect, anchored to each ground contact.
    if(camera.pitch!==1){
      ctx.save()
      ctx.translate(0,o.y)
      ctx.scale(1,1/camera.pitch)
      ctx.translate(0,-o.y)
    }
    if (o.kind === 'land' || o.kind === 'person') sceneryObject(o)
    else if (o.kind === 'alev') { ctx.save(); ctx.translate(o.x, o.y); o.draw(); ctx.restore() }
    else if (o.kind === 'box') drawBox(o)
    else drawUnit(o)
    if(camera.pitch!==1)ctx.restore()
  }
  sceneryAir()
  lightWorld()
  Koru.air()
  for (let z of effects) {
    fxPass = z.type === 'impact' ? 2 : 0
    drawSpell(z)
  }
  fxPass = 0
  for (let s of sparks) {
    let a = s.end - now
    ctx.globalAlpha = min(1, a * 3.2)
    line(s.x, s.y, s.x - s.vx * 0.035, s.y - s.vy * 0.035, s.c, s.s)
  }
  ctx.globalAlpha = 1
  ctx.setTransform(p, 0, 0, p, 0, 0)
  if (red > 0) {
    ctx.fillStyle = 'rgba(224,10,6,' + red * 0.56 + ')'
    ctx.fillRect(0, 0, w, h)
  }
  drawLabels()
  if (G.opts.numbers)
    for (let f of floats) {
      let q = screenPoint(f),
        a = f.end - now
      ctx.globalAlpha = min(1, a * 3)
      label(
        q.x,
        q.y - 56 * (1 - a),
        f.str,
        f.c,
        ui * (f.large ? 34 : 22) * (1 + 0.47 * Math.exp(-12 * (1 - a))),
        true,
      )
    }
  ctx.globalAlpha = 1
  if (fade > 0) {
    ctx.fillStyle = 'rgba(9,6,4,' + fade * 1.47 + ')'
    ctx.fillRect(0, 0, w, h)
  }
}
function drawUnit(o) {
  let hero = o === G,
    unit = hero ? player : o,
    x = o.x,
    y = o.y,
    sz = hero ? 1 : o.size,
    dead = hero ? gameOver : o.dead
  const sprite = heroSprite()
  let phase = sin(now * 2.6 + unit.seed) > 0 ? 0 : 15
  if (unit.walk) phase = 1 + (floor(unit.step * 8) % 8)
  if (now - unit.hit < (unit.len || 0)) phase = 9 + clamp(floor(((now - unit.hit) / unit.len) * 5), 0, 4)
  if (hero && now - unit.hit < unit.len) {
    const elapsed = now - unit.hit,
      prep = unit.prep || 0.15
    if (unit.casting !== 5)
      phase =
        elapsed < prep
          ? 20 + min(6, floor((7 * elapsed) / prep))
          : 27 + min(2, floor((elapsed - prep) * 16))
    else phase = elapsed < prep ? 9 + min(2, floor((3 * elapsed) / prep)) : elapsed - prep < 0.072 ? 12 : 13
  }
  if (hero && breath) phase = 27
  if (hero && rest) phase = 14
  if (dead) phase = 16 + min(3, floor((now - unit.died) * 10))
  let d = o.d,
    idx = d * 30 + phase
  ctx.save()
  if (dead && !hero) ctx.globalAlpha = clamp((kalis(o) - (now - o.died)) * 1.7, 0, 1)
  o.pose = phase
  if (hero && !dead) {
    ellipse(x, y, 48, 21, '#463422cc', false, 5)
    ellipse(x, y, 48, 21, '#ffe496cb', false, 2.4)
    ellipse(x, y, 45, 19.5, '#dfb86c88', false, 1)
  } else if (!dead && (target === o || hover === o)) {
    ellipse(x, y, 69 * sz, 32 * sz, '#4b1c13', false, 6)
    ellipse(x, y, 69 * sz, 32 * sz, target === o ? '#fc7354' : '#ffbf83', false, 2.2)
  }
  if (!hero && !dead && bestiary[o.species][8]) {
    let color = bestiary[o.species][8]
    glow(x, y - 18, 72 * sz, color, 0.2)

    if (o.kind === 3) ellipse(x, y, 76 * sz, 38 * sz, '#ff622f80', false, 3)
  }

  if (hero && o.hurt > now) ctx.filter = 'brightness(' + (1 + min(0.9, (o.hurt - now) * 12)) + ')'
  if (!hero && o.recoil) {
    const time = now - o.recoil.t
    if (time < 0.26) {
      const kick = sin(time * 15) * Math.exp(-time * 8) * 1.88
      x += kick * o.recoil.dx
      y += kick * o.recoil.dy - abs(kick) * 5
    }
  }
  // Sığ suda ayaklar suyun altında kalır, çevrede halkalar açılır.
  const wet = !dead && wading(o)
  if (wet) {
    ctx.save(); ctx.strokeStyle = '#bfe0c6'; ctx.lineWidth = 1.7
    for (let i = 0; i < 3; i++) { const q = (now * (unit.walk ? 1.15 : 0.4) + i / 3 + unit.seed) % 1; ctx.globalAlpha = (unit.walk ? 0.55 : 0.3) * (1 - q); ctx.beginPath(); ctx.ellipse(x, y + 1, (20 + 46 * q) * sz, (8 + 20 * q) * sz, 0, 0, T); ctx.stroke() }
    ctx.restore()
    ctx.save(); ctx.beginPath(); ctx.rect(x - 400, y - 700, 800, 700 + 1); ctx.ellipse(x, y + 1, 26 * sz, 6 * sz, 0, 0, T); ctx.clip()
    y += 11 * sz
  }
  if (!hero) drawCreature(o, x, y)
  else {
    const cellSize = images[sprite].width / 10
    ctx.drawImage(
      images[sprite],
      (idx % 10) * cellSize,
      floor(idx / 10) * cellSize,
      cellSize,
      cellSize,
      x - 120 * sz,
      y - 184 * sz,
      240 * sz,
      240 * sz,
    )
  }
  ctx.filter = 'none'
  if (wet) {
    ctx.restore(); y -= 11 * sz
    ctx.save(); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#d5efd6'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(x, y + 1, 25 * sz, 7 * sz, 0, 0.15, PI - 0.15); ctx.stroke(); ctx.restore()
  }
  if (hero && !dead && G.worn[0]) {
    let tip = orbAt(d, phase, true),
      c = cast
        ? spells[cast.i].c
        : qualities[items[G.worn[0]].grade]
    if (cast?.i === 8) spearCharge(x, y, tip, sprite, idx)
    else if (cast && cast.i !== 5) mysticAura(x, y, tip, c)
    ctx.globalCompositeOperation = 'lighter'
    glow(tip.x, tip.y, cast ? (cast.i === 8 ? 12 : 37) : items[G.worn[0]].baseId === 'oak' ? 9 : 19, c, cast ? 0.95 : 0.51)
    glow(tip.x, tip.y, 5, '#ccffff', 0.9)
  }
  if (!dead && (hero || o.fire > now || o.stun > now)) statusLight(o, x, y, sz)
  if (o.freeze > now) {
    const h = clamp((o.freeze - now) * 6, 0, 1)
    for (let i = 0; i < 7; i++) crystal(x + cos(i * 0.9 + 0.2) * 58 * sz, y + abs(sin(i * 0.9 + 0.2)) * 20 * sz, cos(i * 0.9 + 0.2) * 14, (34 + (i % 3) * 13) * sz * h, 6, 0, 0, i)
  }
  ctx.restore()
}
function drawBox(o) {
  let x = o.x,
    y = o.y,
    d = now * 2 + o.id
  let grade = max(...o.goods.map((g) => prizeGrade(g.id)))
  if (grade >= 1) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    let c = qualities[grade],
      h = 75 + grade * 32
    glow(x, y - 17, 60, c, 0.43)
    let shaft = ctx.createLinearGradient(x, y - h, x, y)
    shaft.addColorStop(0, c + '00')
    shaft.addColorStop(1, c + 'be')
    ctx.fillStyle = shaft
    ctx.fillRect(x - 2, y - h, 4, h)
    ellipse(x, y, 33, 15, c, false, 1.2)
    ctx.restore()
  }
  if (hover === o) ellipse(x, y, 37, 16, gold)
  ctx.save()
  ctx.translate(x, y)
  ctx.transform(1, -0.1, 0, 1, 0, 0)
  ctx.fillStyle = '#251713'
  ctx.fillRect(-24, -32, 47, 34)
  ctx.fillStyle = '#795330'
  ctx.fillRect(-22, -26, 42, 24)
  ctx.fillStyle = '#412a16'
  ctx.beginPath()
  ctx.moveTo(20, -26)
  ctx.lineTo(30, -34)
  ctx.lineTo(30, -10)
  ctx.lineTo(20, 0)
  ctx.fill()
  ctx.fillStyle = '#b88246'
  ctx.beginPath()
  ctx.moveTo(-24, -26)
  ctx.lineTo(-16, -36)
  ctx.lineTo(28, -36)
  ctx.lineTo(22, -26)
  ctx.fill()
  for (let i of [-16, 15]) {
    line(i, -27, i, -2, '#332b22', 5)
    line(i, -27, i + 6, -35, '#5c4f36', 6)
    line(i, -26, i, -2, '#b4965a', 1.6)
  }
  line(-22, -17, 20, -17, '#2a1c12', 3)
  ctx.fillStyle = '#ecd287'
  ctx.fillRect(-4, -20, 7, 8)
  ctx.restore()
  glow(x, y - 18, 9, '#ffce6c', 0.75)
  for (let i = 0; i < 3; i++) {
    let v = (d * 0.4 + i * 0.36) % 1
    glow(x + sin(d + i) * 18, y - 24 - v * 42, 4, gold, 1 - v)
  }
}
function drawSpell(z) {
  if (z.type === 'alan' || z.type === 'nefes' || spearShot(z) || spearHit(z)) return // flame.js çizer
  let q = clamp((now - z.t) / z.life, 0, 1),
    x = z.x,
    y = z.y,
    c = z.c,
    r = z.r
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = 1 - q
  if (z.type === 'level') levelLight(z, q)
  else if (z.type === 'prize') {
    // Değerli eşya sütunu
    const h = 330 * min(1, q * 5), a = q < 0.7 ? 1 : (1 - q) / 0.3
    ctx.globalAlpha = a
    for (const [w, al] of [[34, '30'], [15, '70'], [4, 'ee']]) {
      const g = ctx.createLinearGradient(x, y - h, x, y)
      g.addColorStop(0, c + '00'); g.addColorStop(1, c + al)
      ctx.fillStyle = g
      ctx.fillRect(x - w / 2, y - h, w, h)
    }
    ellipse(x, y, 30 + 46 * q, (30 + 46 * q) * 0.5, c, false, 2.4)
    glow(x, y - 12, 96, c, 0.6)
    for (let i = 0; i < 9; i++) { const f = (q * 2.2 + i * 0.117) % 1; glow(x + sin(i * 2.4 + q * 9) * 24, y - f * h * 0.85, 7, c, 1 - f) }
  }
  else if (z.type === 'impact') detonate(z, q)
  else if (z.type === 'missile') {
    streak(z, q)
  } else if (z.type === 'bolt') {
    ctx.globalAlpha = min(1, (1 - q) * 1.8)
    lightningPath(x, y, z.end.x, z.end.y, z.t * 10, 1.25)
    glow(z.end.x, z.end.y, 60, '#b98cff', 0.55)
  } else if (z.type === 'strikeFlash') {
    ctx.translate(x, y)
    ctx.rotate(z.a)
    ctx.globalAlpha = (1 - q) ** 2
    flash(0, 0, r * 1.9 * (0.6 + q), c, 1, z.a * 3)
  } else if (z.type !== 'town') {
    let t = r * (1 - (1 - q) ** 3)
    ctx.save()
    ctx.translate(x, y)
    wave(t, /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffe496', 0.95)
    ctx.restore()
    glow(x, y, t + 12, c, 0.26)
    if (z.type === 'nova' || z.type === 'quake')
      for (let i = 0; i < 34; i++) {
        let a = (i * T) / 34,
          u = x + t * cos(a),
          v = y + t * ratio * sin(a),
          b = sin(PI * q) * (49 + 23 * cos(i * 35))
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.moveTo(u - 6, v)
        ctx.lineTo(u + cos(a) * 19, v - b)
        ctx.lineTo(u + 7, v)
        ctx.fill()
      }
  }
  ctx.restore()
}
function drawLabels() {
  labels = []
  let u = (ui * sizeUnit.text * G.opts.text) / 100
  for (let o of [...citizens, gate]) {
    let p = screenPoint(o),
      x = p.x,
      y = p.y + 16 * u
    const hero=screenPoint(G)
    if(o.t===22||abs(x-hero.x)<87*u&&abs(y-hero.y+148*camera.k)<32*u)y=p.y-o.w*camera.k-15*u
    if (y > view.h - 112 * u) y = p.y - o.w * camera.k - 11 * u
    if (p.x < 0 || p.x > view.w || p.y < 20 || p.y > view.h + 24) continue
    let name = o.name
    ctx.font = 'bold ' + 14 * u + 'px Plex,sans-serif'
    let w = ctx.measureText(name).width + 17 * u,
      h = 23 * u
    if ((x < 310 * u && y < 170 * u) || (x > view.w - 214 * u && y < 161 * u) || y < 22 * u)
      y = p.y + 18 * u
    labels.push({ x, y, w, h, o })
    let grad = ctx.createLinearGradient(x - w * 0.65, y, x + w * 0.65, y)
    grad.addColorStop(0, '#100d0b00')
    grad.addColorStop(0.18, '#100d0bb0')
    grad.addColorStop(0.82, '#100d0bb0')
    grad.addColorStop(1, '#100d0b00')
    ctx.fillStyle = grad
    ctx.fillRect(x - w * 0.65, y - h * 0.5, w * 1.3, h)
    label(x, y + 5 * u, name, hover === o ? '#fff8bd' : '#f0debc', 14 * u, true)
  }
  // Sakin ve canı tam yaratığın barı gizlidir. Kalabalıkta barlar üst üste binmez, yukarı kayar.
  const taken = []
  for (let m of monsters.filter((m) => !m.dead && inView(m) && (m.active || m.hp < m.maxhp || target === m || hover === m || m.kind === 3 || m.elite || G.opts.names)).sort((a, b) => b.y - a.y)) {
      let p = screenPoint(m),
        x = p.x,
        y = p.y - creatureHeight(m) * camera.k,
        w = m.kind === 3 ? 108 * u : 57 * u
      const tall = G.opts.names || target === m || m === hover || m.kind === 3 || m.elite ? 22 * u : 0, half = tall ? 52 * u : w / 2
      for (let turn = 0; turn < 7; turn++) {
        const o = taken.find((o) => abs(o.x - x) < o.half + half - 6 * u && y + 8 * u > o.y - o.tall && y - tall < o.y + 8 * u)
        if (!o) break
        y = o.y - o.tall - 9 * u
      }
      taken.push({ x, y, half, tall })
      let chosen = G.opts.names || target === m || m === hover || m.kind === 3 || m.elite
      if (chosen)
        label(
          x,
          y - 6,
          m.name + '  ·  ' + m.level,
          target === m ? '#ffca95' : m.kind === 3 ? gold : '#fff0d9',
          14 * u,
          true,
        )
      ctx.fillStyle = '#1b110fed'
      ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6 * u + 2)
      if(m.elite){
        ctx.strokeStyle='#dfc4ff';ctx.lineWidth=2;ctx.strokeRect(x-w/2-1,y-1,w+2,5*u+2)
      }
      ctx.fillStyle = '#4a211a'
      ctx.fillRect(x - w / 2, y, w, 5 * u)
      ctx.fillStyle = m.elite?'#a76de3':m.active ? '#e35240' : '#ddba68'
      ctx.fillRect(x - w / 2, y, (w * m.hp) / m.maxhp, 5 * u)
    }
  if (!gameOver && (G.opts.vitals === 0 || (G.opts.vitals === 1 && now < combatUntil))) {
    const p = screenPoint(G),
      w = round(61 * ui),
      h = max(3, round(5 * ui)),
      x = round(p.x - w / 2),
      y = round(p.y - camera.k * 148 - 2 * h - 5)
    ctx.save()
    ctx.fillStyle = '#0c0806'
    ctx.fillRect(x - 2, y - 2, w + 4, h * 2 + 5)
    for (const [j, v, light, dark] of [
      [0, G.hp / st.hp, '#ff5549', '#98160c'],
      [1, G.mp / st.mp, '#48bfff', '#114eb1'],
    ]) {
      const top = y + j * (h + 1),
        gradient = ctx.createLinearGradient(x, top, x, top + h)
      ctx.fillStyle = j ? '#0d1f3e' : '#341817'
      ctx.fillRect(x, top, w, h)
      gradient.addColorStop(0, light)
      gradient.addColorStop(1, dark)
      ctx.fillStyle = gradient
      ctx.fillRect(x, top, round(w * clamp(v, 0, 1)), h)
      if (!j && v < 0.25) {
        ctx.strokeStyle = 'rgba(255,80,60,' + (0.55 + 0.4 * sin(now * 5)) + ')'
        ctx.strokeRect(x - 1, top - 1, w + 2, h + 2)
      }
    }
    ctx.restore()
  }
  const wallTime = Date.now()
  for (const o of G.boxes)
    if (inView(o)) {
      const left = ceil((o.until - wallTime) / 1000)
      if (left <= 0) continue
      const p = screenPoint(o)
      label(
        p.x,
        p.y - 46 * camera.k,
        (hover === o ? 'Ganimeti aç · ' : '') + left + ' sn',
        left <= 10 ? '#ff8869' : '#ffdf99',
        13 * u,
        true,
      )
    }
}

// Projected spell geometry. Draw runes on the floor, then draw the caster and moving particles.
function glyph(x, y, size, c, a, theta) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, 0.54)
  ctx.rotate(theta)
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = clamp(a, 0, 1)
  for (let r of [size, size * 0.85, size * 0.56]) ellipse(0, 0, r, r, c, false, 1.6)
  for (let j = 0; j < 12; j++) {
    ctx.rotate(T / 12)
    line(0, size * 0.57, size * 0.49, -size * 0.29, c + 'bc', 1.1)
    line(0, size * 0.57, -size * 0.49, -size * 0.29, c + 'bc', 1.1)
    let d = j % 3 === 0 ? 1.12 : 1.02
    line(-4, size * 0.91, 0, size * d, c, 2.2)
    line(4, size * 0.91, 0, size * d, c, 2.2)
    glow(0, size * d, 8, c, 0.95)
  }
  ctx.restore()
}
function channel() {
  if (!cast || cast.i === 5) return
  let t = clamp((now - cast.t) / (cast.end - cast.t), 0, 1),
    s = spells[cast.i]
  let r = 56 + t * 34 + (s.lvl===35 ? 42 : 0)
  spellCharge(s, t, r)
  glyph(G.x, G.y, r, s.c, 0.5 + t * 0.3, -now * 1.6)
  if (s.rad) {
    const p = s.range ? cast.to : G
    if (p) glyph(p.x, p.y, s.rad * (0.83 + 0.17 * t), s.c, 0.17 + t * 0.26, now * 0.8)
  }
}
function crystal(x, y, dx, h, w, c, lit) {
  ctx.beginPath()
  ctx.moveTo(x - w, y)
  ctx.lineTo(x + dx, y - h)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x, y + w * 0.45)
  ctx.fillStyle = c + 'a8'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x - w, y)
  ctx.lineTo(x + dx, y - h)
  ctx.lineTo(x, y + w * 0.45)
  ctx.fillStyle = lit
  ctx.fill()
  line(x + dx, y - h, x + w, y, '#efffffdf', 1.7)
}
function mysticAura(x, y, tip, c) {
  let q = clamp((now - cast.t) / (cast.end - cast.t), 0, 1)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let j = 0; j < 20; j++) {
    let a = now * 6 + j * 2.39,
      f = (q + j * 0.141) % 1
    let u = x + cos(a) * 66,
      v = y + sin(a) * 31
    let b = sin(PI * f)
    glow(u + (tip.x - u) * f, v + (tip.y - v) * f - b * 32, 3 + 6 * b, c, 0.9)
  }
  let v = 13 + q * 17
  for (let j of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(tip.x, tip.y, v * 1.5, v * 0.64, j * now * 5, 0, T)
    ctx.strokeStyle = c
    ctx.lineWidth = 1.7
    ctx.stroke()
  }
  ctx.restore()
}
function statusLight(o, x, y, sz) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  if (o === G && shield > 0 && guardEnd > now) {
    let g = ctx.createRadialGradient(x, y - 65, 38, x, y - 65, 84)
    g.addColorStop(0, '#3971c609')
    g.addColorStop(0.82, '#3a89fe35')
    g.addColorStop(1, '#9ce7ffaa')
    ellipse(x, y - 65, 72, 84, g, true)
    ellipse(x, y - 65, 72, 84, '#92e0ffd6', false, 2)
    for (let i = 0; i < 4; i++) {
      let a = i * 1.571 + now * 1.1
      glow(x + sin(a) * 71, y - 65 + cos(a) * 82, 15, '#6acdff', 0.77)
    }
  }
  if (o.fire > now || o.stun > now) {
    for (let i = 0; i < 10; i++) {
      let a = now * 3 + 3 * i,
        f = (now * 1.32 + i * 0.37) % 1
      if (o.stun > now) glow(x + sin(a) * 36, y + cos(a) * 13 - 90 * sz, 9, '#ce98ff')
      if (o.fire > now) glow(x + sin(a) * 36 * sz, y - f * 97 * sz, 30 * (1 - f), '#fd611e', 0.87)
    }
  }
  ctx.restore()
}
function streak(z, q) {
  let { x, y, r, c, kind } = z,
    el = spells[kind].el
  let vx = z.to.x - x,
    vy = z.to.y - z.to.size * 42 - y
  let lift = kind === 0 ? 57 : kind === 12 ? 102 : 0
  const u = x + q * vx,
    v = y + q * vy - lift * sin(PI * q),
    angle = atan2(vy - lift * PI * cos(q * PI), vx)
  const count = G.opts.quality === 0 ? 14 : 27
  for (let i = 0; i < count; i++) {
    let l = i / count,
      t = max(0, q - l * 0.76),
      ax = x + vx * t,
      ay = y + vy * t - lift * sin(PI * t)
    ctx.globalAlpha = (1 - l) * 0.52
    glow(ax, ay, r * (1.7 - l * 0.4), el === 1 ? '#f4410b' : c, 0.68)
    if (el === 1) {
      for (let a of [-1, 1]) {
        let h = sin(i * 3 + now * 29) * r * (0.41 + 1.24 * l) * a
        glow(ax + h, ay + h - l * 27, r * (1.04 - l * 0.54), '#ff7214', 0.72)
        line(
          ax + h * 2,
          ay + h * 2,
          ax + h * 2 - 7 * cos(angle),
          ay + h * 2 - 7 * sin(angle),
          '#ffbe3d',
          2.4,
        )
      }
    } else if (el === 2) glow(ax + sin(i * 815) * 22 * l, ay + cos(i * 6.7) * 29 * l, 6, c)
  }
  ctx.globalAlpha = 1
  ctx.translate(u, v)
  ctx.rotate(angle)
  glow(0, 0, r * 3.5, c, 0.69)
  if (el === 2 || kind === 8) {
    ctx.rotate(PI / 2)
    crystal(0, 24, 0, 55, 9, c, '#e6fcff')
    for (let s of [-1, 1]) crystal(s * 7, 38, s * 4, 34, 4, c, c)
  } else {
    if (kind === 12)
      for (let f of [-1, 1])
        for (let j = 0; j < 9; j++) {
          let dy = (68 - j * 4) * (1 + 0.28 * sin(q * PI * 3)) * f
          line(0, 0, -j * 7, dy, '#ff500ca3', 10)
          line(2, 0, -j * 7, dy, '#ffd575', 2)
        }
    for (let j = 0; j < 9; j++)
      glow(sin(j * 78 + now * 12) * r * 0.46, cos(j * 32) * r * 0.5, r * 0.63, el ? '#ffae2d' : c, 0.8)
  }
}
// Screen-height accents are vertical. Footprints use the same projection as targeting.
function lightningPath(x, y, X, Y, seed, w = 1) {
  let a = x,
    b = y
  const d = min(31, hypot(X - x, Y - y) * 0.115)
  for (let k = 1; k <= 9; k++) {
    const f = k / 9,
      noise = d * sin(PI * f),
      t = floor(now * 19) + seed * 33 + k * 135
    const u = x + (X - x) * f + noise * sin(t * 37),
      v = y + (Y - y) * f + noise * cos(t * 5)
    line(a, b, u, v, '#683be88c', 10 * w)
    line(a, b, u, v, '#c296ff', 3 * w)
    line(a, b, u, v, '#f9fbff', w)
    a = u
    b = v
  }
}
function flameTongue(x, y, h, w, k) {
  const tip = sin(k * 4 + now * 12) * h * 0.26
  glow(x, y - h * 0.33, w * 3.1, '#fe3206', 0.67)
  for (let j = 0; j < 2; j++) {
    ctx.beginPath()
    ctx.moveTo(x - w, y)
    ctx.bezierCurveTo(x - w * 1.48, y - h * 0.44, x + tip * 0.35, y - h * 0.45, x + tip, y - h)
    ctx.quadraticCurveTo(x + tip * 1.3 + w, y - h * 0.35, x + w, y)
    ctx.quadraticCurveTo(x, y + w * 0.58, x - w, y)
    ctx.fillStyle = j ? '#ffd669c7' : '#fe53198f'
    ctx.fill()
    h *= 0.54
    w *= 0.52
  }
}
function spellCharge(s, t, r) {
  ctx.save()
  ctx.translate(G.x, G.y)
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = 0.24 + 0.65 * t
  let n = 3+(s.lvl+s.el)%7
  for (let j = 0; j < n; j++) {
    let a = (T * j) / n + t * (s.el === 2 ? -1 : 1) * 2.1,
      d = (1.1 - t * 0.35) * r
    let x = cos(a) * d,
      y = sin(a) * d * ratio - 15 - t * 39
    if (s.el === 1) flameTongue(x, y, 14 + t * 30, 6, j)
    else if (s.el === 2) crystal(x, y, -cos(a) * 10, 17 + t * 18, 5, '#38affe', '#c0faff')
    else if (s.el === 3)
      lightningPath(x, y, cos(a + T / n) * d, sin(a + T / n) * d * ratio - 15 - t * 39, j, 0.42)
    else line(x, y, x, y - 44 * t, s.c, 2)
  }
  ctx.restore()
}
function detonate(z, q) {
  const { i, r, c } = z,
    p = sin(PI * q),
    f = 1 - (1 - q) ** 4,
    R = max(1, f * r),
    n = G.opts.quality ? 36 : 21
  ctx.translate(z.x, z.y)
  const ring = (d, y = 0, col = c, w = 2) => ellipse(0, y, d, d * ratio, col, false, w)
  ctx.globalAlpha = clamp((1 - q) * 1.35, 0, 1)
  glow(0, -34, min(r, 160) * 1.28, c, 0.33)
  switch (i) {
    case 28: case 29: case 30: case 31:
      for(let k=0;k<10;k++){
        const b=k*T/10+q, r0=R*(i===29?.55:.85)
        flameTongue(cos(b)*r0,sin(b)*r0*ratio,i===29?110:22+p*(i===30?74:47),i===28?5:11,k)
      }
      if(i===31)ring(R,0,'#ffcc76',5)
      break
    case 32: case 33: case 34: case 35:
      ring(R,0,c,1.8)
      for(let k=0;k<(i===35?5:12);k++){
        const b=k*T/12
        crystal(R*cos(b)*.72,R*sin(b)*.52,cos(b)*18,i===35?127*p:12+28*p,i===35?14:4,c,'#eeffff')
      }
      break
    case 36: case 37: case 38: case 39:
      for(let k=0;k<i-32;k++){
        const b=k*T/(i-32)+q
        lightningPath(0,-42,R*cos(b),R*ratio*sin(b),k,.65)
      }
      glow(0,-34,R*.62,c,p)
      break
    case 0: // A hot core with a fan of falling embers
      for (let j = 0; j < n; j++) {
        let a = j * 2.4,
          b = R * (0.24 + 0.76 * ((j * 3.12) % 1)),
          x = cos(a) * b,
          y = sin(a) * b * ratio - p * (42 + 38 * cos(j * 47))
        if (j % 3 === 0) flameTongue(x, y, 32 + 50 * p, 11, j)
        else {
          line(x * 0.83, y * 0.85, x, y, '#ff812a', 3)
          glow(x, y, 16, '#ff982a', 0.98)
        }
      }
      glow(0, -44, 97 * (1 - q), '#ffac38', 0.9)
      break
    case 1:
      for (let j = 0; j < 13; j++) {
        let a = j * 2.4,
          x = cos(a) * R * 0.78,
          y = sin(a) * R * 0.78 - 39
        crystal(x, y, cos(a) * 32 * p, -sin(a) * 32 * p, 4, c, '#eeffff')
      }
      break
    case 2:
      for (let side of [-1, 1]) lightningPath(0, -148, side * R, 6, side)
      glow(0, -40, 79, c, p)
      break
    case 3:
      for (let j = 0; j < 9; j++) {
        const a = (j * T) / 9 + q * 2,
          x = sin(a) * 70,
          y = cos(a) * 34 - 62 * f
        ctx.beginPath()
        for (let k = 0; k <= 6; k++) ctx.lineTo(x + cos((k * T) / 6) * 23, y + sin((k * T) / 6) * 29)
        ctx.fillStyle = '#5cb5ff36'
        ctx.fill()
        ctx.strokeStyle = '#cbeaff'
        ctx.lineWidth = 1.8
        ctx.stroke()
      }
      ring(71, -134 * f, '#93faff')
      break
    case 4:
      for (let j = 0; j < 27; j++) {
        const a = j * 2.4,
          d = (z.fade ? 1 - f : f) * r,
          x = cos(a) * d,
          y = sin(a) * d * ratio
        line(x, y, x, y - (60 + 88 * sin(j * 47) ** 2) * p, '#72ffe4', 2)
        glow(x, y, 12, c, p)
      }
      break
    case 5:
      for (let j = -2; j <= 2; j++)
        line(
          0,
          -47,
          cos(j * 0.55 - PI / 2) * R * 0.67,
          -47 + sin(j * 0.55 - PI / 2) * R * 0.67,
          '#ffe9af',
          1.5,
        )
      break
    case 8:
      ctx.translate(0, -46)
      ctx.rotate(atan2(sin(z.a) * ratio, cos(z.a)))
      for (let j = -3; j <= 3; j++) {
        const x = R * (1.5 - 0.28 * abs(j)),
          y = j * 18 * p
        line(-42, 0, x, y, '#ff4312a8', 10)
        line(-42, 0, x, y, '#ffc862', 2)
        glow(x, y, 24, '#ff4108')
      }
      break
    case 9:
      ring(R, 0, '#ff4811', 9)
      ring(R * 0.92, 0, '#ffca74', 2)
      for (let j = 0; j < n; j++) {
        let a = (j * T) / n + q * 1.44
        flameTongue(cos(a) * R, sin(a) * R * ratio, (66 + 38 * sin(17 * j)) * p, 16, j)
      }
      break
    case 10:
      for (let j = 0; j < 9; j++) {
        let x = 0,
          y = 0
        for (let k = 1; k < 8; k++) {
          let a = (j * T) / 9 + sin(82 * j + 19 * k) * 0.15,
            u = (cos(a) * R * k) / 7,
            v = ((sin(a) * R * k) / 7) * ratio
          line(x, y, u, v, '#ff290b83', 18 - k)
          line(x, y, u, v, '#ffb735', 5 - k * 0.51)
          if (k % 3 === 0) flameTongue(u, v, 90 * p, 11, j)
          x = u
          y = v
        }
      }
      break
    case 11:
      for (let j = 0; j < n * 2; j++) {
        let l = j / (n * 2),
          a = now * 10 + l * 17,
          d = (0.12 + l * 0.49) * R,
          h = l * 292 * (0.51 + p * 0.49),
          x = cos(a) * d + sin(l * 4) * 49,
          y = sin(a) * d * 0.54 - h
        glow(x, y, 43, '#ff3e0a', 0.64)
        line(x, y, x + sin(a) * d * 0.29, y - cos(a) * d * 0.16 + 4, '#ffa032', 4)
        if (j % 6 === 0) flameTongue(x, y, 39, 10, j)
      }
      break
    case 12: // Individually curved primary feathers
      ctx.translate(0, -93 * p)
      for (let side of [-1, 1])
        for (let j = 0; j < 12; j++) {
          let x = side * R * (1 - j * 0.058),
            y = (j * 13 - 119) * p - 48 * sin(q * 6)
          ctx.beginPath()
          ctx.moveTo(0, 30)
          ctx.quadraticCurveTo(x * 0.68, y - 67, x, y)
          ctx.quadraticCurveTo(x * 0.8, y + 37, 0, 43)
          ctx.fillStyle = '#ff5c123d'
          ctx.fill()
          ctx.beginPath()
          ctx.moveTo(0, 28)
          ctx.quadraticCurveTo(x * 0.6, y - 29, x, y)
          ctx.strokeStyle = j % 2 ? '#ff7a22' : '#ffdf74'
          ctx.lineWidth = 3
          ctx.stroke()
          glow(x, y, 35, '#ff4311', 0.55)
        }
      flameTongue(0, 34, 140 * p, 24, 4)
      break
    case 13:
      ring(R, 0, '#ff743b', 13 * (1 - q) + 1)
      ring(R * 0.8, 0, '#ffa249', 3)
      for (let j = 0; j < n; j++) {
        let a = j * 2.4,
          x = cos(a) * R,
          y = sin(a) * R * ratio - (0.35 + 0.65 * sin(j * 36) ** 2) * 239 * p
        glow(x, y, 32, '#ff5511')
        line(x * 0.9, y + 22, x, y, '#ff8033', 4)
        ctx.save()
        ctx.globalCompositeOperation = 'source-over'
        crystal(x, y, 8, 12 + 10 * p, 9, '#d6470a', '#502018')
        ctx.restore()
      }
      for (let j = -4; j <= 4; j++) flameTongue(j * 23, 0, (310 - abs(j) * 54) * p, 27, j)
      break
    case 15:
      for (let j = 0; j < 9; j++) {
        let a = (T * j) / 9 + z.a,
          d = R * 0.74
        crystal(
          cos(a) * d,
          sin(a) * d * ratio,
          cos(a) * 37,
          (63 - sin(a) * 33) * p,
          9,
          '#3285e5',
          '#9be6ff',
        )
      }
      break
    case 16:
      for (let j = 0; j < 6; j++) {
        const a = (j * T) / 6,
          x = R * cos(a),
          y = R * sin(a) * ratio
        line(0, 0, x, y, '#7fbfff', 6)
        for (let k = 1; k < 5; k++)
          for (let side of [-1, 1]) {
            let b = a + side * 0.75,
              u = (x * k) / 5,
              v = (y * k) / 5
            line(u, v, u + cos(b) * R * 0.24, v + sin(b) * R * ratio * 0.24, '#baefff', 2)
          }
        crystal(x, y, cos(a) * 38, 80 * p, 13, c, '#c8f5ff')
      }
      ring(R)
      break
    case 17:
      ctx.globalCompositeOperation = 'source-over'
      for (let j = 0; j < 10; j++) {
        let a = (j * T) / 10,
          x = cos(a) * 73,
          y = sin(a) * 39
        crystal(x, y, -x * 0.88, 184 * f, 23, '#176bce', '#8de3ffc9')
        glow(x, y - 62, 55, c, 0.31)
      }
      break
    case 18:
      for (let j = 0; j < n * 2; j++) {
        let a = j * 2.4 + q * 3.6,
          d = (0.16 + ((j * 1.732) % 1) * 0.84) * r
        let x = cos(a) * d,
          y = sin(a) * d * ratio - 243 * (1 - ((q + j * 0.17) % 1))
        line(x, y, x + sin(a) * 23, y - 14, '#edfaff', 2)
        glow(x, y, j % 6 ? 7 : 60, c, 0.42)
      }
      break
    case 19:
      ring(R)
      ctx.translate(0, -89 - 57 * p)
      ring(95, 0, '#d6fdff', 4)
      for (let j = 0; j < 11; j++) {
        let a = (j * T) / 11 + now * 1.6,
          x = cos(a) * 93,
          y = sin(a) * 93 * ratio
        crystal(x, y, cos(a) * 25, (59 + 64 * cos(a * 3) ** 2) * p, 17, '#427dae', '#b4eeff')
        glow(x, y, 18, '#c8f4ff')
      }
      break
    case 20:
      ctx.globalCompositeOperation = 'source-over'
      for (let j = 0; j < 23; j++) {
        let x = r * (j / 11 - 1),
          y = sin(j * 0.7) * 34,
          h = clamp(q * 5 - abs(j - 11) * 0.21, 0, 1)
        if (h > 0)
          crystal(x, y, sin(j * 41) * 36, (155 + 62 * cos(j * 1.77)) * h, 24 * h, '#2469c5', '#8dd3f5d2')
      }
      break
    case 22:
      for (let side of [-1, 1]) lightningPath(side * R, -128, -side * R, 16, side * 12, 0.8)
      break
    case 23:
      for (let j = 0; j < 4; j++) {
        let a = q * 6 + (j * T) / 4
        lightningPath(0, -43, cos(a) * R, sin(a) * R - 43, j, 0.58)
      }
      break
    case 24:
      for (let j = 0; j < 14; j++) {
        let a = (j * T) / 14 + q * 2,
          b = a + T / 14
        lightningPath(cos(a) * R, sin(a) * R * ratio, cos(b) * R, sin(b) * R * ratio, j)
      }
      ring(R * 0.89, 0, '#d89eff')
      break
    case 25:
      for (let j = 0; j < 18; j++) {
        let x = cos(j * 2.4 + q) * r * 0.74,
          y = sin(j * 2.4 + q) * 62 - 247
        ctx.save()
        ctx.globalCompositeOperation = 'source-over'
        glow(x, y, 119, '#392859', 0.91)
        ctx.restore()
        glow(x, y + 44, 78, c, 0.22)
        if (j % 6 === 0) lightningPath(x, y + 46, x * 0.86, sin(j * 2.4 + q) * r * 0.49, j, 1.33)
      }
      break
    case 26:
      ctx.translate(0, -121 * p)
      for (let side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(-R * 0.83, 0)
        ctx.quadraticCurveTo(0, side * R * 0.83, R * 0.83, 0)
        ctx.strokeStyle = '#b387ff'
        ctx.lineWidth = 5
        ctx.stroke()
        lightningPath(0, 0, side * R * 0.82, 0, side, 0.8)
      }
      for (let j = 0; j < 3; j++) {
        ctx.rotate(q * 3 + 1.1)
        ellipse(0, 0, 89 * p, 42 * p, c, false, 3)
      }
      glow(0, 0, 62, c, 0.9)
      break
    case 27:
      for (let j = 0; j < 6; j++) {
        const a = (j * T) / 6 + q * 0.72
        lightningPath(0, -526, cos(a) * R * 0.82, sin(a) * R * 0.59, j, 1.25)
      }
      lightningPath(0, -713, 0, 0, 7, 3.2)
      glyph(0, 0, R, c, 0.63 * (1 - q), q * 3)
      glow(0, -68, 179, '#c3abff', 0.62)
      break
  }
}

function levelLight(z, q) {
  const s = sin(PI * q),
    w = 1 - (1 - q) ** 5
  ctx.translate(z.x, z.y)
  ctx.globalAlpha = s
  glyph(0, 0, 131 * w, '#ffcc60', 0.76 * s, q * 1.7)
  const beam = ctx.createLinearGradient(0, 0, 0, -346)
  beam.addColorStop(0, '#ffb93396')
  beam.addColorStop(0.42, '#ffe28348')
  beam.addColorStop(1, '#fff19c00')
  for (let j = -3; j <= 3; j++) {
    let x = j * 18 + sin(j + now * 4) * 6
    ctx.fillStyle = beam
    ctx.beginPath()
    ctx.moveTo(x - 8, 0)
    ctx.lineTo(x * 1.62 - 38, -336)
    ctx.lineTo(x * 1.62 + 18, -336)
    ctx.lineTo(x + 8, 0)
    ctx.fill()
  }
  for (let j = 0; j < 34; j++) {
    let a = j * 2.41 + q * 4,
      y = (q * 1.17 + j * 0.151) % 1,
      x = sin(a) * (96 - 39 * y),
      v = cos(a) * 51 - 253 * y
    glow(x, v, 16, '#ffb434', s)
    line(x, v, x, v + 9, '#fff4b9', 1.74)
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = clamp(4 * s, 0, 1)
  ctx.textAlign = 'center'
  ctx.lineWidth = 5
  ctx.strokeStyle = '#1d100af2'
  ctx.fillStyle = '#ffea9e'
  ctx.font = 'bold 31px Plex'
  let y = -166 - 65 * w
  ctx.strokeText('SEVİYE  ' + z.lvl, 0, y)
  ctx.fillText('SEVİYE  ' + z.lvl, 0, y)
  for (let side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      let x = side * (92 + 7 * j),
        v = y - 11 + 7 * j
      line(x, v, x + side * (58 - 14 * j) * w, v - 7, '#ffe499', 3)
    }
}

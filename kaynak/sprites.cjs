// Original articulated characters, rendered offline at twice the target resolution.
// Axes: +x forward, +y right, +z vertical. Atlas: directions down, poses across.
const sharp = require('sharp'),
  fs = require('fs')
const { cos, sin, PI, sqrt, abs, min, max, hypot, floor, round } = Math,
  TAU = 2 * PI
const plus = (a, b) => a.map((u, i) => u + b[i]),
  sub = (a, b) => a.map((u, i) => u - b[i]),
  mul = (v, s) => v.map((u) => u * s),
  unit = (v) => mul(v, 1 / (hypot(...v) || 1)),
  cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d],
  mix = (a, b, t) => plus(a, mul(sub(b, a), t))
const N = 240,
  S = 2,
  W = N * S,
  H = W,
  buf = Buffer.alloc(W * H * 4),
  zbuf = new Float32Array(W * H)
let cs,
  sn,
  scale = 79 * S,
  hand = [],
  tick,
  type,
  death = 0
function camera([x, y, z]) {
  if (death) {
    let d = death * PI * 0.47
    ;[y, z] = [y * cos(d) - z * sin(d), max(0.03, y * sin(d) + z * cos(d) + death * 0.18)]
  }
  let X = x * cs - y * sn,
    Y = x * sn + y * cs
  return [W / 2 + X * scale, 184 * S + (Y * 0.53 - z * 0.848) * scale, (Y * 0.848 + z * 0.53) * scale]
}
function tri(a, b, c, color) {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    p = c[0] - a[0],
    q = c[1] - a[1],
    det = u * q - p * v
  if (abs(det) < 0.01) return
  const xl = max(0, Math.ceil(min(a[0], b[0], c[0]))),
    xh = min(W - 1, floor(max(a[0], b[0], c[0]))),
    yl = max(0, Math.ceil(min(a[1], b[1], c[1]))),
    yh = min(H - 1, floor(max(a[1], b[1], c[1])))
  let r = color >> 16,
    g = (color >> 8) & 255,
    bl = color & 255
  for (let y = yl; y <= yh; y++)
    for (let x = xl; x <= xh; x++) {
      let dx = x - a[0],
        dy = y - a[1],
        s = (dx * q - p * dy) / det,
        t = (u * dy - v * dx) / det,
        l = 1 - s - t
      if (min(s, t, l) < -1e-6) continue
      const depth = l * a[2] + s * b[2] + t * c[2],
        i = y * W + x
      if (depth < zbuf[i]) continue
      zbuf[i] = depth
      let f = l * a[3] + s * b[3] + t * c[3],
        grain = (((x * 445897 + y * 1279 + (x * x + y * y) * 33) & 255) - 128) * 0.00064
      f += grain * 1.5
      let light = max(0, f - 1) * 8
      buf[4 * i] = min(255, r * f + light)
      buf[4 * i + 1] = min(255, g * f + light)
      buf[4 * i + 2] = min(255, bl * (f * 0.92 + 0.08) + light)
      buf[4 * i + 3] = 255
    }
}
// A swept surface with analytic vertex normals and arbitrary radii.
function surf(n, m, point, col, amb = 0) {
  let rows = []
  for (let j = 0; j <= m; j++) {
    let row = []
    for (let i = 0; i < n; i++) row.push(camera(point((i * TAU) / n, j)))
    rows.push(row)
  }
  for (let j = 0; j <= m; j++)
    for (let i = 0; i < n; i++) {
      let a = rows[j][i],
        r = sub(rows[j][(i + 1) % n], rows[j][(i + n - 1) % n]),
        s = sub(rows[min(m, j + 1)][i], rows[max(0, j - 1)][i])
      let [x, y, z] = unit(cross(r, s))
      if (z < 0) {
        x *= -1
        y *= -1
        z *= -1
      }
      let d = -x * 0.46 - y * 0.79 + z * 0.37
      a[3] =
        0.36 +
        max(0, d) * 0.75 +
        max(0, -y) * 0.105 +
        max(0, -x) * 0.09 +
        Math.pow(1 - z, 4) * 0.17 +
        amb +
        max(0, -x * 0.25 - y * 0.53 + z * 0.81) ** 25 * 0.19
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      let k = (i + 1) % n,
        a = rows[j][i],
        b = rows[j][k],
        c = rows[j + 1][k],
        d = rows[j + 1][i]
      let mat = typeof col === 'function' ? col(i, j) : col
      tri(a, b, c, mat)
      tri(a, c, d, mat)
    }
}
function oval(pos, rx, ry, rz, col, light = 0, num = 12, tilt = 0) {
  const [x, y, z] = pos
  surf(
    num,
    8,
    (u, j) => {
      let v = (j - 4) * 0.3926,
        a = rx * cos(v) * cos(u),
        b = rz * sin(v)
      return [
        x + a * cos(tilt) - b * sin(tilt),
        y + ry * cos(v) * sin(u),
        z + b * cos(tilt) + a * sin(tilt),
      ]
    },
    col,
    light,
  )
}
function tube(a, b, r, s, c, light = 0, n = 10) {
  let axis = unit(sub(b, a)),
    dir = unit(cross(axis, abs(axis[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0])),
    other = cross(axis, dir)
  surf(
    n,
    3,
    (u, j) =>
      plus(
        j < 2 ? a : b,
        mul(plus(mul(dir, cos(u)), mul(other, sin(u))), j == 1 ? r : j == 2 ? s : 0.0005),
      ),
    c,
    light,
  )
}
function rings(list, col, n = 28, fold = 0) {
  surf(
    n,
    list.length - 1,
    (u, j) => {
      let [z, w, l, x = 0, y = 0] = list[j],
        s = 1 + fold * (sin(u * 7 + 0.4) + 0.5 * cos(u * 13))
      return [x + cos(u) * w * s, y + sin(u) * l * s, z]
    },
    col,
  )
}
function hero(t, walk, hit, sit, breathe, gear, wind = 0) {
  const cloth = gear ? 0x233f82 : 0x332e48,
    hem = 0xd2a65d,
    trim = 0xffdc8b,
    hide = 0x633929,
    skin = 0xc79770,
    shoe = 0x4c3326,
    dark = 0x1d1c26
  const b = abs(sin(t)) * 0.055 * walk + breathe * 0.015 - 0.45 * sit - 0.092 * hit - 0.075 * wind,
    z = 1 + b,
    tilt = 0.09 * walk + 0.18 * hit - 0.12 * wind + 0.04 * sit
  const twist = wind * 0.49 - hit * 0.36
  let H = (p, q, r) => [p * cos(twist) - q * sin(twist) + tilt, p * sin(twist) + q * cos(twist), r + b]
  for (let a of [-1, 1]) {
    let stride = (cos(t) * walk * 0.41 + 0.063 + 0.14 * (wind + hit)) * a,
      lift = max(0, -sin(t) * a) * walk * 0.18,
      foot = [stride + 0.4 * sit, 0.119 * a, 0.105 + lift],
      knee = [0.15 + stride * 0.5 + lift + 0.3 * sit, 0.145 * a, 0.53 + lift * 0.44 - 0.21 * sit]
    tube([0.01, 0.11 * a, z], knee, 0.116, 0.096, dark)
    tube(knee, foot, 0.1, 0.067, shoe)
    tube(mix(knee, foot, 0.25), mix(knee, foot, 0.32), 0.109, 0.105, hide)
    oval(plus(foot, [0.053, 0, -0.028]), 0.157, 0.084, 0.073, shoe)
    oval(plus(foot, [0.055, 0, -0.066]), 0.16, 0.088, 0.029, 0x241b19)
  }
  const swing = cos(t) * 0.09 * walk
  rings(
    [
      [0.196, 0.294 + 0.087 * walk, 0.305, -0.04, 0.5 * swing],
      [0.209, 0.306 + 0.087 * walk, 0.315, -0.04, 0.5 * swing],
      [0.249, 0.306 + 0.087 * walk, 0.315, -0.04, 0.5 * swing],
      [0.32, 0.294 + 0.083 * walk, 0.3, -0.04, 0.5 * swing],
      [0.56 - 0.1 * sit, 0.248 + 0.066 * walk + 0.19 * sit, 0.264, 0.01, 0],
      [z, 0.165, 0.19],
      [z + 0.25, 0.17, 0.205, tilt * 0.5],
      [z + 0.493, 0.185, 0.276, tilt],
      [z + 0.54, 0.079, 0.083, tilt],
    ],
    (i, j) =>
      j === 1 ? hem : j === 0 ? dark : i === 0 || i === 35 ? (gear ? 0xb29762 : 0x333040) : cloth,
    36,
    0.042,
  )
  rings(
    [
      [z - 0.038, 0.193, 0.211],
      [z + 0.039, 0.188, 0.212],
      [z + 0.046, 0.189, 0.211],
    ],
    (i, j) => (j ? hem : hide),
  )
  oval([0.186, 0, z], 0.035, 0.058, 0.058, hem, 0.1)
  oval([0.1, 0.203, z - 0.048], 0.079, 0.063, 0.094, hide)
  for (let a of [-1, 1]) {
    let r = -cos(t) * a * walk,
      reach = a == 1 ? hit : 0.38 * hit
    let shoulder = H(0, 0.25 * a, 1.415),
      elbow = H(
        0.04 + r * 0.15 + reach * 0.2,
        (0.338 + wind * 0.1) * a,
        1.12 + wind * 0.134 + reach * 0.36 + 0.07 * sit,
      ),
      palm = H(
        (a == 1 ? 0.34 : 0.165) + r * 0.26 + reach * 0.24 + wind * (a === 1 ? -0.252 : 0.265),
        0.37 * a,
        1.008 + (a == 1 ? 0.095 : -0.082) + r * 0.1 + reach * 0.39 + wind * 0.265 + sit * 0.1,
      )
    if (a == -1) {
      palm[1] -= hit * 0.22
      palm[2] += hit * 0.36
    }
    let cuff = mix(elbow, palm, 0.78)
    tube(shoulder, elbow, 0.137, 0.107, cloth)
    oval(elbow, 0.113, 0.102, 0.116, cloth)
    tube(elbow, cuff, 0.108, 0.086, cloth)
    tube(mix(elbow, palm, 0.6), mix(elbow, palm, 0.71), 0.105, 0.103, hem)
    tube(cuff, palm, 0.074, 0.055, hide)
    oval(palm, 0.072, 0.062, 0.071, skin)
    oval(plus(palm, [0.026, -a * 0.04, 0.04]), 0.039, 0.038, 0.036, skin)
    if (a == 1) {
      let axis = unit([0.145 + r * 0.1 + hit * 1.52 - wind * 0.55, 0.19 + wind * 0.32, 1 - 0.88 * hit]),
        bottom = plus(palm, mul(axis, -0.99)),
        top = plus(palm, mul(axis, 0.728))
      tube(bottom, top, 0.019, 0.031, gear ? 0x89613a : 0x734223)
      tube(bottom, mix(bottom, palm, 0.062), 0.023, 0.024, hem)
      tube(top, plus(top, mul(axis, -0.17)), 0.05, 0.033, 0xb38349)
      for (let j of [-1, 1]) {
        let fork = plus(top, [0, j * 0.076, 0.047])
        tube(plus(top, mul(axis, -0.1)), fork, 0.028, 0.019, hem)
        tube(fork, plus(top, [0, j * 0.05, 0.118]), 0.019, 0.005, hem)
      }
      let orb = plus(top, [0, 0, 0.066])
      oval(orb, 0.051, 0.053, 0.085, gear ? 0x77cfff : 0x78d5de, 0.3, 6)
      hand = camera(orb)
        .slice(0, 2)
        .map((x) => round(x / S))
    }
  }
  rings(
    [
      [z + 0.316, 0.215, 0.345, tilt],
      [z + 0.348, 0.22, 0.351, tilt],
      [z + 0.399, 0.231, 0.363, tilt],
      [z + 0.46, 0.227, 0.342, tilt],
      [z + 0.537, 0.174, 0.225, tilt],
      [z + 0.604, 0.14, 0.16, tilt],
    ],
    (i, j) => (j == 1 ? hem : j === 0 ? dark : cloth),
    32,
    0.033,
  )
  oval(H(0.222, 0, 1.39), 0.035, 0.045, 0.055, trim, 0.04)

  for (let a of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      let p = H(-0.014, a * (0.282 + k * 0.043), 1.482 - k * 0.064)
      oval(p, 0.182 - 0.006 * k, 0.14 - 0.012 * k, 0.086, gear ? 0xc89f54 : 0x837253)
      oval(
        plus(p, [0, 0.004 * a, 0.018]),
        0.17 - 0.006 * k,
        0.128 - 0.012 * k,
        0.089,
        gear ? 0x485277 : 0x443948,
      )
    }
    for (let j = 0; j < 4; j++) oval(H(0.145, 0.105 * a, 1.23 - j * 0.055), 0.032, 0.022, 0.026, trim)
  }
  // A sweeping linen hood with a gold-bound opening.
  let hood = [
    [-0.254, 0.004, 0.004, 1.742],
    [-0.166, 0.149, 0.153, 1.71],
    [-0.06, 0.188, 0.218, 1.723],
    [0.072, 0.185, 0.22, 1.742],
    [0.154, 0.166, 0.199, 1.74],
    [0.172, 0.158, 0.19, 1.741],
    [0.16, 0.133, 0.17, 1.738],
    [0.098, 0.083, 0.127, 1.721],
    [0.085, 0.001, 0.001, 1.715],
  ]
  surf(
    24,
    hood.length - 1,
    (a, j) => {
      let [x, y, q, v] = hood[j]
      return H(x + sin(a) * 0.057, y * cos(a), v + q * sin(a))
    },
    (i, j) => (j === 4 || j === 5 ? hem : j > 5 ? 0x100d12 : cloth),
  )
  oval(H(0.145, 0, 1.69), 0.042, 0.084, 0.106, 0x211817)
  for (let a of [-1, 1]) oval(H(0.184, 0.043 * a, 1.709), 0.012, 0.015, 0.007, 0xe5b45b, 0.4)
}
async function paint(name) {
  type = name
  let poses = 30,
    atlas = Buffer.alloc(N * N * poses * 8 * 4),
    hands = []
  for (let d = 0; d < 8; d++) {
    cs = cos((d * PI) / 4)
    sn = sin((d * PI) / 4)
    for (let phase = 0; phase < poses; phase++) {
      zbuf.fill(-1e5)
      buf.fill(0)
      let walk = phase >= 1 && phase <= 8 ? 1 : 0,
        t = walk ? ((phase - 1) * TAU) / 8 : 0,
        hit = [0.15, 0.52, 0.91, 1, 0.46][phase - 9] || 0,
        breath = phase == 15 ? 1 : 0
      hand = [120, 79]
      death = phase >= 16 && phase < 20 ? (phase - 15) / 4 : 0
      scale = 77 * S
      let wind = 0
      if (phase >= 20) {
        const pose = phase - 20
        wind = [0.22, 0.52, 0.84, 1, 0.91, 0.51, 0.08, 0, 0, 0][pose]
        hit = [0, 0, 0, 0, 0.08, 0.29, 0.72, 1, 0.69, 0.27][pose]
      }
      hero(t, walk, hit, phase === 14 ? 1 : 0, breath, name === 'mage2', wind)
      hands.push(hand)
      let pos = d * poses + phase
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          let j = (y * 2 * W + x * 2) * 4,
            i = (((floor(pos / 10) * N + y) * 10 + (pos % 10)) * N + x) * 4
          let a = 0,
            r = 0,
            g = 0,
            b = 0
          for (let k = 0; k < 4; k++) {
            let f = j + (k >> 1) * W * 4 + (k & 1) * 4
            if (buf[f + 3]) {
              r += buf[f]
              g += buf[f + 1]
              b += buf[f + 2]
              a++
            }
          }
          if (a) {
            atlas[i] = r / a
            atlas[i + 1] = g / a
            atlas[i + 2] = b / a
            atlas[i + 3] = round((255 * a) / 4)
          }
        }
    }
  }
  if (name === 'mage') fs.writeFileSync('orb.json', JSON.stringify(hands))
  await sharp(atlas, { raw: { width: N * 10, height: N * 24, channels: 4 } })
    .webp({ quality: 91, alphaQuality: 95 })
    .toFile('art/' + name + '.webp')
  console.log(name)
}
;(async () => {
  for (let name of ['mage', 'mage2']) await paint(name)
})()

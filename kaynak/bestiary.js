// Source index, biome and movement family stay independent of the three loot pools.
const habitats = [
  [],
  [
    ['wolf', 'Boz Kurt', 'runner', 0, 0.89],
    ['stag', 'Çayır Geyiği', 'runner', 1, 1.14],
    ['crab', 'Kaya Yengeci', 'claw', 2, 0.83],
  ],
  [
    ['boar', 'Yaban Domuzu', 'heavy', 1, 0.96],
    ['straw', 'Harman Korkuluğu', 'blade', 2, 1.08],
    ['rat', 'Ambar Sıçanı', 'runner', 0, 0.71],
  ],
  [
    ['spider', 'Kızıl Örümcek', 'claw', 2, 0.94],
    ['moth', 'Gece Güvesi', 'wing', 0, 0.91],
    ['mantis', 'Orak Kanat', 'claw', 1, 1.04],
  ],
  [
    ['bat', 'Mağara Yarasası', 'wing', 2, 0.88],
    ['gnoll', 'Kemik Avcısı', 'blade', 0, 1.13],
    ['bear', 'İn Ayısı', 'heavy', 1, 1.21],
    ['alpha', 'Kül Yele', 'runner', 3, 1.53],
  ],
  [
    ['scarab', 'Kehribar Böceği', 'claw', 1, 0.97],
    ['cobra', 'Taçlı Engerek', 'coil', 2, 0.99],
    ['vulture', 'Leş Akbabası', 'wing', 0, 1.08],
  ],
  [
    ['frog', 'Balçık Kurbağası', 'leap', 1, 0.97],
    ['leech', 'Kan Sülüğü', 'coil', 0, 0.87],
    ['cap', 'Zehir Şapka', 'heavy', 2, 1.08],
  ],
  [
    ['skeleton', 'Mezar Askeri', 'blade', 0, 1.12],
    ['gargoyle', 'Taş Çörten', 'leap', 1, 1.17],
    ['ghost', 'Avlu Hayaleti', 'spirit', 2, 1.03],
  ],
  [
    ['frost', 'Kırağı Devi', 'heavy', 1, 1.34],
    ['owl', 'Kar Baykuşu', 'wing', 2, 1.08],
    ['ram', 'Zirve Koçu', 'runner', 0, 1.08],
  ],
  [
    ['scorpion', 'Köz Akrebi', 'claw', 1, 1.07],
    ['salamander', 'Lav Semenderi', 'runner', 2, 1.09],
    ['imp', 'Kor İblisi', 'leap', 0, 1.11],
  ],
  [
    ['axe', 'Sur Celladı', 'heavy', 1, 1.26],
    ['lancer', 'Kara Sancaktar', 'blade', 0, 1.22],
    ['eye', 'Mühür Gözü', 'spirit', 2, 1],
    ['emperor', 'Kızıl Hükümdar', 'blade', 3, 1.68],
  ],
]
const bestiary = {},
  artIndex = {}
let atlasCount = 0
for (let [zone, list] of habitats.entries())
  for (let [species, name, gait, kind, size] of list) {
    const boss = kind === 3,
      weight = gait === 'heavy' ? 1.27 : kind === 1 ? 1.18 : kind === 2 ? 1.08 : 1,
      speed = {
        heavy: 107,
        runner: 154,
        claw: 129,
        wing: 163,
        blade: 139,
        leap: 143,
        coil: 121,
        spirit: 138,
      }[gait]
    artIndex[species] = { frame: atlasCount++, gait, zone }
    bestiary[species] = [
      name,
      kind,
      boss ? (zone === 4 ? 3.7 : 16.5) : weight + (zone - 1) * 0.023,
      size,
      boss ? 140 : speed + zone,
      boss
        ? zone === 4
          ? 370
          : 1600
        : round(([0, 30, 49, 69, 91, 114, 143, 180, 213, 255, 282][zone] * weight) / 1.085),
      boss ? (zone === 4 ? 168 : 199) : round(77 + size * 41 + (gait === 'blade' ? 17 : 0)),
      null,
      boss
        ? '#ff5d23'
        : {
            ghost: '#54c3a2',
            frost: '#95ebff',
            imp: '#ff8d47',
            eye: '#ef5358',
            scorpion: '#ff6823',
            salamander: '#ff5323',
          }[species],
    ]
  }
function assignHabitats() {
  const counters = areas.map(() => 0)
  for (const p of spawn) {
    let z = zoneAt(p.x, p.y)
    if (z === 0) throw Error('Şehir içinde av noktası')
    if (p.species !== 'emperor' && p.species !== 'alpha') p.species = habitats[z][counters[z]++ % 3][0]
    p.zone = z
    p.level = clamp(p.level, areas[z].low, z === 10 ? 35 : areas[z + 1].low - 1)
  }
}
function flightHeight(gait) {
  return gait === 'wing' ? 30 : gait === 'spirit' ? 21 : 0
}
function creatureHeight(m) {
  return m.size * (111 + flightHeight(artIndex[m.species].gait))
}
const rhythms = {
  heavy: 1.65,
  runner: 1.34,
  claw: 1.4,
  wing: 1.33,
  blade: 1.48,
  coil: 1.5,
  leap: 1.41,
  spirit: 1.48,
}
// World units. Footfall cadence follows distance. Telegraph ends on the strike pose.
// Reuse only small contact frames. Applying a filter to the full scene for each hit
// is particularly expensive when an area spell catches a whole camp.
const contactFrames = new Map()
function contactFrame(pack, cell, frame, action, mode) {
  const key = frame * 8 + Number(action) * 4 + mode
  if (!contactFrames.has(key)) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = min(224, cell)
    const c = tile.getContext('2d')
    c.filter =
      mode === 3
        ? 'sepia(1) hue-rotate(160deg) brightness(1.62)'
        : mode === 2
          ? 'brightness(1.86)'
          : 'brightness(1.37)'
    c.drawImage(
      pack,
      (frame % 4) * cell,
      (floor(frame / 4) % 4) * cell,
      cell,
      cell,
      0,
      0,
      tile.width,
      tile.height,
    )
    if (contactFrames.size >= 32) contactFrames.delete(contactFrames.keys().next().value)
    contactFrames.set(key, tile)
  }
  return contactFrames.get(key)
}
function drawCreature(m, x, y) {
  let { frame, gait } = artIndex[m.species],
    a = ang(m, G),
    sz = m.size,
    dirX = cos((m.d * PI) / 4),
    face = dirX > 0.05 ? -1 : dirX < -0.05 ? 1 : m.face || 1
  const frozen = m.freeze > now || m.stun > now,
    ghost = gait === 'spirit',
    wing = gait === 'wing',
    base = flightHeight(gait)
  const step = sin(m.step * T),
    swing = m.walk ? abs(step) : 0,
    phase = now * (wing ? 8 : ghost ? 3 : 2.64) + m.seed
  let fall = 0,
    height =
      base +
      (base ? sin(phase) * (wing ? 6 : 4) : 0) +
      swing * (gait === 'leap' ? 23 : gait === 'heavy' ? 3 : 6)
  let lean = m.walk ? step * 0.043 : 0.012 * sin(phase),
    stretch = 0,
    action = false
  let rate = clamp((now - m.hit) / 0.34, 0, 1)
  const state = m.pending
  if (state && !frozen) {
    let f = clamp(1 - (state.end - now) / state.duration, 0, 1)
    stretch = -sin(f * PI * 0.73) * 11
    lean += f * (gait === 'blade' ? 0.21 : 0.095)
    action = gait === 'blade' || gait === 'heavy' || (wing && f > 0.51)
    if (state.heavy) height += f * f * 22
  } else if (!frozen && rate < 1 && m.len) {
    let lunge = (1 - rate) ** 2 * (1 + 3 * rate)
    stretch =
      { claw: 33, runner: 45, heavy: 27, leap: 52, wing: 49, blade: 36, spirit: 39, coil: 44 }[gait] * lunge
    height += (base ? -base * 0.76 : gait === 'leap' ? 29 : gait === 'runner' ? 14 : 5) * lunge
    action = gait === 'blade' ? false : rate < 0.63
    lean -= (gait === 'blade' ? 0.27 : 0.092) * lunge
  } else if (!frozen && wing) action = sin(phase) > 0.4
  else if (!frozen && m.walk && ['leap', 'runner', 'claw'].includes(gait)) action = step > 0.36
  if (frozen) {
    lean = 0
    height = base
    stretch = 0
    action = false
  }
  if (m.dead) {
    let age = now - m.died,
      q = clamp(age / (gait === 'heavy' ? 0.51 : 0.4), 0, 1)
    fall = q * q
    height = ghost ? base + age * 33 : max(0, base - 720 * age * age)
    stretch = 0
    action = false
    if (!ghost) {
      lean = -(q * q) * (gait === 'blade' ? 1.41 : wing ? 1.23 : gait === 'claw' ? 0.98 : 0.82)
      if (q === 1) lean += 0.055 * sin(age * 31) * Math.exp(-5 * (age - 0.4))
    }
    ctx.globalAlpha *= clamp((1.15 - age) * 1.88, 0, 1)
  } else if (m.recoil) {
    const t = now - m.recoil.t
    if (t < 0.26)
      lean += sin(t * 14) * Math.exp(-t * 9) * (gait === 'heavy' ? 0.12 : gait === 'claw' ? 0.19 : 0.32)
  }
  m.face = face
  m.striking = action
  const u = 138 * sz,
    sy = beastBase(frame, action, G.zone, gait) + (!ghost ? fall * 0.14 : 0)
  const pack = images['pack' + (floor(frame / 16) + (action ? 2 : 0))],
    cell = pack.width / 4
  ctx.save()
  ctx.translate(x + cos(a) * stretch, y + sin(a) * stretch * ratio - height * sz)
  ctx.scale(face, 1)
  const pivot = !ghost ? u * 0.23 * fall : 0
  ctx.translate(0, -pivot)
  ctx.rotate(lean)
  ctx.translate(0, pivot)
  const mode = m.hurt > now ? (m.hurt - now > 0.04 ? 2 : 1) : m.freeze > now || m.slow > now ? 3 : 0
  if (mode) ctx.drawImage(contactFrame(pack, cell, frame, action, mode), -u * 0.5, -u * (1 - sy), u, u)
  else
    ctx.drawImage(beastFrame(frame, action, G.zone).tile, -u * 0.5, -u * (1 - sy), u, u)
  ctx.restore()
  if (!m.dead && rate < 0.55 && m.len && gait === 'blade') {
    ctx.save()
    ctx.filter = 'none'
    ctx.translate(x, y - 39 * sz)
    ctx.scale(1, 0.66)
    ctx.lineWidth = 3 * sz
    ctx.strokeStyle = 'rgba(255,229,169,' + (0.8 - rate) + ')'
    ctx.beginPath()
    ctx.arc(0, 0, 84 * sz, a - 0.99 + rate * 3, a + 0.34 + rate * 2)
    ctx.stroke()
    ctx.restore()
  }
}
function deathFx(m) {
  let g = artIndex[m.species].gait,
    phantom = g === 'spirit',
    armored = g === 'blade' || g === 'heavy'
  if (phantom) {
    effect('ring', m, '#96cdc2', 0.54, 61)
    burst(m, '#a7ebe4', 29, 140, 72)
  } else
    due.push({
      at: now + (armored ? 0.39 : 0.29),
      run: () => {
        burst(m, armored ? '#bc9371' : '#897760', armored ? 20 : 11, armored ? 111 : 83, 5)
        if (armored) effect('ring', m, '#a38866', 0.27, 53 * m.size)
      },
    })
  creatureFX(m, 'fall')
}

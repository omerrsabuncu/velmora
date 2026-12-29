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
// Yürüyüş kareleri: terrain/gait.py tek pozdan üretir. 12 kare bir tam adımdır.
const WALK = 12,
  walkPad = { 7: 26, 9: 26, 15: 26, 23: 26, 16: 14 },
  // 130 birimlik yolda kaç tam adım. Ayaklar yolla birlikte hareket eder.
  cadence = { heavy: 1.45, runner: 1.7, claw: 2.1, blade: 1.6, leap: 1.35, coil: 1.3 },
  alwaysMoving = { wing: 1.65, spirit: 0.42, coil: 0.34 }
// Bölge rengine uydurmak iş ister. Kareler birer birer hazırlanır; hazır değilse en yakını kullanılır.
const walkCache = new Map()
let walkBudget = 0,
  walkClock = 0
function walkFrame(frame, n, z) {
  const key = frame * 256 + n * 16 + z
  let s = walkCache.get(key)
  if (s) {
    walkCache.delete(key)
    walkCache.set(key, s)
    return s
  }
  const t = performance.now()
  if (t - walkClock > 7) {
    walkClock = t
    walkBudget = 1
  }
  if (walkBudget-- > 0) {
    const sheet = images['walk' + floor(frame / 8)],
      size = sheet.width / WALK,
      tile = document.createElement('canvas')
    tile.width = tile.height = size
    const c = tile.getContext('2d', { willReadFrequently: true })
    c.drawImage(sheet, n * size, (frame % 8) * size, size, size, 0, 0, size, size)
    const d = c.getImageData(0, 0, size, size)
    settlePixels(d.data, size, size, soilOf(z), { reach: 0, tint: 0.14, light: 0.95 })
    c.putImageData(d, 0, 0)
    const g = ((walkPad[frame] || 0) * size) / (248 + 2 * (walkPad[frame] || 0))
    s = { tile: toTexture(tile), mask: maskOf('w' + frame + '.' + n, tile, [g, g, size - 2 * g, size - 2 * g], 80), key }
    if (walkCache.size >= 180) walkCache.delete(walkCache.keys().next().value)
    walkCache.set(key, s)
    return s
  }
  for (let k = 1; k <= WALK / 2; k++)
    for (const q of [n - k, n + k]) {
      const near = walkCache.get(frame * 256 + ((q + WALK) % WALK) * 16 + z)
      if (near) return near
    }
  return null
}
// Bu yaratık şu an hangi karede. null ise durma pozu kullanılır.
function walkPhase(m, gait) {
  const live = alwaysMoving[gait]
  if (m.walk && cadence[gait]) return m.step * cadence[gait] + m.seed
  if (live) return (now * live) + m.seed
  return null
}
// Reuse only small contact frames. Applying a filter to the full scene for each hit
// is particularly expensive when an area spell catches a whole camp.
const contactFrames = new Map()
function contactFrame(source, id, mode) {
  const key = id + ':' + mode
  if (!contactFrames.has(key)) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = min(224, source.width)
    const c = tile.getContext('2d')
    c.filter =
      mode === 3
        ? 'sepia(1) hue-rotate(160deg) brightness(1.62)'
        : mode === 2
          ? 'brightness(1.86)'
          : 'brightness(1.37)'
    c.drawImage(source, 0, 0, tile.width, tile.height)
    if (contactFrames.size >= 72) contactFrames.delete(contactFrames.keys().next().value)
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
  // Havadakiler hız değişince sıçramasın diye kendi saatini taşır.
  const raw = m.dead ? null : walkPhase(m, gait),
    beat = raw === null ? 0 : (((frozen ? (m.beat ?? raw) : raw) % 1) + 1) % 1,
    hop = frame === 16 && m.walk && raw !== null && beat > 0.25 && beat < 0.75 ? sin(((beat - 0.25) / 0.5) * PI) : 0
  if (!frozen) m.beat = beat
  const step = sin(beat * T),
    phase = now * (wing ? 8 : ghost ? 3 : 2.64) + m.seed
  let fall = 0,
    height =
      base +
      (base ? sin(phase) * (wing ? 6 : 4) : 0) +
      hop * 30
  let lean = m.walk ? step * 0.012 : raw === null ? 0.006 * sin(phase) : 0,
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
  }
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
  // Vuruş ve düşüş pozu dışında yürüyüş karesi; durunca hafif nefes.
  const pose = !action && raw !== null ? walkFrame(frame, floor(beat * WALK) % WALK, G.zone) : null,
    still = pose || beastFrame(frame, action, G.zone),
    g = pose ? ((walkPad[frame] || 0) * u) / 248 : 0,
    breath = pose || m.dead || frozen ? 1 : 1 + 0.011 * sin(phase)
  m.shade = pose?.mask || null
  // Yön değişince bir anda ters dönmez.
  if (m.turnTo !== face) {
    m.turnAt = m.turnTo ? now : 0
    m.turnTo = face
  }
  const spin = clamp((now - (m.turnAt || 0)) / 0.13, 0, 1),
    flip = spin < 1 ? (spin < 0.5 ? -max(0.3, 1 - 2 * spin) : max(0.3, 2 * spin - 1)) : 1
  ctx.save()
  ctx.translate(x + cos(a) * stretch, y + sin(a) * stretch * ratio - height * sz)
  ctx.scale(face * flip, breath)
  const pivot = !ghost ? u * 0.23 * fall : 0
  ctx.translate(0, -pivot)
  ctx.rotate(lean)
  ctx.translate(0, pivot)
  const mode = m.hurt > now ? (m.hurt - now > 0.04 ? 2 : 1) : m.freeze > now || m.slow > now ? 3 : 0
  const tile = mode ? contactFrame(still.tile, pose ? 'w' + pose.key : 's' + ((frame * 2 + Number(action)) * 16 + G.zone), mode) : still.tile
  ctx.drawImage(tile, -u * 0.5 - g, -u * (1 - sy) - g, u + 2 * g, u + 2 * g)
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

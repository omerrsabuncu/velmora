// Source index, biome and movement family stay independent of the three loot pools.
const habitats = [
  [],
  [
    ['rat', 'Nehir Sıçanı', 'runner', 0, 0.71],
    ['stag', 'Çayır Geyiği', 'runner', 1, 1.14],
    ['crab', 'Kaya Yengeci', 'claw', 2, 0.83],
  ],
  [
    ['boar', 'Yaban Domuzu', 'heavy', 1, 0.96],
    ['straw', 'Harman Korkuluğu', 'blade', 2, 1.08],
    ['wolf', 'Boz Kurt', 'runner', 0, 1.02],
  ],
  [
    ['spider', 'Koru Örümceği', 'claw', 2, 0.94],
    ['moth', 'Gece Güvesi', 'wing', 0, 0.91],
    ['mantis', 'Orak Kanat', 'claw', 1, 1.04],
  ],
  [
    ['gargoyle', 'Taş Çörten', 'leap', 2, 1.22],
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
    ['bat', 'Mezar Yarasası', 'wing', 1, 0.95],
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
  // Batık Mezarlık. Son iki sayı: hazır çizim karesi ve üstüne gelen renk (ground.js, SKINS).
  [
    ['wyrm', 'Mezar Ejderi', 'heavy', 1, 1.62, 20, 13],
    ['warden', 'Zincirli Bekçi', 'heavy', 1, 1.36, 28, 14],
    ['fury', 'Öfkeli Bekçi', 'blade', 0, 1.36, 19, 15],
  ],
]
const bestiary = {},
  artIndex = {}
// Çizim sayfalarındaki kare sırası. Yaratık başka bölgeye taşınsa da resmi değişmez.
const artOrder = 'wolf stag crab boar straw rat spider moth mantis bat gnoll bear alpha scarab cobra vulture frog leech cap skeleton gargoyle ghost frost owl ram scorpion salamander imp axe lancer eye emperor'.split(' ')
for (let [zone, list] of habitats.entries())
  for (let [species, name, gait, kind, size, art, skin] of list) {
    const boss = kind === 3,
      tier = TIER[zone],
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
    artIndex[species] = { frame: art ?? artOrder.indexOf(species), gait, zone, skin: skin || 0 }
    bestiary[species] = [
      name,
      kind,
      boss ? (zone === 4 ? 6.4 : 16.5) : weight + (tier - 1) * 0.023,
      size,
      boss ? 140 : speed + tier,
      boss
        ? zone === 4
          ? 740
          : 1600
        : round(([0, 30, 49, 69, 91, 114, 143, 180, 213, 255, 282, 320][tier] * weight) / 1.085),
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
            wyrm: '#7dff9a',
            warden: '#5fd8ff',
            fury: '#ff5a4a',
          }[species],
    ]
  }
function assignHabitats() {
  camps.length = 0
  for (const p of spawn) {
    if (typeof p.species === 'number') p.species = habitats[p.zone][p.species][0]
    if (zoneAt(p.x, p.y) !== p.zone) throw Error('Slot bölge dışında: ' + p.zone)
    let c = camps.find((v) => v.camp === p.camp)
    if (!c) camps.push((c = { camp: p.camp, zone: p.zone, species: p.species, level: p.level, elite: p.elite, party: p.pack === 2, boss: bestiary[p.species][1] === 3, x: 0, y: 0, n: 0 }))
    c.x += p.x; c.y += p.y; c.n++
  }
  for (const c of camps) {
    c.x = round(c.x / c.n); c.y = round(c.y / c.n)
    c.name = bestiary[c.species][0] + ' · Sv. ' + c.level + (c.boss ? ' · Boss' : c.elite ? ' · Elit' : ' · ' + c.n + ' yaratık' + (c.party ? ' · Parti' : ''))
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
    dressBeast(d.data, size, z)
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
      mode === 4
        ? 'brightness(.2) sepia(.4)'
        : mode === 3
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
  if (canliTurler[m.species]?.draw(m, x, y)) return
  let { frame, gait, skin } = artIndex[m.species],
    hue = skin || G.zone,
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
    action = false,
    squat = 1
  let rate = clamp((now - m.hit) / 0.34, 0, 1)
  const state = m.pending
  if (state && !frozen) {
    let f = clamp(1 - (state.end - now) / state.duration, 0, 1)
    // Hazırlık: geri çekil, çök, titre.
    const back = 1 - (1 - f) ** 2.4
    stretch = -back * (state.heavy ? 26 : 19)
    lean += back * (gait === 'blade' ? 0.24 : 0.13)
    squat = 1 - back * 0.1
    stretch += state.heavy ? sin(now * 58) * 2.4 * f : 0
    action = (gait === 'blade' || gait === 'heavy' || wing) && f > 0.42
    if (state.heavy) height += f * f * 22
  } else if (!frozen && rate < 1 && m.len) {
    // Vuruş: ileri atıl, uza, sonra yerine dön.
    let lunge = rate < 0.16 ? 0.55 + (0.45 * rate) / 0.16 : (1 - (rate - 0.16) / 0.84) ** 2 * (1 + 1.2 * (rate - 0.16))
    squat = 1 + 0.07 * lunge
    stretch =
      { claw: 33, runner: 45, heavy: 27, leap: 52, wing: 49, blade: 36, spirit: 39, coil: 44 }[gait] * lunge
    height += (base ? -base * 0.76 : gait === 'leap' ? 29 : gait === 'runner' ? 14 : 5) * lunge
    action = gait === 'blade' ? false : rate < 0.63
    lean -= (gait === 'blade' ? 0.3 : 0.15) * lunge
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
      if (q === 1) { lean += 0.055 * sin(age * 31) * Math.exp(-5 * (age - 0.4)); squat = 1 - 0.09 * Math.exp(-7 * (age - 0.4)) }
    }
    ctx.globalAlpha *= clamp((ghost ? 1.1 : 2.1) - age, 0, 0.6) / 0.6
  } else if (m.recoil) {
    const t = now - m.recoil.t
    if (t < 0.26)
      { lean += sin(t * 14) * Math.exp(-t * 9) * (gait === 'heavy' ? 0.14 : gait === 'claw' ? 0.2 : 0.34); squat *= 1 - 0.13 * Math.exp(-t * 14) }
  }
  m.face = face
  m.striking = action
  const u = 138 * sz,
    sy = beastBase(frame, action, hue, gait) + (!ghost ? fall * 0.14 : 0)
  // Vuruş ve düşüş pozu dışında yürüyüş karesi; durunca hafif nefes.
  const pose = !action && raw !== null ? walkFrame(frame, floor(beat * WALK) % WALK, hue) : null,
    still = pose || beastFrame(frame, action, hue),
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
  // Buzla ölen ve taş, kemik, kabuk gibi kırılgan olanlar parçalanır; ateşle ölen kömürleşir.
  const how = m.dead ? endOf(m, gait, frame) : ''
  if (how === 'kir' || how === 'buz') {
    const tile = how === 'buz' ? contactFrame(still.tile, 's' + ((frame * 2 + Number(action)) * 16 + hue), 3) : still.tile
    return shatter(tile, x, y - (1 - sy) * u, u, face, now - m.died, m, how)
  }
  ctx.save()
  ctx.translate(x + cos(a) * stretch, y + sin(a) * stretch * ratio - height * sz)
  ctx.scale((face * flip) / squat, breath * squat)
  const pivot = !ghost ? u * 0.23 * fall : 0
  ctx.translate(0, -pivot)
  ctx.rotate(lean)
  ctx.translate(0, pivot)
  const mode = m.hurt > now ? (m.hurt - now > 0.04 ? 2 : 1) : m.freeze > now || m.slow > now ? 3 : 0
  const tile = mode ? contactFrame(still.tile, pose ? 'w' + pose.key : 's' + ((frame * 2 + Number(action)) * 16 + hue), mode) : still.tile
  ctx.drawImage(tile, -u * 0.5 - g, -u * (1 - sy) - g, u + 2 * g, u + 2 * g)
  if (how === 'yan') {
    const age = now - m.died
    ctx.globalAlpha *= clamp(age * 2.6, 0, 0.92)
    ctx.drawImage(contactFrame(still.tile, 's' + ((frame * 2 + Number(action)) * 16 + hue), 4), -u * 0.5 - g, -u * (1 - sy) - g, u + 2 * g, u + 2 * g)
  }
  ctx.restore()
  if (how === 'yan') {
    const age = now - m.died, k = clamp(age * 5, 0, 1) * clamp((1.7 - age) * 1.6, 0, 1)
    for (let i = 0; i < 5; i++) flameTongue(x + face * (i - 2) * 22 * sz, y + (i % 2 ? 7 : -5) * sz, (44 + 12 * sin(i * 4)) * sz * k, 8 * sz, i, 0.92)
  } else if (how === 'simsek' && now - m.died < 0.7) {
    const k = 1 - (now - m.died) / 0.7
    for (let i = 0; i < 3; i++) lightningPath(x - 44 * sz + i * 30 * sz, y - 8 - i * 9, x - 8 * sz + i * 28 * sz, y - 46 * sz * k, i, 0.45 * k)
  }
  if (!m.dead && rate < 0.6 && m.len && !frozen && m.hit > 0) slashMark(m, x, y, a, rate, gait, sz)
}
// 8 yönlü, 3B modelden çizilen yaratık. Kök, karenin %62,2 altındadır.
// Ölüm biçimi: son vuruşun türü ve yaratığın yapısı belirler.
const brittle = new Set([4, 13, 19, 20, 22, 30])
function endOf(m, gait, frame) {
  if (gait === 'spirit' && frame !== 30) return ''
  if (m.lastEl === 2) return 'buz'
  if (brittle.has(frame)) return 'kir'
  return m.lastEl === 1 ? 'yan' : m.lastEl === 3 ? 'simsek' : ''
}
function shatter(tile, x, y, u, face, age, m, how) {
  const n = 5, c = tile.width / n, s = u / n, keep = ctx.globalAlpha
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i, h1 = sin(k * 12.9 + m.seed) * 0.5 + 0.5, h2 = sin(k * 78.2 + m.seed * 3) * 0.5 + 0.5
      const t = max(0, age - 0.04 - (j / n) * 0.05), px = (i + 0.5 - n / 2) * s, py = (j + 0.5) * s, floorAt = u * (0.86 + 0.1 * h1)
      const vx = (px * 2.1 + (h1 - 0.5) * 120) * 0.9, vy = -90 - 150 * h2
      // Parça yere değince durur.
      const ground = (-vy + sqrt(vy * vy + 2 * 760 * max(0, floorAt - py))) / 760, q = min(t, ground)
      const X = px + vx * q, Y = py + vy * q + 380 * q * q, turn = (h2 - 0.5) * 7 * q
      ctx.save()
      ctx.globalAlpha = keep * clamp((1.9 - age - h1 * 0.35) * 2, 0, 1)
      ctx.translate(x + face * X, y + Y)
      ctx.rotate(turn)
      ctx.scale(face, 1)
      ctx.drawImage(tile, i * c, j * c, c, c, -s / 2, -s / 2, s, s)
      ctx.restore()
    }
  if (how === 'buz' && age < 0.8) mist(x, y + u * 0.82, u * 0.42, age / 0.8, '#d8f4ff', floor(m.seed), 0.75)
}
// Vuruş izi: pençe, diş veya kılıç. Yaratığın vurduğu yönde görünür.
const markOf = { claw: 1, leap: 1, heavy: 1, runner: 2, wing: 1, coil: 2, blade: 0, spirit: 1 }
function slashMark(m, x, y, a, rate, gait, sz) {
  const kind = artIndex[m.species].frame === 28 || artIndex[m.species].frame === 3 ? 0 : markOf[gait], q = rate / 0.6, s = (gait === 'blade' || kind === 0 ? 76 : 50) * sz * (0.72 + 0.4 * q), far = (kind === 0 ? 34 : 62) * sz
  ctx.save()
  ctx.translate(x + cos(a) * far, y - 44 * sz + sin(a) * far * ratio)
  if (kind === 0) ctx.rotate(atan2(sin(a) * ratio, cos(a)) - 0.9 + q * 1.5)
  else if (cos(a) < 0) ctx.scale(-1, 1)
  if (kind === 2) ctx.scale(1, 1.25 - 0.6 * min(1, q * 2.4))
  solid(() => ctx.drawImage(tinted('slash', '#ffe9c4'), kind * 128, 0, 128, 128, -s, -s, 2 * s, 2 * s), (1 - q) ** 0.8 * 0.95, 'lighter')
  ctx.restore()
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

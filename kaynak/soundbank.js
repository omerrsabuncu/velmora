// Short original effects packed locally. Every voice goes through a shared limiter.
const sounds = Object.create(null)
let fxBus,
  fxLimit,
  activeVoices = 0
function initFX(a) {
  fxBus = a.createGain()
  fxLimit = a.createDynamicsCompressor()
  fxLimit.threshold.value = -12
  fxLimit.ratio.value = 6
  fxLimit.attack.value = 0.002
  fxLimit.release.value = 0.16
  fxBus.connect(fxLimit)
  fxLimit.connect(a.destination)
  for (const [k, s] of Object.entries(SOUND)) {
    let bytes = Uint8Array.from(atob(s), (x) => x.charCodeAt(0))
    a.decodeAudioData(
      bytes.buffer,
      (v) => {
        sounds[k] = v
        if (pendingCue?.id === k) {
          const { p, until } = pendingCue
          pendingCue = null
          if (panel === p && performance.now() < until) panelAudio(p)
        }
      },
      () => {},
    )
  }
}
function soundMix() {
  if (!fxBus) return
  fxBus.gain.setTargetAtTime(
    document.hidden || G.silent ? 0 : G.opts.sound / 100,
    audioCtx.currentTime,
    0.015,
  )
}
function playFX(name, rate = 1, vol = 0.38, delay = 0, start = 0, len = 2.4) {
  const a = audioCtx,
    b = sounds[name]
  if (
    !a ||
    !b ||
    a.state !== 'running' ||
    G.silent ||
    !G.opts.sound ||
    document.hidden ||
    activeVoices >= 23
  )
    return false
  const src = a.createBufferSource(),
    gain = a.createGain()
  let t = a.currentTime + delay,
    d = min(len, (b.duration - start) / rate)
  if (d < 0.01) return false
  src.buffer = b
  src.playbackRate.value = rate
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(vol, t + 0.006)
  gain.gain.setValueAtTime(vol, t + d * 0.62)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
  src.connect(gain)
  gain.connect(fxBus)
  activeVoices++
  src.onended = () => {
    activeVoices--
    src.disconnect()
    gain.disconnect()
  }
  src.start(t, start)
  src.stop(t + d + 0.01)
  return true
}
// Release and contact are separate. Delayed echoes accent double and chained casts.
const voices = {
  28:['blaze',1.62,'staff',1.4,.08],29:['hiss',.84,'blaze',.91,.14],
  30:['blaze',.88,'blaze',1.18,.08],31:['rise',.74,'staff',.77,.2],
  32:['ice',2.1,'crack',1.9,.08],33:['hiss',.96,'ice',.71,.17],
  34:['bell',1.56,'hiss',.78,.02],35:['ice',.96,'crack',.89,.24],
  36:['arc',1.7,'arc',1.35,.02],37:['rise',1.8,'arc',1.64,.11],
  38:['arc',.97,'arc',.65,.02],39:['staff',1.58,'arc',.77,.03],
  0: ['blaze', 1.43, 'blaze', 1.17, 0.24],
  1: ['ice', 1.65, 'crack', 1.31, 0.34],
  2: ['arc', 1.39, 'arc', 0.93, 0.38],
  3: ['bell', 1.24, 'rise', 1.14, 0.01],
  40: ['rise', 0.72, 'bell', 1.1, 0.02],
  4: ['rise', 2.11, 'hiss', 1.38, 0.08],
  5: ['staff', 1.22, 'staff', 0.92, 0.23],
  8: ['blaze', 1.78, 'staff', 0.87, 0.2],
  9: ['blaze', 1.11, 'blaze', 0.88, 0.39],
  10: ['staff', 0.65, 'blaze', 0.72, 0.15],
  11: ['hiss', 0.74, 'blaze', 1.36, 0.28],
  12: ['rise', 1.52, 'blaze', 0.94, 0.01],
  13: ['blaze', 0.69, 'staff', 0.58, 0.25],
  15: ['ice', 1.81, 'ice', 1.51, 0.17],
  16: ['hiss', 1.44, 'crack', 0.97, 0.13],
  17: ['ice', 0.87, 'crack', 0.73, 0.51],
  18: ['hiss', 0.66, 'ice', 1.56, 0.43],
  19: ['bell', 1.47, 'ice', 0.96, 0.3],
  20: ['ice', 0.82, 'crack', 0.61, 0.02],
  22: ['arc', 1.77, 'arc', 1.44, 0.09],
  23: ['arc', 1.2, 'arc', 1.72, 0.25],
  24: ['staff', 1.48, 'arc', 1.04, 0.05],
  25: ['arc', 0.72, 'arc', 1.27, 0.67],
  26: ['rise', 1.51, 'arc', 0.88, 0.31],
  27: ['arc', 0.57, 'staff', 0.52, 0.24],
}
function spellSound(i, hit = false, delay = 0) {
  const [start, rate, impact, low, cut] = voices[i]
  if (!hit) {
    if (!playFX(start, rate, i === 5 ? 0.29 : 0.36, 0, 0, i === 5 ? 0.29 : spells[i].lvl===35 ? 1.35 : 0.75))
      tone(['staff', 'fire', 'ice', 'bolt', 'blink'][spells[i].el])
    if (i === 3 || i === 4) spellSound(i, true, 0.09)
    if (i === 15 || i === 22) playFX(start, rate * 1.18, 0.2, 0.135, 0.1, 0.33)
    if (i === 12) playFX('blaze', 1.3, 0.23, 0.04)
  } else {
    playFX(
      impact,
      low,
      i === 23 ? 0.19 : 0.39,
      delay,
      cut,
      i === 5 ? 0.39 : spells[i].count > 1 ? 0.52 : 1.25,
    )
    if ([2, 9, 13, 16, 24, 27].includes(i))
      playFX(i === 13 ? 'blaze' : 'staff', i === 27 ? 0.46 : 0.8, 0.28, 0.016, 0.27, 0.63)
    if (i === 20 || i === 27)
      for (let j = 1; j <= 3; j++)
        playFX(i === 20 ? 'ice' : 'arc', 1.15 - j * 0.12, 0.24, 0.105 * j, 0.16, 0.55)
  }
}

// Two layers per species. Pitch and timing vary by cue without using the combat RNG.
const creatureVoices = {
  wolf: ['wolf', 1.1, 'bark'],
  stag: ['spirit', 1.68, 'leaf0'],
  crab: ['claw', 0.85, 'stone1'],
  boar: ['growl', 1.17, 'wolf'],
  straw: ['leaf0', 0.7, 'claw'],
  rat: ['claw', 2.21, 'hiss'],
  spider: ['claw', 1.38, 'hiss'],
  moth: ['hiss', 1.28, 'leaf1'],
  mantis: ['hiss', 1.07, 'claw'],
  bat: ['spirit', 2.45, 'hiss'],
  gnoll: ['bark', 0.87, 'wolf'],
  bear: ['growl', 0.77, 'staff'],
  alpha: ['wolf', 0.69, 'growl'],
  scarab: ['claw', 0.64, 'stone0'],
  cobra: ['hiss', 0.83, 'wolf'],
  vulture: ['spirit', 2.04, 'leaf1'],
  frog: ['bubble', 0.59, 'growl'],
  leech: ['water', 1.31, 'claw'],
  cap: ['growl', 0.94, 'bubble'],
  skeleton: ['claw', 0.94, 'stone0'],
  gargoyle: ['stone1', 0.57, 'growl'],
  ghost: ['spirit', 1.23, 'hiss'],
  frost: ['growl', 0.61, 'ice'],
  owl: ['spirit', 1.85, 'snow0'],
  ram: ['bark', 0.67, 'stone1'],
  scorpion: ['claw', 1.18, 'hiss'],
  salamander: ['hiss', 0.72, 'blaze'],
  imp: ['growl', 1.69, 'blaze'],
  axe: ['growl', 0.88, 'stone1'],
  lancer: ['staff', 1.41, 'claw'],
  eye: ['spirit', 1.41, 'arc'],
  emperor: ['growl', 0.54, 'spirit'],
}
let chorusAt = -1,
  deathAt = -1
function creatureFX(m, event) {
  if (!audioCtx || !sounds.wolf || G.silent || document.hidden || !creatureVoices[m.species]) return
  let death = event === 'fall',
    attack = event === 'snarl'
  const boss = m.kind === 3
  if (!boss && now < (death ? deathAt : chorusAt)) return
  if (!death && m.voicedAt > now) return
  if (death) deathAt = now + 0.24
  else {
    chorusAt = now + 0.17
    m.voicedAt = now + 0.66
  }
  const [id, pitch, texture] = creatureVoices[m.species]
  const rate = pitch * (death ? 0.77 : attack ? 0.96 : 1.07) * (1 + 0.052 * sin(now * 14 + m.seed))
  const start = id === 'spirit' ? 0.28 : id === 'growl' ? 0.12 : 0
  playFX(id, rate, boss ? 0.48 : death ? 0.36 : 0.28, 0.015, start, death ? 1.21 : attack ? 0.56 : 0.47)
  playFX(texture, 0.82 + pitch * 0.19, death ? 0.23 : 0.16, 0.057, 0, death ? 0.7 : 0.27)
}
let footSide = 0
function surface(zone, road) {
  if (zone === 8) return 'snow'
  if (zone === 6 || zone === 11) return 'marsh'
  if (zone === 9) return 'ash'
  if (!zone || road || zone === 7 || zone === 10) return 'stone'
  return ['stone', 'grass', 'grass', 'leaves', 'grit', 'grit', 'marsh', 'stone', 'snow', 'ash', 'stone'][
    zone
  ]
}
// Stat veya dal puanı gerçekten eklendiğinde menü tıklaması çalar.
const pointSound = () => playFX('menu', 1, 0.26)
let pendingCue = null
function panelAudio(p) {
  const id = p === 'skills' ? 'pages' : p === 'loot' ? 'chest' : 'menu'
  if (audioCtx && !sounds[id]) {
    pendingCue = { id, p, until: performance.now() + 400 }
    return
  }
  playFX(id, 1, p === 'loot' ? 0.4 : 0.26, 0, 0, p === 'loot' ? 2 : 1)
}
let lastSurface = '',
  lastStep = -1,
  regionVoice = null,
  nextHowl = 0
function footsteps() {
  if (!audioCtx || !G.opts.steps || G.silent) return
  const k = surface(G.zone, highway[indexAt(G.x, G.y)])
  if (lastSurface !== k) {
    lastStep = -1
    lastSurface = k
  }
  const variations = k === 'ash' || k === 'snow' ? 1 : 6
  lastStep = (lastStep + 1 + floor((1 + sin(now * 57.713)) * 1.49)) % variations
  const rate = 1 + sin(now * 45.3) * 0.049 + (footSide ^= 1) * 0.025
  playFX('foot' + k + lastStep, rate, 0.0029 * G.opts.steps, 0, 0, 0.4)
}
function drinkSound(hp) {
  playFX('sip', hp ? 1 : 1.055, 0.41, 0, 0, 2.8)
}
function levelSound() {
  playFX('advance', 1, 0.55, 0, 0, 6)
}
function pickupKind(id) {
  const slot = items[id]?.slot
  if (slot === 0) return 'weapon'
  if (slot >= 7 && slot <= 11) return 'jewel'
  return slot >= 0 ? 'armor' : id === 'gold' ? 'coins' : 'menu'
}
function pickupFX(id) {
  playFX(pickupKind(id), 1, 0.38)
}
function mixRegion() {
  const ctx = audioCtx,
    t = ctx.currentTime,
    zone = G.zone,
    buffer = sounds['region' + (zone === 11 ? 7 : zone)]
  airBus.gain.setTargetAtTime(G.silent || document.hidden ? 0 : G.opts.wind * 0.008, t, 0.048)
  if (!buffer) return
  if (regionVoice?.zone !== zone) {
    if (regionVoice) {
      const { gain, src } = regionVoice
      gain.gain.cancelScheduledValues(t)
      gain.gain.setTargetAtTime(0, t, 0.29)
      src.stop(t + 1.65)
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    src.connect(gain)
    gain.connect(airBus)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.77, t + 1.25)
    src.onended = () => {
      src.disconnect()
      gain.disconnect()
    }
    src.start(t, t % buffer.duration)
    regionVoice = { zone, src, gain }
    if (zone === 4) nextHowl = Math.max(nextHowl, t + 6)
  }
  if (zone === 4 && t >= nextHowl && sounds.howl) {
    const howl = ctx.createBufferSource()
    howl.buffer = sounds.howl
    howl.connect(regionVoice.gain)
    howl.start()
    howl.onended = () => howl.disconnect()
    nextHowl = t + 45 + sin(t * 17) * 10
  }
}

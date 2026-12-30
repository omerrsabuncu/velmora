// Short sound effects only. Start the Web Audio context on first input.
let audioCtx,
  noise,
  airBus,
  ambientAt = 0
function ambience() {
  if (!audioCtx || !airBus || audioCtx.state !== 'running' || audioCtx.currentTime < ambientAt) return
  ambientAt = audioCtx.currentTime + 0.12
  soundMix()
  mixRegion()
}
function soundStart() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
    return
  }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    noise = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate)
    let data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    airBus = audioCtx.createGain()
    airBus.gain.value = 0
    airBus.connect(audioCtx.destination)
    initFX(audioCtx)
    soundMix()
  } catch {}
}
function tone(id, m = null) {
  const a = audioCtx
  if (!a || !G.opts.sound || G.silent || a.state !== 'running') return
  if (id === 'coins' && playFX('coins', 1, 0.37)) return
  const make = (f, end, d, v, kind = 'sine', delay = 0) => {
    let o = kind === 'noise' ? a.createBufferSource() : a.createOscillator(),
      g = a.createGain(),
      t = a.currentTime + delay,
      band
    if (kind === 'noise') {
      o.buffer = noise
      band = a.createBiquadFilter()
      band.type = 'lowpass'
      band.frequency.setValueAtTime(f, t)
      band.frequency.exponentialRampToValueAtTime(end, t + d)
      o.connect(band)
      band.connect(g)
    } else {
      o.type = kind
      o.frequency.setValueAtTime(f, t)
      o.frequency.exponentialRampToValueAtTime(end, t + d)
      o.connect(g)
    }
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime((v * G.opts.sound) / 100, t + 0.009)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    g.connect(a.destination)
    o.start(t)
    o.stop(t + d + 0.01)
  }
  switch (id) {
    case 'crit':
      make(3260, 250, 0.165, 0.19, 'noise')
      make(172, 39, 0.345, 0.197, 'triangle')
      make(1560, 890, 0.118, 0.036, 'sine', 0.029)
      break
    case 'thud':
      make(984, 155, 0.19, 0.11, 'noise')
      make(174, 68, 0.15, 0.107, 'triangle')
      break
    case 'fall': {
      const g = artIndex[m.species].gait
      let v = g === 'heavy' ? 0.185 : 0.12
      if (g === 'blade') make(2241, 470, 0.224, 0.075, 'noise', 0.35)
      if (g === 'spirit') make(651, 143, 0.59, 0.031, 'sine')
      else {
        make(353, 68, 0.38, v, 'noise', 0.28)
        make(112, 28, 0.35, v * 0.63, 'triangle', 0.32)
      }
      break
    }
    case 'step':
      make(G.zone ? 1220 : 2100, 160, 0.124, 0.056, 'noise')
      make(111, 46, 0.075, 0.031, 'triangle')
      break
    case 'snarl': {
      const { frame, gait } = artIndex[m.species]
      const f =
        { claw: 166, spirit: 367, heavy: 56, wing: 228, blade: 94, runner: 86, coil: 282, leap: 123 }[
          gait
        ] *
        (0.94 + (frame % 5) * 0.036)
      make(f * 6, f * 1.38, 0.43, 0.102, 'noise')
      make(f, f * 0.49, 0.31, 0.031, gait === 'spirit' ? 'sine' : 'sawtooth')
      break
    }
    case 'coins':
    case 'equip':
      make(1450, 1380, 0.21, 0.033)
      make(2160, 2070, 0.22, 0.029, 'sine', 0.061)
      make(3700, 800, 0.079, 0.053, 'noise')
      break
    case 'level':
    case 'town':
      make(280, 1120, 0.81, 0.06)
      make(560, 2240, 0.91, 0.032)
      make(900, 5200, 0.8, 0.1, 'noise')
      break
    case 'potion':
      make(352, 859, 0.22, 0.055)
      make(602, 940, 0.24, 0.04, 'sine', 0.12)
      break
    case 'ouch':
    case 'impact':
    case 'quake':
      make(136, 26, id === 'quake' ? 0.65 : 0.24, 0.18, 'triangle')
      make(2146, 76, 0.31, 0.24, 'noise')
      break
    case 'wind':
      make(170, 600, 0.27, 0.025)
      make(530, 5400, 0.32, 0.056, 'noise')
      break
    case 'ice':
    case 'nova':
      make(1440, 272, 0.35, 0.034)
      make(5200, 1100, 0.56, 0.1, 'noise')
      make(2132, 1621, 0.41, 0.027)
      break
    case 'fire':
    case 'warn':
      make(100, 36, 0.58, 0.105, 'triangle')
      make(1210, 106, 0.76, 0.42, 'noise')
      break
    case 'bolt':
      make(6000, 240, 0.42, 0.19, 'noise')
      make(2261, 105, 0.27, 0.09, 'noise', 0.085)
      make(91, 48, 0.29, 0.12, 'triangle')
      break
    case 'blink':
    case 'enter':
      make(6000, 80, 0.71, 0.078, 'noise')
      make(811, 136, 0.45, 0.043)
      break
    case 'staff':
      make(721, 161, 0.23, 0.056)
      make(3800, 220, 0.33, 0.072, 'noise')
      break
    default:
      make(528, 215, 0.085, 0.036, 'triangle')
      make(3202, 140, 0.06, 0.053, 'noise')
  }
}
function hitTest(x, y) {
  let p = worldPoint(x, y)
  let box = G.boxes.find((o) => abs(p.x - o.x) < 41 && abs((p.y - o.y)*camera.pitch + 15) < 32)
  let alive = foes()
    .filter(
      (m) =>
        !m.dead &&
        hypot((m.x - p.x) / (m.size * 82), ((m.y - p.y)*camera.pitch - creatureHeight(m) + 68 * m.size) / (m.size * 72)) <
          1,
    )
    .sort((a, b) => b.y - a.y)
  let tag = labels.find((k) => abs(x - k.x) < k.w / 2 + 6 && abs(y - k.y) < k.h / 2 + 5)
  return (
    tag?.o ||
    box ||
    alive[0] ||
    [...citizens, gate].find((o) => abs(p.x - o.x) < o.w * 0.46 && abs((p.y - o.y)*camera.pitch + o.w * 0.45) < o.w * 0.49)
  )
}
document.addEventListener('pointerdown', soundStart)
cv.addEventListener('pointermove', (e) => {
  lastMouse = pos(e.clientX, e.clientY)
  point = worldPoint(lastMouse.x, lastMouse.y)
  hover = hitTest(lastMouse.x, lastMouse.y)
  cv.style.cursor = hover ? (hover.species ? 'crosshair' : 'pointer') : 'default'
})
cv.addEventListener('pointerleave', () => {
  hover = null
})
cv.addEventListener('contextmenu', (e) => e.preventDefault())
cv.addEventListener('pointerdown', (e) => {
  if (gameOver) return
  if (tradeChoice) {
    cancelTrade()
    return
  }
  if (aiming !== null && e.button === 2) {
    aiming = null
    return
  }
  if (panel && aiming === null) {
    closePanel()
    return
  }
  if (e.button === 2) {
    const m = hitTest(e.clientX, e.clientY)
    if (m?.species) {
      if (!G.zone) return toast('Velmora güvenli bölge.')
      if (go || path.length) stopPath()
      rest = false
      poke = { m, held: true }
      return
    }
    poke = null
    intention = null
    target = null

    stopPath()
    return
  }
  if (e.button !== 0) return
  poke = null
  lastMouse = pos(e.clientX, e.clientY)
  point = worldPoint(lastMouse.x, lastMouse.y)
  if (aiming !== null) {
    const i = aiming
    if (['ground','wall'].includes(aimMode(i)) && dst(G, point) > spellRange(i)) return toast('Menzil dışında', 0.65)
    aiming = null
    skill(i, point)
    return
  }
  let hit = hitTest(lastMouse.x, lastMouse.y)
  if (hit) clickObject(hit)
  else {
    walkTo(point)
  }
})
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (!panel) {
      const delta=(e.deltaY||e.deltaX)*(e.deltaMode?20:1)
      if(e.shiftKey) G.elevation=clamp(G.elevation+round(clamp(delta*.1,-12,12)),0,100)
      else zoom = G.view = clamp(zoom+clamp(delta*.00095,-.14,.14),cameraPreset.near,cameraPreset.far)
      showScale()
    }
  },
  { passive: false },
)
document.addEventListener('keydown', (e) => {
  if(forging)return
  let k = e.code
  if (k === 'ControlLeft' || k === 'ControlRight') {
    ctrlHeld = true
    redrawTip()
    return
  }
  // Alt basılınca tarayıcı menüsü odağı almasın.
  if (k === 'AltLeft') e.preventDefault()
  if($('statConfirm')){
    if(k==='Escape')$('statConfirm').remove()
    return
  }
  // Beceri tuşlarının tarayıcıdaki karşılıkları (sekme değiştirme, yardım, arama) engellenir.
  const typing = e.target.matches('input,textarea')
  const hot = typing ? -1 : hotSlot(e)
  if (hot >= 8 || /^F[1-8]$/.test(k)) e.preventDefault()
  if (dragging) {
    if (k === 'Escape') abortDrag(true)
    // Kitapta büyüyü basılı tutup tuşa basmak: o yuvaya koyar. Fareyi bırakmadan başka tuşa da basılabilir.
    else if (hot >= 0 && panel === 'skills' && dragging.from < 0 && dragging.id != null && !e.repeat) {
      e.preventDefault()
      const { id, node } = dragging, held = { ...dragging }
      dragging.ghost?.remove()
      dragging = null
      chosen = id
      bindKey(hot, id)
      dragging = { ...held, ghost: null, node: $('panels').querySelector('[data-rune="' + id + '"]') || node, bound: true }
    }
    return
  }
  if (townTime && (k === 'KeyT' || k === 'Escape') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    cancelTown()
    return
  }
  if (tradeChoice) {
    if (k === 'Escape') cancelTrade()
    return
  }
  if (confirmPage && panel === 'master' && k === 'Escape') {
    actionDo('askPath:0')
    return
  }
  if (panel === 'shop' && basket && k === 'Escape') {
    actionDo('multi')
    return
  }
  if (hot >= 0) {
    if (e.repeat || !session || gameOver || confirmPage) return
    soundStart()
    if (panel === 'skills') bindKey(hot)
    else if (!paused && panel !== 'map') {
      const id = G.bar[hot]
      if (hot === SPACE) dash()
      else if (id != null) {
        arm(id)
        if(id===36&&(voltage||intention?.i===36||queueSpell===36))heldVolt=k
        if(id===30&&(breath||cast?.i===30||intention?.i===30))heldBreath=k
      } else toast(hotName(hot) + ' boş. K ile bir büyü ata.')
    }
    return
  }
  // Alt veya Ctrl basılıyken de yürünebilsin. Ctrl+S, Ctrl+D gibi tarayıcı komutları açılmaz.
  if ((e.ctrlKey || e.altKey) && !e.metaKey && /^Key[WASD]$/.test(k) && !typing) {
    e.preventDefault()
    if (!paused && !gameOver) keys.add(k)
    return
  }
  if (
    k === 'KeyF' &&
    !gameOver &&
    session &&
    !e.metaKey &&
    !e.altKey &&
    (!e.ctrlKey || panel === 'character' || panel === 'skills') &&
    !e.target.matches('input,textarea') &&
    panel
  ) {
    e.preventDefault()
    if (!e.repeat && !confirmPage) {
      soundStart()
      quickAction(e.ctrlKey)
    }
    return
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target.matches('input,select') && k.startsWith('Arrow')) return
  if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault()
  soundStart()
  if (gameOver || e.repeat) return
  if (e.target.id === 'amount' && k !== 'Escape') return
  if (k === 'Escape') {
    if(voltage){voltage=heldVolt=null;return}
    if(breath)return stopBreath()
    if (aiming !== null) {
      aiming = null
      return
    }
    intention = null
    if (panel) closePanel()
    else if (target || go || path.length) {
      stopPath()

      target = null
    } else openPanel('menu')
    return
  }
  let p = { KeyU: 'character', KeyB: 'bag', KeyI: 'bag', KeyK: 'skills', KeyM: 'map', KeyH: 'help' }[k]
  if (p) {
    togglePanel(p)
    return
  }
  if (paused) return
  if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(k))
    keys.add(k)
  if (panel === 'map') return
  if (k === 'Home' || k === 'End') {
    e.preventDefault()
    setCameraPreset(k==='End')
  } else if (k === 'KeyZ') cycle()
  else if (k === 'KeyR') {
    aiming = null
    skill(5)
  } else if (k === 'KeyT') town()
  else if (k === 'KeyC') restToggle()
  else if (k === 'KeyQ') potion(G.quickPot[0])
  else if (k === 'KeyE') potion(G.quickPot[1])
})
document.addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(heldVolt===e.code)stopVoltage()
  if(heldBreath===e.code)heldBreath=null
})
document.addEventListener('pointerdown',e=>{
  if(e.button===0&&e.target.closest('[data-act="skill:36"]')&&!dragging?.ghost&&!paused){
    heldVolt='pointer';arm(36)
  }
  if(e.button===0&&e.target.closest('[data-act="skill:30"]')&&!dragging?.ghost&&!paused){arm(30);if(cast?.i===30||intention?.i===30)heldBreath='pointer'}
})
function stopVoltage(){
  heldVolt=voltage=null
  if(queueSpell===36)stopPath()
  if(intention?.i===36)intention=null
}
for(const eventName of ['pointerup','pointercancel'])document.addEventListener(eventName,()=>{if(poke)poke.held=false;if(heldVolt==='pointer')stopVoltage();if(heldBreath==='pointer')heldBreath=null})

$('hud').addEventListener('click', (e) => {
  let a = e.target.closest('[data-act]')
  if (consumeClick) {
    consumeClick = false
    return
  }
  if (!a) return
  if (e.altKey && toggleLock(a)) return
  a.blur()
  $('tip').hidden = true
  if (/^stat:/.test(a.dataset.act)) ctrlHeld = e.ctrlKey
  if(!['skill:36','skill:30'].includes(a.dataset.act)||e.detail===0)actionDo(a.dataset.act)
  updateHud(true)
})
document.addEventListener('pointermove', tipAt)
$('loadfile').onchange = async (e) => {
  let f = e.target.files[0]
  if (!f) return
  try {
    let data = migrate(JSON.parse(await f.text()))
    if (!valid(data)) throw Error()
    openPanel('importcheck', data)
  } catch {
    panelNote('Geçerli bir V0.9 kaydı seç. Önceki sürümlerin kayıtları ayrı tutulur.')
  }
  e.target.value = ''
}
window.addEventListener('blur', () => {
  heldBreath=null
  keys.clear()
  stopVoltage()
  abortDrag()
  ctrlHeld = false
  $('tip').hidden = true
  if (session) save()
})
document.addEventListener('visibilitychange', () => {
  soundMix()
  if (document.hidden && airBus) airBus.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06)
})
// Ctrl basılıyken W tarayıcıda sekmeyi kapatır ve engellenemez. O anda tarayıcı önce sorsun.
window.addEventListener('beforeunload', (e) => {
  if (session && ctrlHeld) e.preventDefault()
})
window.addEventListener('pagehide', () => {
  if (session) save()
})
window.addEventListener('resize', resize)
let last = 0
// Kare süresi uzarsa dünya çözünürlüğü kademe kademe iner, yer açılınca geri çıkar. Arayüz hep keskin kalır.
const pace = { scale: 1, sum: 0, n: 0, calm: 0, before: 0, step: 1, cap: 1, hold: 0 }
try { pace.scale = clamp(+localStorage.getItem('Velmora:pace') || 1, 0.6, 1) } catch {}
function setPace(v) {
  pace.scale = clamp(v, 0.6, 1)
  try { localStorage.setItem('Velmora:pace', pace.scale.toFixed(3)) } catch {}
  resize()
}
function keepPace(ms, time) {
  if (ms > 160 || document.hidden || paused) { pace.sum = pace.n = 0; return }
  pace.sum += ms
  if (++pace.n < 50) return
  const avg = pace.sum / pace.n
  pace.sum = pace.n = 0
  if (pace.before) {
    // Son düşürme işe yaramadıysa sorun ekran kartı değildir. Görüntüyü boşuna bulanıklaştırma.
    const useless = avg > pace.before * 0.95
    pace.before = 0
    if (useless) { pace.hold = time + 45000; setPace(pace.scale / pace.step); return }
  }
  if (avg > 19.5 && pace.scale > 0.6 && time > pace.hold) {
    pace.before = avg
    pace.step = clamp(sqrt(17 / avg), 0.72, 0.9) // çok yavaşsa büyük, az yavaşsa küçük adım
    pace.cap = time + 60000
    pace.calm = 0
    setPace(pace.scale * pace.step)
  } else if (avg < 17.4 && pace.scale < 1) {
    if (++pace.calm > 14 && time > pace.cap) { pace.calm = 0; setPace(pace.scale / 0.88) }
  } else pace.calm = 0
}
function frame(time) {
  if (last) keepPace(time - last, time)
  frameTime = last ? min(0.085, (time - last) * 0.001) : 0.016
  last = time
  weather = G.clock % 330 > 267
  if (!document.hidden) {
    ambience()
    let dt = frameTime
    while (dt > 0) {
      let d = min(0.022, dt)
      simulate(d)
      dt -= d
    }
    if (!paused || needsFrame || panel==='forge') {
      drawWorld()
      needsFrame = false
    }
    if (panel === 'map' && now >= (chartPaint.next || 0)) {
      chartPaint.next = now + 0.095
      chartPaint()
    }
    updateHud()
  }
  requestAnimationFrame(frame)
}
async function init() {
  $('panels').addEventListener('contextmenu',e=>{
    if(!['bag','character'].includes(panel)||tradeChoice||dragging||gameOver)return
    const node=e.target.closest('.slot[data-act]')
    if(!node||$('panels').querySelector('.veil'))return
    e.preventDefault()
    const [key,n]=node.dataset.act.split(':')
    if(key==='worn')takeOff(+n)
    else if(key==='bagSlot'&&items[G.bag[+n]?.id]?.slot>=0)equip(+n)
    $('tip').hidden=true
  })
  $('panels').addEventListener('pointerover',e=>{
    const stat=e.target.closest('[data-explain]')
    if(stat)$('panels').querySelector('.explainStat').textContent=statHelp[+stat.dataset.explain]
  })
  makeMaterials()
  document.body.style.setProperty('--icons', 'url("' + DATA.icons + '")')
  await Promise.all(
    Object.entries(DATA).map(async ([n, data]) => {
      let im = new Image()
      await new Promise((resolve, reject) => {
        im.onload = resolve
        im.onerror = () => reject(Error('Görsel açılamadı · ' + n))
        im.src = data
      })
      // Çözülmüş kopya: yürürken yeni bir zemin parçası ekrana girince takılma olmaz.
      images[n] = window.createImageBitmap ? await createImageBitmap(im).catch(() => im) : im
    }),
  )
  for (let name of ['arcana','alevsimge','seals','forge','stalls', 'mageart', 'sigils', 'lootart', 'raven', 'grimoire', 'matter', 'armor', 'regalia','weave','jewels','pack0','pack1'])
    document.body.style.setProperty('--' + name, 'url("' + DATA[name] + '")')
  await Promise.all([document.fonts.load('15px Plex'), document.fonts.load('bold 15px Plex'), document.fonts.load('15px Plex', 'ğşİ'), document.fonts.load('bold 15px Plex', 'ğşİ'), document.fonts.load('15px Caps', 'aŞ')])
  makeGrids()
  assignHabitats()
  buildAtlas()
  resize()
  createUI()
  startLayout()
  renderFeed(true)
  enter(G.zone, G.x, G.y, true)
  session = 1
  if (G.hp <= 0) defeat()
  if (G.level >= 5 && !G.main) branchAt = now + 0.8
  $('loader').hidden = true
  if(G.level===1 && !G.xp)toast('1  ·  Ateş Topu     U  ·  Stat puanları     M  ·  Av alanları',4)
  requestAnimationFrame(frame)
}
init().catch((e) => {
  $('loader').lastChild.textContent = e.message
  console.error(e)
})

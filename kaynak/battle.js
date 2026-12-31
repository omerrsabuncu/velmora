function monster(record, i) {
  const { species, x, y, level } = record,
    [name, kind, tough, size, speed, reward, reach] = bestiary[species],
    key = i
  const stats = profile(record),
    maxhp = stats.maxhp
  return {
    ...record,
    ...stats,
    key,
    home: pos(x, y),
    name: record.elite ? '◆ ' + name : name,
    kind,
    size: record.elite?size*1.18:size,
    speed,
    reward,
    reach,
    maxhp,
    hp: maxhp,
    d: i % 2 ? 5 : 3,
    step: 0,
    heading: 3,
    active: false, outside: 0, recoverAt: 0,
    roam: now + rnd(0, 3),
    cool: 0,
    dead: (G.resp[key] || 0) > Date.now(),
    slow: 0,
    fire: 0,
    chill: 0,
    stun: 0,
    chillEnd: 0,
    freeze: 0,
    hurt: 0,
    hit: 0,
    len: 0,
    recoil: null,
    swings: 0,
    seed: rnd(0, 10),
    walk: 0,
  }
}
function stopPath() {
  path = []
  go = null
  queueSpell = null
}
function walkTo(p, act = null) {
  rest = false
  path = route(G, p)
  go = act
  queueSpell = null
}
function enter(id, x, y, initial = false) {
  closePanel()
  hover = null
  intention = null
  stopPath()

  aiming = null
  venom = null
  webUntil = stunned = 0
  target = cast = null
  guardEnd = shield = charge = 0
  clearMagic()
  townTime = 0
  keys.clear()
  rest = false
  combatUntil = 0
  effects = []
  marks = []
  floats = []
  sparks = []
  due = []
  labels = []
  G.zone = id
  G.visited[id] = true
  G.x = x
  G.y = y
  if (!onFloor(area(), x, y)) Object.assign(G, cell(nearest(G)))
  if (!initial) G.d = id === 0 ? 6 : id === 1 && x < 500 ? 3 : 0
  player = { step: 0, walk: 0, hit: 0, seed: 0 }
  if (initial || !monsters.length) monsters = spawn.map(monster)
  else
    for (let m of monsters) {
      m.outside = m.recoverAt = 0
      m.active = false
      Object.assign(m, profile(m))
      m.cool = 0
      m.chill = m.chillEnd = m.fire = m.slow = m.stun = m.freeze = 0
      m.root=0;m.slows=[];m.load=0
      m.pending = null
      m.wander = null
      m.x = m.home.x
      m.y = m.home.y
      m.hp = m.maxhp
      m.chill = m.chillEnd = m.fire = m.slow = m.stun = m.freeze = 0
    }
  G.zone = zoneAt(G.x, G.y)
  G.visited[G.zone] = true
  fade = initial ? 0 : 0.52
  entry = now
  noticeTime = 0
  lastMouse = null
  aimCamera(true)
  if (!initial) tone('enter')
  save()
  updateHud(true)
}
// Seviyenin çok üstündeki bölgeye girerken uyarı.
const warned = {}
function dangerCheck() {
  const a = areas[G.zone], last = warned[G.zone]
  if (G.zone && a.low > G.level + 4 && !(now - last < 45) && (warned[G.zone] = now) >= 0) toast('⚠  ' + a.name + ' senin için tehlikeli  ·  ' + a.desc, 3.6)
}
function followDistrict() {
  let z = zoneAt(G.x, G.y)
  if (z === G.zone) return
  let first = !G.visited[z]
  G.zone = z
  G.visited[z] = true
  dangerCheck()
  if (first && z === 1) log('Z ile hedef seç · R ile düz vur')
  if (z === 0) {
    target = null

    combatUntil = 0
  }
  updateHud(true)
}
const nearOf = (o, person, box) => (o.kind === 'gate' ? 300 : o.kind === 'person' ? person : box)
function clickObject(o) {
  if (!o) return
  if (o.kind === 'person' || o.kind === 'box' || o.kind === 'gate') {
    stopPath()
    if (dst(G, o) < nearOf(o, 207, 108)) interact(o)
    else walkTo(o, o)
  } else select(o)
}
function interact(o) {
  if (o.kind === 'box') {
    expireLoot()
    if (G.boxes.includes(o)) openPanel('loot', o)
  } else {
    G.d = dir(ang(G, o))
    openPanel(o.action, o)
  }
}
function select(m) {
  if (!m || m.dead) return
  if (!G.zone) return toast('Velmora güvenli bölge. Önce şehirden çık.')
  target = m

  stopPath()
  G.d = dir(ang(G, m))
}
function cycle() {
  let a = foes()
    .filter((m) => !m.dead && G.zone && dst(G, m) < 1280)
    .sort((x, y) => dst(G, x) - dst(G, y))
  if (!a.length)
    return toast(G.zone ? 'Yakında canlı hedef yok.' : 'Av alanına gitmek için dört şehir kapısından birinden çık.')
  select(a[(a.indexOf(target) + 1) % a.length])
  tone('target')
}
function move(p, angle, speed, delta, slide = true) {
  let q = stepAt(p, angle, speed * delta),
    oldX = p.x,
    oldY = p.y
  if (onFloor(area(), q.x, q.y)) {
    p.x = q.x
    p.y = q.y
  } else if (slide && abs(q.x - p.x) > 0.01 && onFloor(area(), q.x, p.y)) p.x = q.x
  else if (slide && onFloor(area(), p.x, q.y)) p.y = q.y
  // Büyücü çapraz kenarlarda takılmaz: önü kapalıysa yolun hangi yanda açıldığına bakar ve o yana kayar.
  if (slide && p === G && hypot(oldX - p.x, (oldY - p.y) / ratio) < speed * delta * 0.3) {
    const from = { x: oldX, y: oldY }, go = speed * delta
    let side = 0
    for (let r = 4; r <= 52 && !side; r += 4)
      for (const turn of [PI / 2, -PI / 2]) {
        const s = stepAt(from, angle + turn, r), n = stepAt(s, angle, 12)
        if (onFloor(area(), s.x, s.y) && onFloor(area(), n.x, n.y)) { side = turn; break }
      }
    if (side) {
      const s = stepAt(from, angle + side, go * 0.75)
      if (onFloor(area(), s.x, s.y)) { p.x = s.x; p.y = s.y }
    }
  }
  return hypot(oldX - p.x, (oldY - p.y) / ratio)
}
function walk(dt) {
  if (stunned > now) return void (player.walk = 0)
  const ax =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft')),
    ay = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'))
  let a,
    amount =
      dt * 300 * movementRate() * (breath ? FLAME.breath.move : cast && cast.i !== 5 && cast.i!==32 ? 0.42 : 1),
    speed = amount
  if (ax || ay) {
    stopPath()
    rest = false
    a = atan2(ay, ax)
  } else {
    if (go) {
      if (go.follow) {
        if (go.follow.dead) stopPath()
        else if (dst(G, go.follow) <= go.range) {
          let s = queueSpell
          stopPath()
          if (s != null) skill(s)
        } else if (!path.length || dst(path[path.length - 1], go.follow) > 88) path = route(G, go.follow)
      } else if (dst(G, go) < nearOf(go, 174, 84)) {
        let obj = go
        stopPath()
        interact(obj)
        return
      }
    }
    while (path.length && dst(G, path[0]) < 0.01) path.shift()
    if (path.length) {
      let p = path[0]
      a = ang(G, p)
      speed = min(amount, dst(G, p))
    }
  }
  player.walk = 0
  if (a !== undefined) {
    let moved = move(G, a, speed, 1, ax !== 0 || ay !== 0)
    if (!ax && !ay && moved < 0.002 && path.length) {
      let dest = path.at(-1)
      path = route(G, dest)
      return
    }
    if (moved < 0.002 && path.length) stopPath()
    if (moved > 0.05) {
      const stride = floor(player.step * 2)
      player.step += moved / 156
      if (stride !== floor(player.step * 2)) footsteps()
      player.walk = 1
      if (!cast && !breath) G.d = dir(a)
      if (panel === 'loot' && dst(G, panData) > 170) closePanel()
    }
  }
}
function restToggle() {
  if (gameOver || paused) return
  if (now < combatUntil || cast) return toast('Dinlenmek için çatışmadan uzaklaş.')
  rest = !rest
  stopPath()

  toast(rest ? 'Dinleniyorsun · Ayağa kalkmak için C' : 'Ayağa kalktın.')
}
function cancelTown(msg = 'Town iptal edildi.') {
  if (!townTime) return
  townTime = 0
  effects = effects.filter((e) => e.type !== 'town')
  toast(msg)
  updateHud(true)
}
function town() {
  if (townTime) return cancelTown()
  if (paused || gameOver) return
  if (!G.zone) return toast('Zaten Velmora’dasın.')
  if (G.hp < st.hp * 0.5) return toast('Town için en az %50 can gerekli.')
  townTime = now + 2.5
  rest = false
  tone('town')
  effect('town', G, '#66cbff', 2.5, 79)
}
function skill(i, fixedPoint = null) {
  if (gameOver || paused) return
  if (stunned > now) return i === 5 ? undefined : toast('Sersemledin.', 0.6)
  if (!learnable(i) || spells[i].passive) return toast('Bu yetenek henüz açık değil.')
  let s = spells[i],
    basicStrike = i === 5
  const mode = aimMode(i),
    manual = manualAim(i)
  if (mode === 'unit' && (!target || target.dead || !G.zone))
    return toast(G.zone ? 'Z veya tık ile hedef seç.' : 'Velmora güvenli bölge.', 0.85)
  if (manual && s.f && !G.zone) return toast('Velmora güvenli bölge.')
  const cursor = fixedPoint || cursorGround()
  if (manual && !fixedPoint) {
    aiming = i
    return toast('Zemine nişan al ve sol tıkla.')
  }
  if (manual && ['ground','wall'].includes(mode) && dst(G, cursor) > s.range + 8) return toast('Menzil dışında.', 0.7)
  if (!basicStrike && cd[i] <= now + 0.3 && (cast || locks > now || cd[i] > now)) {
    intention = { i, cursor, unit: mode === 'unit' ? target : null, until: now + 0.65 }
    return
  }
  if (cd[i] > now || cast || locks > now) {
    if (!basicStrike && !cast && cd[i] > now + 0.12) toast('Büyü hazırlanıyor.', 0.6)
    return
  }
  if(voltage)return
  // Alev saçarken yalnız Sıçrama ve kalkan araya girer.
  if(breath){if(i!==4&&i!==3)return;stopBreath();locks=0}
  if(i===40&&!summonReady())return
  if (G.mp < (i===36?9:s.mp)) {
    if (!basicStrike) toast('Yetersiz mana · E ile iksir kullan.')
    return
  }
  let a = (G.d * PI) / 4
  if (mode === 'unit') {
    if (dst(G, target) > s.range) {
      if (!go?.follow || !basicStrike) {
        walkTo(target, { follow: target, range: s.range - 8 })
        queueSpell = i
      }
      return
    }
    a = ang(G, target)
    if (go?.follow) stopPath()
  } else if (manual || i === 4 || mode === 'breath') {
    a = cursor && dst(G, cursor) > 2 ? ang(G, cursor) : a
  }
  if ((!s.range || mode === 'breath') && s.f && !G.zone) return toast('Velmora güvenli bölge.')
  let aim = manual
    ? castPoint(i, cursor)
    : i === 4
      ? stepAt(G, a, cursor ? clamp(dst(G, cursor), 70, spellRange(i)) : spellRange(i))
      : null
  intention = null
  if (go?.follow) stopPath()
  G.d = dir(a)
  rest = false
  cast = { i, to: manual ? aim : mode === 'breath' ? fixedPoint : target, aim, t: now, end: now + castTime(i), a }
  player.hit = now
  player.casting = i
  player.prep = castTime(i)
  player.len = player.prep + 0.19
  if(i!==36)G.mp -= s.mp
  if (s.mp&&i!==36) record(4, '−' + s.mp + ' MP', '#70ccff')
  cd[i] = now + cooldown(i)
  locks = now + (i===32?.6:max(castTime(i) + 0.13, i === 4 || i === 3 ? 0.41 : basicStrike ? 0.65 : 0.94))
  if (!basicStrike) prepSound(i)
  if(!s.cast) release(cast)
}
function release(c) {
  let { i, to: m, aim } = c,
    s = spells[i],
    from = orbAt(G.d, i === 5 ? 12 : 27)
  cast = null
  spellSound(i)
  if (i === 30) return launch(i, m, from)
  if (i === 40) {
    effect('impact', G, s.c, 0.9, 120, { i: 4 })
    burst(G, s.c, 30, 150, 50)
    summonNow()
    return
  }
  if (i === 4 || i===37) {
    let r = dst(G, aim),
      b = ang(G, aim),
      end = { x: G.x, y: G.y }
    for (let j = 8; j <= r; j += 8) {
      let p = stepAt(G, b, j)
      if (!onFloor(area(), p.x, p.y)||!walkLine(end,p)) break
      end = p
    }
    if(i===37){
      if(r>0&&r-dst(G,end)<8.001&&onFloor(null,aim.x,aim.y)&&walkLine(end,aim))end=aim
      if(dst(G,end)>0.01)launch(i,{...end,angle:b},from)
      return
    }
    stopPath()
    burst(G, s.c, 24, 134, 54)
    effect('impact', G, s.c, 0.42, 64, { i, fade: true })
    Object.assign(G, end)
    burst(G, s.c, 31, 132, 55)
    effect('impact', G, s.c, 0.55, 80, { i })
    return
  }
  if (i === 3) {
    shield = shieldSize()
    guardEnd = now + 8
    effect('impact', G, s.c, 0.69, 116, { i })
    burst(G, s.c, 26, 125, 78)
    return
  }
  if (s.range && (!m || m.dead)) return
  launch(i, m, from)
}
function hurt(m, amount, c, source = -1) {
  if (m.dead) return
  let crit = Math.random() < st.crit / 100,
    v = max(1, round(amount * (crit ? 1.52 : 1) * (100 / (100 + m.armor)) * (m.guard > now ? 0.52 : 1)))
  if (!m.active) m.specialAt = now + (m.kind === 3 ? 1.8 : 1.15)
  if (source === 5) G.mp = min(st.mp, G.mp + round(3 + st.mp * 0.02))
  record(1, m.name + '  −' + v, '#ffffff')
  m.lastEl = source >= 0 ? spells[source].el : c === colors[1] ? 1 : m.lastEl
  impactFeedback(m, source, crit, c)
  m.hp = max(0, m.hp - v)
  m.active = true
  m.hurt = now + (crit ? 0.122 : 0.085)
  combatUntil = now + 3.5
  burst(m, c, 11, 110, 36 * m.size)
  floating(m, (crit ? '✦ ' : '') + v, crit ? '#ffcd54' : '#fff0cb', creatureHeight(m) + 22, crit)
  if (!m.hp) kill(m)
}
function kill(m) {
  slay(m)
  rewardKill(m, { goods: lootFor(m) })
}
// Yaratığın ölmesi ile ödül ayrıdır: birlikte oyunda ödülü sunucu paylaştırır.
function slay(m) {
  m.dead = true
  m.died = now
  m.walk = 0
  deathFx(m)
  m.pending = null
  G.resp[m.key] = Date.now() + rebirthDelay(m)
  if (target === m) {
    target = null

    if (go?.follow) stopPath()
  }
  if (poke?.m === m) poke = null
}
function rewardKill(m, { goods = null, share = 1 }) {
  G.kills[m.kind]++
  const full = levelYield(m, G.level), qty = full && share > 0 ? max(1, round(full * share)) : 0
  const emperor = m.species === 'emperor'
  const first = m.kind === 3 ? (emperor ? !G.finalBoss : !G.done) : G.kills[m.kind] === 1
  if (m.kind === 3) {
    if (first && (emperor || !G.finalBoss)) winTime = now + 0.92
    if (emperor) G.finalBoss = true
    else G.done = true
  }
  expireLoot()
  const key = m.zone === 11 && share > 0 && keyRoll()
  if (key) {
    // Partide eşyalar çantaya gider ama anahtar yine kişinin kendi kutusunda düşer.
    dropBox(m, [{ id: 'cryptKey', n: 1 }, ...(goods || [])], keyLife)
    toast('Tapınak Anahtarı düştü! Kutudan al.', 4)
  } else if (goods) dropBox(m, goods)
  if (qty) record(8, '+' + qty + ' EXP', '#ffda4d')
  xp(qty)
  if (goods && G.kills.reduce((n, t) => t + n, 0) === 1) toast('Kutuyu açıp F ile tüm ganimeti al.', 4)
  save()
}
// Tapınak Anahtarı: her hak sahibi kendi şansını dener, anahtar onun kutusundan çıkar. %3; en geç 80 bekçide bir kesin.
const KEYRATE = 0.03, KEYSURE = 80, keyLife = 180000
function keyRoll(random = Math.random) {
  G.keyLuck = (G.keyLuck || 0) + 1
  if (random() >= KEYRATE && G.keyLuck < KEYSURE) return false
  G.keyLuck = 0
  return true
}
function dropBox(p, goods, life = lootLife) {
  const b = { id: ++G.dropId, zone: zoneAt(p.x, p.y), kind: 'box', x: p.x, y: p.y, goods, until: Date.now() + life }
  G.boxes.push(b)
  if (goods.some((g) => isPrized(g.id))) prizeFX(p, goods.reduce((a, g) => max(a, prizeGrade(g.id)), 0))
}
const prizeGrade = (id) => max(items[id].grade, id === 'trina' ? 3 : id === 'bus' ? 2 : id === 'midScroll' ? 1 : 0)
// Değerli eşya düşünce yerden ışık yükselir ve ayrı bir ses çalar.
function prizeFX(p, grade) {
  effect('prize', p, qualities[grade], 2.6, 130)
  burst(p, qualities[grade], 26, 150, 20)
  if (!playFX('jewel', 0.72, 0.55)) tone('level')
  playFX('rise', 1.25, 0.34, 0.12)
}
// Sağ tık: seçili hedefi değiştirmeden asa atışı. Tuş basılıyken sürer.
let poke = null
function pokeTick() {
  if (!poke) return
  const { m } = poke
  if (m.dead || gameOver || paused || !G.zone) return void (poke = null)
  if (cast || now < locks || cd[5] > now) return
  if (dst(G, m) > spells[5].range) {
    if (!path.length || dst(path.at(-1), m) > 88) { path = route(G, m); go = null }
    if (dst(G, m) > 1500) poke = null
    return
  }
  if (path.length && !go) stopPath()
  const keep = target
  target = m
  try { skill(5) } finally { target = keep }
  if (!poke.held) poke = null
}
// Vurulabilecekler. Düelloda yalnız rakip vurulur (ortak/duello.js).
let foes = () => monsters,
  duelFall = () => false
function hitPlayer(n, who) {
  if (gameOver) return
  rest = false
  if(buffs96.crown>now)n*=.8
  let val = max(1, round((n * 100) / (100 + st.def * 1.37)))
  if (shield > 0 && guardEnd > now) {
    // Flame'de kalkana yakından vuran yanar; aynı düşmanda saniyede bir.
    if (G.main === 1 && who && !who.dead && dst(who, G) < 225 && !(who.reflect > now)) { who.reflect = now + 1; hurt(who, powerFor(1) * 0.35, colors[1]) }
    let loss = min(shield, val)
    shield -= loss

    val -= loss
    floating(G, '−' + loss + ' kalkan', '#91dcff', 155)
    if (!val) return
  }
  record(2, '−' + val + ' HP', '#ff7169')
  G.hp = max(0, G.hp - val)
  red = 0.2
  combatUntil = now + 4
  floating(G, '−' + val, '#ff8d74', 122)
  tone('ouch')
  burst(G, '#e47845', 7, 94, 57)
  if (townTime && G.hp < st.hp * 0.5) {
    cancelTown('Canın %50 altına düştü. Town iptal edildi.')
  }
  if (G.hp <= 0) {
    if (duelFall()) return
    deathLoss()
    defeat()
  }
}
// 10. seviyeden sonra ölüm, o seviyenin EXP'sinin %2'sini götürür. Seviye düşmez, eşya düşmez.
let lostXP = 0
function deathLoss() {
  lostXP = G.level > 10 ? min(G.xp, round(need() * 0.02)) : 0
  G.xp -= lostXP
  if (lostXP) record(2, '−' + lostXP + ' EXP', '#ff7169')
}
function defeat() {
  gameOver = true
  clearMagic()

  cast = null
  townTime = 0
  due = []
  keys.clear()
  stopPath()
  player.died = now
  save()
  openPanel('death')
}
function revive() {
  gameOver = false
  G.hp = st.hp
  G.mp = st.mp
  enter(0, HOME.x, HOME.y)
}
function think(m, dt) {
  if (m.dead) {
    if (G.resp[m.key] <= Date.now() && dst(m.home, G) > 150) {
      Object.assign(m, monster(spawn[m.key], m.key))
      m.dead = false
      m.died = null
      effect('ring', m, '#ab8a5b', 0.55, 54)
    }
    return
  }
  let d = dst(G, m),
    boss = m.kind === 3
  m.walk = 0
  // Soft tether: brief excursions do not reset an engaged pack.
  const homeDist=dst(m,m.home)
  if(m.active){
    const far=d>(boss?1320:1570) || homeDist>(boss?1420:1870)
    m.outside=far?m.outside+dt:0
    if(!G.zone || m.outside>=(boss?2.5:4) || homeDist>2270 || d>2400){
      m.active=false
      m.guard=m.fire=m.chill=m.freeze=m.stun=m.slow=m.resistUntil=m.outside=0
      m.pending=m.detour=null;m.root=0;m.slows=[]
      m.wander=m.home
      m.recoverAt=now+(boss?2:3.5)
      m.roam=now+9
    }
  }
  if(!m.active && m.hp<m.maxhp && now>=m.recoverAt)
    m.hp=min(m.maxhp,m.hp+dt*m.maxhp*(boss?.085:.055))
  if(!m.active && d>1700){
    if(homeDist>180){m.x=m.home.x;m.y=m.home.y}
    return
  }
  if (m.active && m.tick<=m.fire && m.fire>0 && now >= m.tick) {
    m.tick += 1
    hurt(m, m.burn, colors[1])
    if (m.dead) return
  }
  if (m.stun > now || m.freeze > now || gameOver) return
  if (m.pending) {
    let p = m.pending
    if (now >= p.end) {
      m.pending = null
      m.hit = now
      m.len = 0.37
      if (p.heavy) resolveSpecial(m, p)
      else if (d < m.reach + 41) {
        hitPlayer(m.attack * (1 + m.phase * 0.12) * (raging(m) ? 1.35 : 1), m)
        wound(m)
      }
    }
    return
  }

  if (m.active) combatUntil = max(combatUntil, now + 0.7)
  if (tactic(m, d)) return
  if (m.active && d <= m.reach && m.cool < now) {
    m.d = dir(ang(m, G))
    m.swings++
    const gait = artIndex[m.species].gait
    let duration = gait === 'heavy' ? 0.46 : gait === 'blade' ? 0.36 : 0.31
    m.pending = { x: m.x, y: m.y, radius: 248, heavy: false, duration, end: now + duration }
    m.cool = now + (boss ? 1.63 : rhythms[gait]) * (raging(m) ? 0.62 : 1) + rnd(-0.08, 0.22)
    if (m.swings % 3 === 1) creatureFX(m, 'snarl')
    return
  }
  if (now - m.hit < 0.22) return
  if (!m.active && homeDist>155) m.wander=m.home
  else if (!m.active && m.roam < now) {
    let p = stepAt(m.home, rnd(0, T), rnd(44, 121))
    m.wander = onFloor(area(), p.x, p.y) && zoneAt(p.x, p.y) === m.zone ? p : m.home
    m.roam = now + rnd(2.5, 5.3)
  }
  let goal = m.active ? G : m.wander
  if (!(m.root>now) && goal && dst(m, goal) > (m.active ? m.reach * 0.88 : 9)) {
    let a = ang(m, goal)
    if (!walkLine(m, goal) && (!m.detour || dst(m, m.detour) < 20 || now > m.repath)) {
      m.detour = route(m, goal)[0]
      m.repath = now + 0.36
    }
    if (m.detour && now < m.repath && dst(m, m.detour) > 12) a = ang(m, m.detour)
    let step = move(m, a, (m.active ? m.speed : homeDist>155?m.speed*1.22:44) * enemyRate(m) * (raging(m) && m.active ? 1.25 : 1), dt)
    m.d = dir(a)
    m.walk = step > 0.01
    m.step += step / (130 * m.size)
  }
  if (d > 1150) return
  for (let q of monsters)
    if (q !== m && !q.dead && dst(m, q) < 82 * (q.size + m.size) * 0.5) move(m, ang(q, m), 60, dt)
  if(!m.active && zoneAt(m.x,m.y)!==m.zone)m.wander=m.home
}
function simulate(dt) {
  if (paused) return
  now += dt
  if(buffs96.eye>now)for(const s of spells)if(s&&s.i!==5&&cd[s.i]>now)cd[s.i]-=dt*.2
  fade = max(0, fade - dt)
  red = max(0, red - dt)
  G.clock = (G.clock + dt) % 5400
  if (!gameOver) {
    if (keys.size) poke = null
    pokeTick()
    walk(dt)
    if (branchAt && now >= branchAt && now > combatUntil && !panel) { branchAt = 0; if (!G.main) openPanel('branch') }
    followDistrict()

    if (target && dst(G, target) > 1570) {
      target = null

      if (go?.follow) stopPath()
    }
    if (townTime && now >= townTime) {
      enter(0, HOME.x, HOME.y)
      effect('ring', G, '#9efeff', 0.8, 115)
    }
    if (cast && cast.end <= now) release(cast)
    if (intention && intention.until < now) intention = null
    if (intention && !cast && now >= locks && now >= cd[intention.i]) {
      const { i, cursor, unit } = intention
      intention = null
      if (!unit || unit === target) skill(i, aimMode(i) === 'breath' ? null : cursor)
    }

    while (due.some((p) => p.at <= now)) {
      let i = due.findIndex((p) => p.at <= now)
      due.splice(i, 1)[0].run()
    }
    breathStep(dt)
    for (let m of monsters) think(m, dt)
    if (venom && now >= venom.next) {
      const v = venom
      v.next++
      hitPlayer(v.source.attack * 0.23, v.source)
      if (--v.ticks <= 0) venom = null
    }
    if (now <= combatUntil && G.hp > 0)
      G.mp = min(st.mp, G.mp + dt * (st.regen))
    if (now > combatUntil && G.hp > 0) {
      G.hp = min(st.hp, G.hp + dt * st.hp * (rest ? 0.069 : 0.002))
      G.mp = min(st.mp, G.mp + dt * st.mp * (rest ? 0.084 : 0.0035) * (1 + (G.base[3]-70+st.int)*0.006))
    }
    if (winTime && now >= winTime && !panel) {
      winTime = 0
      openPanel('won')
    }
  }
  sparks = sparks.filter((p) => p.end > now)
  for (let p of sparks) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += p.grav * dt
  }
  floats = floats.filter((p) => p.end > now)
  effects = effects.filter((p) => p.t + p.life > now)
  if (now > trap) {
    trap = now + 1
    expireLoot()
    if (G.hp > 0) save()
  }
}

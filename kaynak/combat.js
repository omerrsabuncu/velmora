// v0.9.6. All encounters are fixed to the creature's level, never the player's loadout.
const roles = {
  weak: ['rat', 'moth', 'bat', 'leech', 'imp'],
  heavy: ['boar', 'bear', 'scarab', 'cap', 'gargoyle', 'frost', 'axe'],
}
function profile(r) {
  const l = r.level,
    boss = bestiary[r.species][1] === 3
  const tier = boss
    ? 'boss'
    : r.species === 'wyrm'
      ? 'wyrm'
    : r.species === 'warden' || r.species === 'fury'
      ? 'guard'
    : r.elite
      ? 'elite'
      : roles.weak.includes(r.species)
        ? 'weak'
        : roles.heavy.includes(r.species)
          ? 'heavy'
          : 'normal'
  const budget = 26 + 5.2*l + .009*l*l
  const factor = l<5?[0,3.9,5.1,6.3,7.5][l]:9.55+.49*l
  const mult = { weak: .76, normal: 1, heavy: 1.33, elite: 2.65, guard: 1.9, wyrm: 11, boss: r.species === 'alpha' ? 6.6 : 14 }[
    tier
  ]
  const armor = { weak: 0, normal: 3, heavy: 8, elite: 10, guard: 9, wyrm: 12, boss: 12 }[tier] + l * 0.33
  const attack = (10 + 2.34 * l) * { weak: 0.84, normal: 1, heavy: 1.18, elite: 1.32, guard: 1, wyrm: 1.42, boss: 1.32 }[tier]
  return {
    tier,
    armor,
    attack,
    maxhp: round(budget * factor * mult * (l<5?1:l<=19?1.045:max(.875,1.045-(l-19)*.02125))),
    resistUntil: 0,
    controlHits: 0,
    specialAt: 0,
    guard: 0,
    phase: 0,
    castCount: 0,
  }
}
function rebirthDelay(m) {
  return (
    1000 *
    (m.kind === 3 ? (m.species === 'alpha' ? 180 : 480) : m.species === 'wyrm' ? 240 : m.elite ? 480 : m.pack ? 20 : 13 + 0.54 * m.level)
  )
}
// Direct shots, free-aim projectiles, placed effects, or centered abilities.
const aimMode=i=>spells[i].mode
const manualAim=i=>['line','ground','cone','wall','blink'].includes(aimMode(i))
const aimTitle=i=>({line:'Çizgi',ground:'Zemin',blink:'Nokta',unit:'Hedef',self:'Kendin',cone:'Koni',wall:'Duvar'})[aimMode(i)]
let aiming = null,
  webUntil = 0,
  venom = null,
  stunned = 0 // oyuncu sersemledi
function cursorGround() {
  if (!lastMouse) return null
  return worldPoint(lastMouse.x, lastMouse.y)
}
function castPoint(i, p) {
  const d = dst(G, p),
    mode = aimMode(i),
    r = spellRange(i)
  const a = d > 2 ? ang(G, p) : (G.d * PI) / 4
  const dest = stepAt(G, a, mode === 'line'||mode==='cone' ? r : min(d, r))
  return { ...dest, size: 0, angle: a }
}
function arm(i) {
  if (!manualAim(i)) {
    aiming = null
    return skill(i)
  }
  if (!learnable(i) || gameOver || paused) return
  aiming = aiming === i ? null : i
  if (aiming !== null) toast('Sol tık • Atış     Sağ tık • İptal', 1.4)
}
function aimingGuide() {
  const i = aiming ?? cast?.i
  if (i == null || !manualAim(i)) return
  const cursor = cursorGround()
  const ground = ['ground','wall'].includes(aimMode(i))
  const p = aiming !== null ? cursor && (ground ? cursor : castPoint(i, cursor)) : cast.to
  if (!p) return
  const s = spells[i],
    c = ground && aiming !== null && dst(G, p) > spellRange(i) ? '#ff4d3d' : s.c
  ctx.save()
  if (aiming !== null) ellipse(G.x, G.y, s.range, s.range * ratio, c + '77', false, 1.6)
  if(s.mode==='cone'){
    const a=ang(G,p)
    ctx.beginPath();ctx.moveTo(G.x,G.y);ctx.ellipse(G.x,G.y,s.range,s.range*ratio,0,a-.51,a+.51)
    ctx.closePath();ctx.fillStyle=c+'34';ctx.fill();ctx.strokeStyle=c;ctx.stroke()
  }else if(s.mode==='wall'){
    const a=ang(G,p),q=stepAt(p,a-PI/2,195),r=stepAt(p,a+PI/2,195)
    line(q.x,q.y,r.x,r.y,c+'66',48);line(q.x,q.y,r.x,r.y,c,3)
  }else if (s.rad) {
    ellipse(p.x, p.y, s.rad, s.rad * ratio, c + '20', true)
    ellipse(p.x, p.y, s.rad, s.rad * ratio, c + 'ce', false, 2.5)
    ellipse(p.x, p.y, 9, 6, c, true)
  } else {
    line(G.x, G.y, p.x, p.y, c + '48', 30)
    line(G.x, G.y, p.x, p.y, c, 2)
    ellipse(p.x, p.y, 12, 8, c, false, 2)
  }
  ctx.restore()
}
function incapacitate(q, key, duration) {
  if (q.resistUntil <= now) q.controlHits = 0
  const factor = (q.kind === 3 ? 0.22 : q.elite ? 0.62 : 1) * [1, 0.55, 0.28, 0.12][min(3, q.controlHits++)]
  q.resistUntil = now + 6
  q[key] = max(q[key]||0, now + duration * factor)
  if (key!=='root' && (q.kind !== 3 || !q.pending?.heavy)) q.pending = null
}
// Different silhouettes have different tells. Only damaged creatures can start a move.
const patterns = {
  wolf: 'leap',
  stag: 'rush',
  crab: 'guard',
  boar: 'rush',
  straw: 'guard',
  rat: 'leap',
  spider: 'web',
  moth: 'bolt',
  mantis: 'leap',
  bat: 'leap',
  gnoll: 'guard',
  bear: 'slam',
  alpha: 'slam',
  scarab: 'guard',
  cobra: 'poison',
  vulture: 'leap',
  frog: 'leap',
  leech: 'drain',
  cap: 'poison',
  skeleton: 'guard',
  gargoyle: 'leap',
  ghost: 'phase',
  frost: 'ice',
  owl: 'bolt',
  ram: 'rush',
  scorpion: 'poison',
  salamander: 'flame',
  imp: 'phase',
  axe: 'slam',
  lancer: 'rush',
  eye: 'bolt',
  emperor: 'flame',
  warden: 'stomp',
  fury: 'stomp',
  wyrm: 'flame',
}
// Öfkeli Bekçi canı azalınca hızlanır ve daha sert vurur. Durum candan hesaplanır, her ekranda aynıdır.
const raging = (m) => m.species === 'fury' && !m.dead && m.hp < m.maxhp * 0.35
// Bekçinin her üçüncü vuruşu kanatır, ejderin ısırığı zehirler.
function wound(m) {
  if (gameOver) return
  if (m.species === 'wyrm') venom = { source: m, next: now + 1, ticks: 3 }
  else if ((m.species === 'warden' || m.species === 'fury') && m.swings % 3 === 0) venom = { source: m, next: now + 1, ticks: 4, kan: true }
}
function tactic(m, d) {
  if (!m.active || m.root>now || m.cool > now || m.specialAt > now || m.pending) return false
  let type = patterns[m.species]
  const boss = m.kind === 3
  if (boss) {
    m.phase = m.hp / m.maxhp < 0.28 ? 2 : m.hp / m.maxhp < 0.62 ? 1 : 0
    if (m.species === 'emperor')
      type = [
        ['flame', 'slam'],
        ['rush', 'flame', 'web'],
        ['flame', 'leap', 'ice'],
      ][m.phase][m.castCount % (m.phase ? 3 : 2)]
    else type = m.castCount % 2 ? 'leap' : 'slam'
  }
  // Zincirli Bekçi uzaktakinin üstüne koşar, yakındakini yere vurup sersemletir.
  if (m.species === 'warden' && d > 170) type = 'rush'
  if (m.species === 'wyrm' && m.castCount % 3 === 2) type = 'slam'
  if (type === 'guard') {
    if (d > 360) return false
    m.guard = now + 1.65
    m.specialAt = now + 8
    effect('ring', m, '#e8cb87', 1.65, 74)
    return false
  }
  if (type === 'phase') {
    const q = stepAt(G, ang(G, m) + PI * 0.72, 142)
    if (d < 210 || d > 590 || !onFloor(null, q.x, q.y) || !walkLine(G, q)) return false
    burst(m, '#aab6ff', 19, 88, 43)
    m.x = q.x
    m.y = q.y
    m.detour = null
    burst(m, '#aab6ff', 19, 88, 43)
    m.specialAt = now + 8
    return true
  }
  const rush = type === 'rush' || type === 'leap',
    slam = type === 'slam' || type === 'stomp'
  if (d > (slam ? (boss ? 340 : 198) : rush ? 445 : 536) || (rush && d < 155)) return false
  const p = slam ? m : G
  const radius = (slam ? 204 : type === 'leap' ? 92 : type === 'bolt' ? 102 : 141) * (boss ? 1.32 : m.species === 'wyrm' ? 1.25 : 1)
  const duration = (boss ? 1.22 : rush ? 0.68 : 0.91) - m.phase * 0.1
  m.pending = { x: p.x, y: p.y, radius, heavy: true, duration, end: now + duration, type }
  m.castCount++
  m.cool = now + duration + 0.75
  m.specialAt = now + (boss ? 4.8 - m.phase * 0.64 : m.elite ? 4.7 : m.tier === 'guard' ? 6 : 7.6)
  m.d = dir(ang(m, p === m ? G : p))
  if (boss) tone('warn')
  return true
}
function resolveSpecial(m, p) {
  const chill = ['web', 'ice'].includes(p.type),
    poison = p.type === 'poison'
  const c = chill ? '#96deff' : poison ? '#a9db58' : '#ff8739'
  if (['leap', 'rush'].includes(p.type)) {
    const a = ang(m, p),
      d = dst(m, p)
    for (let step = 0; step < d - 35; step += 14) if (move(m, a, 14, 1, false) < 1) break
    if (dst(m, p) > p.radius) return
  }
  effect('quake', p, c, 0.48, p.radius)
  burst(p, c, 17, 180, 29)
  if (dst(G, p) > p.radius) return
  hitPlayer(m.attack * (m.kind === 3 ? 2 : m.species === 'wyrm' ? 1.9 : raging(m) ? 1.8 : chill || poison ? 0.82 : 1.42), m)
  if (chill) webUntil = now + (p.type === 'web' ? 2.2 : 1.6)
  if (p.type === 'stomp' && !gameOver && now > stunned + 3.5) { // art arda sersemletme yok
    stunned = now + 1.1
    stopPath()
    floating(G, 'Sersemledin', '#ffe27a', 150)
  }
  if (poison) venom = { source: m, next: now + 1, ticks: 3 }
  if (p.type === 'drain') m.hp = min(m.maxhp, m.hp + m.attack * 1.45)
}

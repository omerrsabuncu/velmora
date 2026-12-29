// Deneme düellosu. Rakip, hedef alınabilen bir "yaratık" gibi davranır; vuruşu karşı taraf kendi savunmasıyla hesaplar.
// Kimse ölmez, EXP ve eşya kaybetmez. Başlangıç, süre, alan ve sonuç sunucudadır.
const DUELHIT = 0.4 // Büyüler yaratık canına göre ayarlı; oyuncuya bu oranda işler.
let duel = null, rival = null, dazed = 0, rooted = 0, chilled = 0, chillBy = 0, duelAsked = 0
const fighting = () => duel?.step === 'dovus' && rival && !rival.dead

function askDuel(ad) {
  if (duel) return toast('Zaten bir düellodasın.')
  if (!G.zone) return toast('Düello şehir dışında yapılır. İkiniz de sur kapısından çıkın.', 3)
  if (now < combatUntil) return toast('Önce yaratıklarla savaşı bitir.')
  post({ t: 'duello', v: 'davet', ad })
}
function makeRival(p, max) {
  return {
    rival: true, species: 'oyuncu', key: -7, name: p.ad, kind: 0, elite: false, size: 1, armor: 0, active: true, dead: false, seed: p.player.seed, controlHits: 0, resistUntil: 0,
    fire: 0, freeze: 0, stun: 0, root: 0, slow: 0, slows: [], hurt: 0, guard: 0, load: 0, tick: 0, burn: 0, specialAt: 0, pending: null, maxhp: max, home: pos(0, 0),
    get x() { return p.look.x }, get y() { return p.look.y }, get level() { return p.look.level }, get zone() { return p.look.zone },
    get hp() { return max && !this.dead ? clamp(ceil((p.hp ?? 1) * this.maxhp), 1, this.maxhp) : 0 },
  }
}
function duelNews(m) {
  if (m.t === 'dvur') return struckBy(m)
  if (m.t === 'dsay') {
    if (!duel || !rival) return
    if (m.m > 0) rival.maxhp = m.m
    if (m.v > 0) { floating(rival, (m.c ? '✦ ' : '') + round(m.v), m.c ? '#ffcd54' : '#fff0cb', creatureHeight(rival) + 22, !!m.c); record(1, rival.name + '  −' + round(m.v), '#ffffff') }
    return
  }
  if (m.v === 'davet') return duelInvite(m)
  if (m.v === 'hazir') {
    if (!finite(m.x, m.y, m.r) || !peers.has(m.id)) return post({ t: 'duello', v: 'birak' })
    duel = { step: 'hazir', id: m.id, ad: String(m.ad).slice(0, 14), x: m.x, y: m.y, r: m.r, at: tick() + m.s * 1000, end: tick() + (m.s + m.sure) * 1000, hp: G.hp, mp: G.mp, said: 9 }
    if (panel) closePanel()
    target = null; poke = null; rest = false
    stopPath(); cancelTown('Düello başladı, Town iptal edildi.')
    playFX('bell', 0.8, 0.5)
  } else if (m.v === 'basla') {
    const p = duel && peers.get(duel.id)
    if (!p) return post({ t: 'duello', v: 'birak' })
    // Herkes tam canla ve hazır büyülerle başlar; dövüş bitince önceki canı geri gelir.
    clearMagic(); cast = null; due = []; intention = null; shield = 0; dazed = rooted = chilled = 0; venom = null; webUntil = 0
    cd.fill(0); locks = 0
    G.hp = st.hp; G.mp = st.mp
    rival = makeRival(p, st.hp)
    p.hp = 1
    duel.step = 'dovus'
    post({ t: 'dsay', v: 0, m: round(st.hp) })
    target = rival
    G.d = dir(ang(G, rival))
    toast('Dövüş!', 1.6)
    playFX('bell', 1.3, 0.6)
  } else if (m.v === 'bitti') finishDuel(String(m.k || ''), m.n)
}
function duelInvite(m) {
  const ad = String(m.ad).slice(0, 14), reply = (e, sessiz) => post({ t: 'duello', v: 'cevap', no: m.no, e, sessiz })
  if (isMuted(ad) || duel) return reply(0, isMuted(ad) ? 1 : 0)
  const n = sideCard('duel' + m.no, min(20, +m.s || 20)), row = node('yanrow')
  n.prepend(node('yanbas', 'Düello daveti'), node('yanad', ad + ' · Seviye ' + (m.lv | 0)), node('yanalt', 'Kimse ölmez, EXP ve eşya kaybedilmez.'))
  row.append(press('Kabul et', () => { if (now < combatUntil) return toast('Önce yaratıklarla savaşı bitir.'); reply(1); n.remove() }, 'kgo'), press('Geç', () => { reply(0); n.remove() }))
  n.append(row)
  tone('target')
}
function finishDuel(winner, why) {
  if (!duel) return
  const { ad, hp, mp, step } = duel, won = winner === NET.ad
  if (rival) rival.dead = true
  if (target === rival) target = null
  if (poke?.m === rival) poke = null
  if (step !== 'hazir') { G.hp = min(st.hp, hp); G.mp = min(st.mp, mp) }
  duel = rival = null
  dazed = rooted = chilled = 0; shield = 0; venom = null
  clearMagic(); cast = null; due = []; intention = null; stopPath()
  combatUntil = now
  const extra = why === 'alan' ? (won ? ' Rakibin alandan çıktı.' : ' Alandan çıktın.') : why === 'pes' ? (won ? ' Rakibin pes etti.' : '') : why === 'ayrildi' ? ' Rakibin oyundan ayrıldı.' : ''
  const text = !winner ? (why === 'koptu' ? 'Bağlantı koptu, düello bitti.' : 'Süre doldu, düello berabere bitti.') : won ? 'Düelloyu kazandın!' + extra : ad + ' düelloyu kazandı.' + extra
  toast(text, 4); say16(text, tones.bilgi)
  if (won) { effect('ring', G, '#ffd98a', 1.2, 130); burst(G, '#ffd98a', 40, 170, 60); tone('level') } else playFX('bell', 0.7, 0.5)
  duelBox.remove()
  save()
}

// ---- Vuruş
foes = ((_foes) => () => (duel ? (rival && !rival.dead ? [rival] : []) : _foes()))(foes)
const _tallness = creatureHeight, _hurtAll = hurt, _hitPlayer = hitPlayer, _paceRate = movementRate, _castSkill = skill, _drink = potion, _townGate = town, _simulate = simulate
creatureHeight = (m) => (m.rival ? 126 : _tallness(m))
hurt = (m, amount, c, source = -1) => {
  if (!m.rival) return _hurtAll(m, amount, c, source)
  if (!fighting() || m !== rival) return
  const crit = Math.random() < st.crit / 100
  if (source === 5) G.mp = min(st.mp, G.mp + round(3 + st.mp * 0.02))
  impactFeedback(m, source, crit, c)
  burst(m, c, 11, 110, 36)
  combatUntil = now + 3.5
  post({ t: 'dvur', v: r1(amount * (crit ? 1.52 : 1) * DUELHIT), c: crit ? 1 : 0, a: afflictions(m) })
}
function struckBy(m) {
  if (!fighting() || !finite(m.v)) return
  const had = G.hp + max(0, shield)
  hitPlayer(m.v, rival)
  if (!duel) return
  post({ t: 'dsay', v: r1(max(0, had - G.hp - max(0, shield))), c: m.c, m: round(st.hp) })
  const a = m.a
  if (!Array.isArray(a) || !fighting()) return
  const hold = (v) => clamp(v || 0, 0, 1.6), was = dazed > now || rooted > now
  const d = max(hold(a[1]), hold(a[2])), r = hold(a[3])
  if (d) dazed = max(dazed, now + d)
  if (r) rooted = max(rooted, now + r)
  if (a[5]) { chilled = now + clamp(a[5], 0, 3); chillBy = clamp(a[4], 0, 0.6) }
  if (!was && (d || r)) floating(G, a[1] ? 'Dondun!' : a[2] ? 'Sersemledin!' : 'Köklendin!', '#9fe2ff', 176)
}
hitPlayer = (n, who) => {
  // Düello sırasında yaratıklar karışamaz.
  if (duel && !who?.rival) return
  _hitPlayer(n, who)
}
duelFall = () => {
  if (!duel) return false
  G.hp = 1
  if (rival) rival.dead = true
  duel.step = 'bitti'
  post({ t: 'duello', v: 'yenildim' })
  return true
}
movementRate = () => (duel && (dazed > now || rooted > now) ? 0.0001 : _paceRate() * (duel && chilled > now ? 1 - chillBy * 0.8 : 1))
skill = (i, point = null) => {
  if (duel) {
    if (i === 40) return toast('Düelloda kullanılamaz.')
    if (dazed > now) return i === 5 ? undefined : toast('Şu an büyü yapamazsın.', 0.6)
    if (rooted > now && (i === 4 || i === 37)) return toast('Köklendin, sıçrayamazsın.', 0.8)
  }
  return _castSkill(i, point)
}
potion = (id) => (duel ? toast('Düelloda iksir içilmez.') : _drink(id))
town = () => (duel ? toast('Düelloda Town kullanılamaz.') : _townGate())
simulate = (dt) => {
  _simulate(dt)
  if (!duel) return
  if (!linked) return finishDuel('', 'koptu')
  if (fighting() && rival.fire > now && now >= rival.tick) { rival.tick = now + 1; hurt(rival, rival.burn, colors[1]) }
}

// ---- Görünüm
const _shadowsAll = castShadows, _unitAll = drawUnit, _labelsAll = drawLabels
castShadows = (list) => {
  if (duel) {
    const { x, y, r } = duel, far = dst(G, duel) > r - 90, c = far ? '#ff6a4a' : '#e9c27a'
    ellipse(x, y, r, r * ratio, '#1a0f0a88', false, 9)
    ellipse(x, y, r, r * ratio, c + 'cc', false, 3)
    ellipse(x, y, r - 14, (r - 14) * ratio, c + '44', false, 1.5)
    if (rival && !rival.dead) { ellipse(rival.x, rival.y, 60, 60 * ratio, '#4b1c13', false, 6); ellipse(rival.x, rival.y, 60, 60 * ratio, target === rival ? '#fc7354' : '#ffbf83', false, 2.4) }
  }
  _shadowsAll(list)
}
drawUnit = (o) => {
  _unitAll(o)
  if (!duel || drawnPeer) return
  const chill = (x, y, k) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(x, y - 58, 86, '#6fd0ff', k); glow(x, y - 4, 58, '#a9e8ff', k * 0.8); ctx.restore() }
  if (o === G) { if (dazed > now || rooted > now || chilled > now) chill(G.x, G.y, dazed > now || rooted > now ? 0.62 : 0.24) }
  else if (rival && o.kind === 'peer' && o.peer.id === duel.id) {
    if (rival.freeze > now || rival.root > now || rival.slow > now) chill(rival.x, rival.y, rival.freeze > now || rival.root > now ? 0.62 : 0.24)
    statusLight(rival, rival.x, rival.y, 1)
  }
}
const duelBox = node('')
duelBox.id = 'duello'
duelBox.append(node('dbas'), node('dsure'), press('Pes et', () => post({ t: 'duello', v: 'birak' }), 'kplain'))
drawLabels = () => {
  _labelsAll()
  if (!duel) return
  const left = (duel.at - tick()) / 1000
  if (duel.step === 'hazir' && left > 0) {
    const n = ceil(left)
    if (n !== duel.said) { duel.said = n; if (n < 4) tone('target') }
    if (n < 4) label(view.w / 2, view.h * 0.3, String(n), '#ffe3a6', 92 * ui, true)
  }
  if (dst(G, duel) > duel.r) label(view.w / 2, view.h * 0.3, 'Alana geri dön!', '#ff8a6a', 34 * ui, true)
}
setInterval(() => {
  if (!duel || !session) return
  if (!duelBox.isConnected) $('hud').append(duelBox)
  duelBox.children[0].textContent = NET.ad + '  ⚔  ' + duel.ad
  const s = max(0, ceil((duel.end - tick()) / 1000))
  duelBox.children[1].textContent = duel.step === 'hazir' ? 'Hazırlan…' : floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}, 200)
const duelStyle = document.createElement('style')
duelStyle.textContent = `#hud #duello{position:absolute;left:50%;top:122px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:9px 16px 11px;border:1px solid transparent;border-image:var(--k-thin) 32 fill/16px/4px round;background:linear-gradient(#110e0c,#110e0c) center/calc(100% - 8px) calc(100% - 8px) no-repeat;white-space:nowrap;z-index:40}
#duello .dbas{font:400 18px/1.2 Caps,serif;color:#f0dcae;letter-spacing:.03em}#duello .dsure{font:500 17px/1.2 Plex,serif;color:#e8a07a;min-width:44px;text-align:center}#duello .btn{min-height:32px;padding:2px 12px 5px;border:1px solid transparent;border-image:var(--k-small) 16 24 fill/8px 12px stretch;background:none;color:#dfc79c;font:500 15px/1.2 Plex,serif;cursor:pointer}#duello .btn:hover{color:#fff0d2;filter:brightness(1.2)}`
document.head.append(duelStyle)

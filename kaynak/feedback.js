const feedBits = [
  [1, '<svg viewBox="0 0 16 16"><path d="M3 13 13 3 M4 3H13V12"/></svg>', 'Verilen hasar'],
  [2, '<svg viewBox="0 0 16 16"><path d="M3 13 13 3 M12 13H3V4"/></svg>', 'Alınan hasar'],
  [4, '✧', 'Harcanan mana'],
  [8, '◆', 'Ganimet ve EXP'],
]
// 16 sohbettir: süzgeçlerden etkilenmez. Sohbet sekmesinde yalnız o görünür.
let chatTab = false
const feedShows = (bit) => bit === 16 || (!chatTab && bit & G.opts.filter)
function feedLine({ bit, s, c }) {
  let node = document.createElement('p')
  node.textContent = s
  node.style.color = c
  if (bit === 16) node.className = 'soz'
  return node
}
function renderFeed(rebuild = false) {
  const box = $('log'),
    o = G.opts
  if (!o.feed) {
    box.innerHTML = action('showFeed', '☰', '', 'Günlüğü göster')
    box.className = 'collapsed'
    return
  }
  box.className = ''
  box.style.setProperty('--fog', o.opacity / 100)
  box.style.setProperty('--rows', o.feedRows)
  if (!rebuild && $('entries')) return
  box.innerHTML =
    (window.VELMORA_NET ? '<header class="sekler">' + action('feedTab:0', 'Günlük', chatTab ? 'sek' : 'sek lit') + action('feedTab:1', 'Sohbet', chatTab ? 'sek lit' : 'sek') + '</header>' : '') +
    '<nav>' +
    feedBits
      .map(([bit, glyph, name]) => action('filterFeed:' + bit, glyph, o.filter & bit ? 'lit' : '', name))
      .join('') +
    '<span></span>' +
    action('rows:-1', '−', '', 'Küçült') +
    action('rows:1', '+', '', 'Büyüt') +
    action('showFeed', '⌄', '', 'Günlüğü gizle') +
    '</nav><section id="entries"></section>'
  const rows = $('entries')
  for (let l of logLines) if (feedShows(l.bit)) rows.append(feedLine(l))
  rows.scrollTop = rows.scrollHeight
}
function record(bit, s, c) {
  const l = { bit, s, c }
  logLines.push(l)
  const old = logLines.length > 200 ? logLines.shift() : null,
    rows = $('entries')
  if (!G.opts.feed || !rows) return
  const live = rows.scrollHeight - rows.scrollTop - rows.clientHeight < 6
  if (old && feedShows(old.bit)) rows.firstChild?.remove()
  if (feedShows(bit)) rows.append(feedLine(l))
  if (live) rows.scrollTop = rows.scrollHeight
}
function feedAction(k, i) {
  let o = G.opts
  if (k === 'feedTab') chatTab = !!i
  else if (k === 'filterFeed') o.filter ^= i
  else if (k === 'rows') o.feedRows = clamp(o.feedRows + i, 4, 13)
  else if (k === 'showFeed') o.feed = !o.feed
  else return false
  renderFeed(true)
  save()
  return true
}
function lootStack(o) {
  const before = new Set(G.bag)
  if (!put(o.id, o.n)) return false
  for (const v of G.bag) if (!before.has(v)) v.yeni = 1
  let m = items[o.id]
  record(
    8,
    o.id === 'gold' ? '+' + money(o.n) : m.name + '  × ' + o.n,
    o.id === 'gold' ? '#ffda87' : qualities[m.grade],
  )
  return true
}
let marks = [],
  pulseTime = -1
function impactFeedback(m, id, crit, c) {
  if (id < 0) return
  if (m.hp > 0) creatureFX(m, 'hurt')
  const a = ang(G, m),
    k = (crit ? 22 : id === 5 ? 8 : 14) / (m.kind === 3 ? 2 : 1)
  m.recoil = { t: now, dx: cos(a) * k, dy: sin(a) * k * 0.65 }
  if (crit || id === 5)
    effect(
      'strikeFlash',
      pos(m.x, m.y - creatureHeight(m) * 0.44),
      crit ? '#ffca65' : '#f6dbab',
      crit ? 0.31 : 0.18,
      crit ? 60 : 33,
      { a },
    )
  let el = spells[id].el
  marks.push({
    x: m.x,
    y: m.y,
    t: now,
    el,
    c,
    sz: m.size * (crit ? 1.24 : 1),
    life: [0.25, 1.55, 1.18, 0.46, 0.33][el],
    seed: m.seed,
  })
  if (marks.length > 42) marks.shift()
  if (crit) {
    burst(m, '#ffdf83', 21, 226, 44 * m.size)
    if (now - pulseTime > 0.06) tone('crit')
  }
  if (crit) pulseTime = now
}
function groundHits() {
  marks = marks.filter((m) => now < m.t + m.life)
  for (let m of marks) {
    const u = (now - m.t) / m.life,
      r = (1 - (1 - u) ** 12) * m.sz
    if (r <= 0) continue
    ctx.save()
    ctx.translate(m.x, m.y)
    ctx.scale(r, r * 0.54)
    ctx.globalAlpha = (1 - u) ** 0.74
    if (m.el === 1) ellipse(0, 0, 59, 57, '#160d07b0', true)
    ctx.globalCompositeOperation = 'lighter'
    glow(0, 0, 100, m.c, 0.51)
    if (m.el === 1) {
      for (let j = 0; j < 17; j++) {
        let a = j * 2.4 + m.seed,
          q = 38 + sin(j * 5) * 14
        glow(cos(a) * q, sin(a) * q, 7 + 3 * sin(j * 2 + u * 11), '#ff5f19', 0.88)
      }
    } else if (m.el === 2 || m.el === 3) {
      ctx.strokeStyle = m.el === 2 ? '#a4f2ff' : '#d3acff'
      ctx.lineWidth = 2
      ctx.rotate(m.seed)
      ctx.beginPath()
      for (let j = 1; j <= 8; j++) {
        ctx.rotate(0.783)
        let y = sin(j * 16 + floor(u * (m.el === 2 ? 0 : 8))) * 13
        ctx.moveTo(9, 0)
        ctx.lineTo(28, y)
        ctx.lineTo(48, -y * 0.7)
        ctx.lineTo(59 + j * 2, y)
        ctx.moveTo(28, y)
        ctx.lineTo(37, y + 15)
      }
      ctx.stroke()
    } else ellipse(0, 0, 48, 48, m.c, false, 2)
    ctx.restore()
  }
}

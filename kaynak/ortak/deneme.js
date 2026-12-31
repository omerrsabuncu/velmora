// Deneme alanı. Yalnız sunucu programındaki düğmeyle açılır (window.VELMORA_DENEME); sunucuya bağlanmaz, hiçbir şey kaydetmez.
if (window.VELMORA_DENEME) (() => {
  const S = { level: TOPLEVEL, main: 1, gear: 2, plus: 0, all: true, free: true, mana: true, tough: true, zone: 1, night: false, speed: 1, mob: 'straw', mobLevel: TOPLEVEL, count: 5, shape: 'toplu', real: false, elite: false, immortal: true, tab: 0, open: true }
  const markAt = 'Velmora:deneme:isaret', KEEP = 'kalsın', DROP = 'kalksın'
  let marks = {}, meter = null, best = {}, hovered = null, spot = null, back = null
  try { marks = JSON.parse(localStorage.getItem(markAt)) || {} } catch {}
  save = pushSave = () => {}
  partyBox = () => {}
  town = () => toast('Deneme alanında Town yok.')
  const list = spells.filter((s) => s && s.i !== 40 && s.i !== 6)
  // Kilitler açıkken bütün dallar kullanılır; pasiflerden yalnız seçili dalınki çalışır.
  const _eligible = eligible
  eligible = (i, state = G) => (S.all && spells[i] && !spells[i].passive ? true : _eligible(i, state))

  // ---- Kuklalar
  const layout = () => {
    const n = S.count, out = []
    for (let k = 0; k < n; k++) {
      if (S.shape === 'sıra') out.push([330 + k * 78, 0])
      else if (k === 0) out.push([330, 0])
      else { const a = ((k - 1) * T) / (n - 1) + 0.4, r = S.shape === 'geniş' ? 190 : 104; out.push([330 + cos(a) * r, sin(a) * r * 0.8]) }
    }
    return out
  }
  function dummies() {
    // Haritanın gerçek yaratıkları da yerindedir; yalnız kuklaların durduğu yer boş kalır.
    const world = spawn.map(monster)
    for (const m of world) if (dst(m, { x: spot.x + 330, y: spot.y }) < 430) { m.dead = true; m.died = -99; G.resp[m.key] = Infinity }
    const own = layout().map(([x, y], k) => {
      const m = monster({ species: S.mob, x: spot.x + x, y: spot.y + y, level: S.mobLevel, zone: G.zone, elite: S.elite, pack: 0 }, world.length + k)
      return Object.assign(m, { dead: false, d: 3, record: { species: S.mob, x: m.x, y: m.y, level: S.mobLevel, zone: G.zone, elite: S.elite, pack: 0 }, slows: [] })
    })
    monsters = [...world, ...own]
    target = own[0]; poke = null; effects = []; due = []
  }
  function arena() {
    const c = camps.find((v) => v.zone === S.zone && !v.elite && !v.boss)
    // Önü en açık yer: kuklaların tamamı yürünebilir zeminde kalsın.
    let top = null
    for (let r = 0; r < 1300; r += 90) for (let k = 0; k < 14; k++) {
      const p = stepAt(c, (k * T) / 14, r)
      if (zoneAt(p.x, p.y) !== S.zone || !onFloor(null, p.x, p.y)) continue
      let free = 0
      for (const x of [120, 240, 330, 430, 540, 640]) for (const y of [-130, 0, 130]) if (onFloor(null, p.x + x, p.y + y)) free++
      const shade_ = scenery.filter((o) => o.t < 60 && o.y > p.y - 120 && o.y < p.y + 420 && abs(o.x - p.x - 330) < 480).length
      const v = free * 10 - shade_ * 9 - r * 0.01
      if (!top || v > top.v) top = { ...p, v }
    }
    return top
  }
  function build() {
    const g = fresh()
    g.level = S.level; g.main = S.level >= 5 || S.all ? S.main : 0
    const n = statBudget(S.level), mind = min(45, floor(n / 2))
    g.base[3] += mind; g.base[4] += n - mind; g.points = 0
    g.opts = { ...G.opts }; g.view = G.view; g.elevation = G.elevation
    g.bag = [{ id: 'hp3', n: 99 }, { id: 'mp3', n: 99 }]; g.quickPot = ['hp3', 'mp3']
    g.worn = Array(12).fill(null)
    if (S.gear >= 0) for (const [id] of catalog) {
      const v = items[id]
      if (v.grade !== S.gear) continue
      for (const k of [v.slot, ...([7, 9].includes(v.slot) ? [v.slot + 1] : [])]) if (!g.worn[k]) { g.worn[k] = S.plus && Object.hasOwn(items, id + '~' + S.plus) ? id + '~' + S.plus : id; break }
    }
    const bar = G.bar.slice()
    g.bar = bar.some((v) => v != null && v !== 0) ? bar : (() => { const own = chapters[S.main].filter((i) => !spells[i].passive).slice(0, 8), more = [3, 0, 1, 2]; while (own.length < 8) own.push(more.shift()); return [...own, ...more, ...Array(14 - more.length).fill(null), 4] })()
    g.bar.length = 23
    for (let k = 0; k < 23; k++) g.bar[k] ??= null
    g.zone = S.zone; spot = arena(); g.x = spot.x; g.y = spot.y; g.d = 0
    G = g
    st = totals(); G.hp = st.hp; G.mp = st.mp
    createUI(); clearMagic(); cd.fill(0); locks = 0; cast = null; gameOver = false
    enter(S.zone, spot.x, spot.y)
    G.d = 0
    branchAt = 0; updateStats(); G.hp = st.hp; G.mp = st.mp
    G.clock = S.night ? 4500 : 1500
    dummies(); draw()
  }

  // ---- Savaş kuralları
  const _simulateT = simulate, _hitT = hitPlayer, _hurtT = hurt, _skillT = skill, _thinkT = think, _cool = cooldown
  let clockT = 0
  simulate = (dt) => {
    _simulateT(dt * S.speed)
    if (!G || !spot) return
    G.clock = S.night ? 4500 : 1500
    if (S.free) { cd.fill(0) }
    if (S.mana) G.mp = st.mp
    if (S.tough && G.hp < st.hp * 0.35) G.hp = st.hp
    if (back && now > back.at) { if (!cast && !voltage && !breath) { G.x = back.x; G.y = back.y; G.d = 0; back = null } }
    if (meter && !meter.done && now - meter.last > 1.6 && !effects.some((z) => z.type === 'missile')) meter.done = true
    clockT += dt
    if (clockT > 0.12) { clockT = 0; paintMeter() }
  }
  hitPlayer = (n, who) => { if (S.tough && n > G.hp) G.hp = st.hp; _hitT(n, who) }
  hurt = (m, amount, c, source = -1) => {
    if (m.dead) return
    const h = m.hp
    const keep = S.immortal && m.record // yalnız kuklalar ölümsüzdür
    if (keep) m.hp = 1e9
    _hurtT(m, amount, c, source)
    const v = (keep ? 1e9 : h) - m.hp
    if (keep) { m.hp = h - v; if (m.hp <= 0) m.hp = m.maxhp }
    count(m, v, source === -1 && hitBy != null ? hitBy : source)
  }
  think = (m, dt) => {
    if (!m.record) return _thinkT(m, dt)
    if (m.dead) {
      if (now - m.died > 2.4) { Object.assign(m, monster(m.record, m.key), { dead: false, died: null, slows: [], record: m.record, d: 3 }); effect('ring', m, '#ab8a5b', 0.5, 54) }
      return
    }
    if (S.real) return _thinkT(m, dt)
    m.walk = 0; m.active = m.active || m.hp < m.maxhp
    if (m.fire > now && now >= m.tick) { m.tick += 1; hurt(m, m.burn, colors[1]) }
  }
  skill = (i, point = null) => {
    const was = cast, t = player.hit
    _skillT(i, point)
    if ((cast && cast !== was) || (player.hit !== t && player.casting === i)) meter = { i, at: now, last: now, first: 0, total: 0, burn: 0, hits: 0, who: new Set(), done: false }
  }
  function count(m, v, source) {
    if (!meter || v <= 0) return
    if (source === -1) { meter.burn += v; return }
    if (source !== meter.i) return
    meter.total += v; meter.hits++; meter.who.add(m.key); meter.last = now; meter.first ||= now
    best[meter.i] = { total: meter.total, hits: meter.hits, who: meter.who.size, time: now - meter.at }
  }
  // Listeden kullanma: büyü doğru uzaklıktan kuklaya atılır.
  function use(i) {
    const s = spells[i]
    if (s.passive) return toast('Pasif: kendiliğinden çalışır. Dalı seçince açılır.')
    let m = target && !target.dead ? target : monsters.filter((q) => !q.dead).sort((a, b) => dst(G, a) - dst(G, b))[0]
    if (!m) return
    target = m; cast = null; locks = 0; voltage = null; if (breath) stopBreath(); lastBreath = null; cd[30] = S.free ? 0 : cd[30]; intention = null; stopPath()
    if (!back) back = { x: G.x, y: G.y }
    if (s.mode === 'self' && s.rad) { const p = stepAt(m, PI, 92); if (onFloor(null, p.x, p.y)) { G.x = p.x; G.y = p.y } }
    else if (s.range && s.mode !== 'blink' && dst(G, m) > s.range * 0.9) { const p = stepAt(m, ang(m, G), min(330, s.range * 0.8)); G.x = p.x; G.y = p.y }
    back.at = now + 2.2 + (i === 29 ? 6 : s.count > 3 ? 3.4 : 0)
    G.d = dir(ang(G, m))
    skill(i, manualAim(i) || s.mode === 'self' || s.mode === 'breath' ? pos(m.x, m.y) : null)
  }
  function put(i, k) {
    if (spells[i].passive) return
    if (!fitsSlot(i, k)) return toast('Space yuvasına yalnız hareket büyüsü konur.')
    const from = G.bar.indexOf(i)
    if (from >= 0) G.bar[from] = fitsSlot(G.bar[k], from) ? G.bar[k] : null
    G.bar[k] = i
    paintBar(); tone('equip'); toast(spells[i].n + ' → ' + hotName(k), 1.2)
  }

  // ---- Ekran
  const box = node(''), css = document.createElement('style')
  box.id = 'deneme'
  css.textContent = `#hud #deneme{position:absolute;left:10px;top:128px;width:372px;max-height:calc(100% - 140px);display:flex;flex-direction:column;z-index:70;padding:12px 14px;border:1px solid transparent;border-image:var(--k-thin) 32 fill/16px/4px round;background:linear-gradient(#110e0c,#110e0c) center/calc(100% - 8px) calc(100% - 8px) no-repeat;font:500 15px/1.3 Plex,serif;color:#d9ccb4}
#hud #deneme.kapali{width:auto}#deneme header{display:flex;align-items:center;gap:6px}#deneme header b{flex:1;font:400 19px Caps,serif;color:#dccaa6;letter-spacing:.04em}
#deneme .govde{flex:1;min-height:0;overflow:auto;margin-top:8px;padding-right:4px}#deneme .sat{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:0 0 7px}#deneme .sat>span{width:66px;color:#a99a83}
#deneme button.dg,#deneme select{min-height:30px;padding:2px 9px 4px;border:1px solid #4a392c;background:#17110d;color:#cdbb99;font:500 15px Plex,serif;cursor:pointer}#deneme button.dg:hover{color:#fff0d2}#deneme button.dg.on{background:#5b2118;border-color:#a8593a;color:#ffe9c4}#deneme select{max-width:176px}
#deneme input[type=range]{flex:1;min-width:90px;accent-color:#b4442c}#deneme output{width:26px;text-align:right;color:#f0e4cb}
#deneme h4{margin:9px 0 5px;font:400 17px Caps,serif;color:#dccaa6}#deneme .buyu{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
#deneme .buyu button{position:relative;aspect-ratio:1;padding:0;border:0;background:#0a0706;box-shadow:0 0 0 1px #4b3829;cursor:pointer}#deneme .buyu button:hover{box-shadow:0 0 0 2px #e0b469}#deneme .buyu .ico{display:block;width:100%;height:100%;border:0;border-radius:0}#deneme .buyu .pasif .ico{border-radius:50%;opacity:.7}
#deneme .buyu button.kalsin{box-shadow:0 0 0 2px #6fbf75}#deneme .buyu button.kalksin{box-shadow:0 0 0 2px #c94a35}#deneme .buyu button.kalksin .ico{filter:grayscale(1) brightness(.55)}
#deneme .olcu{margin-top:9px;padding:8px 10px;background:#080605;min-height:76px;flex:none}#deneme .olcu b{color:#ffe0a0;font-weight:600}#deneme .olcu em{font-style:normal;color:#a99a83}
#deneme table{width:100%;border-collapse:collapse;font-size:14px}#deneme td,#deneme th{padding:3px 4px;border-bottom:1px solid #2b1f18;text-align:right;font-weight:500}#deneme th{color:#a99a83}#deneme td:first-child,#deneme th:first-child{text-align:left}#deneme tr.kalksin td{color:#877a6b;text-decoration:line-through}#deneme tr.kalksin td:last-child{text-decoration:none}#deneme td:last-child{white-space:nowrap}#deneme td button{min-height:26px;padding:0 7px;border:1px solid #4a392c;background:#17110d;color:#cdbb99;cursor:pointer;font:500 14px Plex,serif}#deneme td button.on{background:#2c5230;color:#dcffdc}#deneme td button.off{background:#6b2418;color:#ffe0d2}#deneme p{margin:6px 0;color:#a99a83;font-size:14px}`
  document.head.append(css)
  for (const t of ['pointerdown', 'wheel', 'contextmenu']) box.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault() })
  const row = (name, ...kids) => { const r = node('sat'); r.append(node('', name, 'span'), ...kids); return r }
  const btn = (text, on, run) => { const b = node('dg' + (on ? ' on' : ''), text, 'button'); b.type = 'button'; b.onclick = () => { b.blur(); run() }; return b }
  const pickOne = (values, now_, run) => values.map(([v, text]) => btn(text, v === now_, () => run(v)))
  const choose = (values, now_, run) => { const s = node('', null, 'select'); for (const [v, t] of values) { const o = node('', t, 'option'); o.value = v; s.append(o) } s.value = now_; s.onchange = () => { s.blur(); run(s.value) }; return s }
  const range = (lo, hi, v, run) => { const s = node('', null, 'input'), o = node('', v, 'output'); s.type = 'range'; s.min = lo; s.max = hi; s.value = v; s.oninput = () => { o.textContent = s.value }; s.onchange = () => { s.blur(); run(+s.value) }; return [s, o] }
  const set = (k, v, full = true) => { S[k] = v; full ? build() : draw() }
  const flag = (k, text, run) => btn(text, S[k], () => { S[k] = !S[k]; run ? run() : draw() })
  const measure = node('olcu')
  const mark = (i, v) => { if (marks[i] === v) delete marks[i]; else marks[i] = v; try { localStorage.setItem(markAt, JSON.stringify(marks)) } catch {} draw() }
  const cls = (i) => (marks[i] === KEEP ? ' kalsin' : marks[i] === DROP ? ' kalksin' : '')
  function icons() {
    const out = []
    schools.forEach((name, pg) => {
      const g = node('buyu')
      for (const s of list.filter((s) => s.page === pg).sort((a, b) => a.lvl - b.lvl)) {
        const b = node((s.passive ? 'pasif' : '') + cls(s.i), null, 'button')
        b.type = 'button'; b.innerHTML = s.i === 5 ? relic('oak') : rune(s.i); b.dataset.hint = s.n + ' · Sv. ' + s.lvl + (s.passive ? ' · Pasif' : '') + '|' + s.info + (combos[s.i] ? ' Kombo: ' + combos[s.i] : '')
        b.dataset.buyu = s.i
        b.onclick = () => { b.blur(); use(s.i) }
        b.oncontextmenu = (e) => { e.preventDefault(); mark(s.i, marks[s.i] === KEEP ? DROP : marks[s.i] === DROP ? DROP : KEEP) }
        b.onpointerenter = () => { hovered = s.i }; b.onpointerleave = () => { if (hovered === s.i) hovered = null }
        g.append(b)
      }
      out.push(node('', name + (pg === S.main ? ' · seçili dal' : ''), 'h4'), g)
    })
    return out
  }
  function table() {
    const t = node('', null, 'table'), head = node('', null, 'tr')
    head.append(...['Büyü', 'Hasar', 'Hsr/mana', 'Hsr/sn', 'Karar'].map((v) => node('', v, 'th')))
    t.append(head)
    for (const s of list.filter((v) => !v.passive).sort((a, b) => a.page - b.page || a.lvl - b.lvl)) {
      const r = node(cls(s.i).trim(), null, 'tr'), hit = s.f ? damageBase(s.i) : 0, wait = max(_cool(s.i), castTime(s.i) + 0.13, 0.94), td = node('', null, 'td')
      const yes = node(marks[s.i] === KEEP ? 'on' : '', '✓', 'button'), no = node(marks[s.i] === DROP ? 'off' : '', '✕', 'button')
      yes.title = 'Kalsın'; no.title = 'Kalksın'; yes.onclick = () => mark(s.i, KEEP); no.onclick = () => mark(s.i, DROP)
      td.append(yes, ' ', no)
      r.append(node('', s.n, 'td'), node('', hit || '–', 'td'), node('', hit && s.mp ? (hit / s.mp).toFixed(1) : '–', 'td'), node('', hit ? round(hit / wait) : '–', 'td'), td)
      t.append(r)
    }
    return t
  }
  const report = () => ['Velmora büyü kararlarım', ...[[KEEP, 'KALSIN'], [DROP, 'KALKSIN']].map(([v, h]) => h + ': ' + (list.filter((s) => marks[s.i] === v).map((s) => s.n).join(', ') || '–')), 'KARARSIZ: ' + (list.filter((s) => !marks[s.i] && !s.passive).map((s) => s.n).join(', ') || '–')].join('\n')
  async function copy() {
    const text = report()
    try { await navigator.clipboard.writeText(text) } catch { const a = node('', null, 'textarea'); a.value = text; box.append(a); a.select(); document.execCommand('copy'); a.remove() }
    toast('Liste kopyalandı. Sohbete yapıştırabilirsin.', 3)
  }
  function draw() {
    if (!box.isConnected) $('hud').append(box)
    box.className = S.open ? '' : 'kapali'
    const old = box.querySelector('.govde')?.scrollTop || 0, head = node('', null, 'header'), body = node('govde')
    head.append(node('', S.open ? 'Deneme' : 'Deneme alanı', 'b'), btn(S.open ? 'Gizle' : 'Aç', false, () => { S.open = !S.open; draw() }))
    if (!S.open) return box.replaceChildren(head)
    head.insertBefore(btn('Büyüler', S.tab === 0, () => { S.tab = 0; draw() }), head.lastChild)
    head.insertBefore(btn('Ayar', S.tab === 1, () => { S.tab = 1; draw() }), head.lastChild)
    head.insertBefore(btn('Tablo', S.tab === 2, () => { S.tab = 2; draw() }), head.lastChild)
    if (S.tab === 0) {
      body.append(row('Dal', ...pickOne([[1, 'Flame'], [2, 'Glacier'], [3, 'Lightning']], S.main, (v) => { G.bar = Array(23).fill(null); set('main', v) })))
      body.append(...icons(), node('', 'Tıkla: kuklaya at. Üstündeyken 1–8 veya Space: bara koy. Sağ tık: kalsın / kalksın işareti.', 'p'))
    } else if (S.tab === 1) {
      body.append(
        node('', 'Karakter', 'h4'),
        row('Seviye', ...range(1, TOPLEVEL, S.level, (v) => { S.mobLevel = v; set('level', v) })),
        row('Ekipman', ...pickOne([[-1, 'Yok'], [0, 'Low'], [1, 'Middle'], [2, 'High']], S.gear, (v) => set('gear', v))),
        row('Artı', ...range(0, 10, S.plus, (v) => set('plus', v))),
        row('Kural', flag('all', 'Bütün büyüler açık', build), flag('free', 'Beklemesiz'), flag('mana', 'Sınırsız mana'), flag('tough', 'Ölümsüzüm')),
        node('', 'Kuklalar', 'h4'), node('', 'Buradakiler yanındaki kuklalar içindir. Haritadaki yaratıklar kendi yerlerinde; yürüyerek veya haritadan git.', 'p'),
        row('Tür', choose(habitats.flat().map(([id, name]) => [id, name]), S.mob, (v) => set('mob', v))),
        row('Seviye', ...range(1, TOPLEVEL, S.mobLevel, (v) => set('mobLevel', v))),
        row('Sayı', ...pickOne([[1, '1'], [3, '3'], [5, '5'], [8, '8']], S.count, (v) => set('count', v))),
        row('Dizilim', ...pickOne([['toplu', 'Toplu'], ['geniş', 'Dağınık'], ['sıra', 'Sıra']], S.shape, (v) => set('shape', v))),
        row('Davranış', ...pickOne([[false, 'Dursun'], [true, 'Saldırsın']], S.real, (v) => set('real', v))),
        row('', btn('Kuklalara dön', false, () => { stopPath(); target = null; enter(S.zone, spot.x, spot.y); dummies() })),
        row('Can', flag('immortal', 'Ölmesin', build), flag('elite', 'Elit', build)),
        node('', 'Görüntü', 'h4'),
        row('Yer', choose(areas.map((a, z) => [z, a.name]).slice(1), S.zone, (v) => set('zone', +v))),
        row('Zaman', ...pickOne([[false, 'Gündüz'], [true, 'Gece']], S.night, (v) => set('night', v, false))),
        row('Hız', ...pickOne([[1, 'Normal'], [0.5, 'Yarı'], [0.2, 'Çok yavaş']], S.speed, (v) => set('speed', v, false))),
      )
    } else {
      const n = (v) => list.filter((s) => marks[s.i] === v && !s.passive).length
      body.append(node('', n(KEEP) + ' kalsın, ' + n(DROP) + ' kalksın. Hasar, şu anki seviye ve ekipmana göre tek hedefe, kritiksiz ve zırhsızdır.', 'p'), row('', btn('Listeyi kopyala', false, copy), btn('İşaretleri sil', false, () => { marks = {}; try { localStorage.removeItem(markAt) } catch {} draw() })), table())
    }
    box.replaceChildren(head, body, ...(S.tab === 2 ? [] : [measure]))
    body.scrollTop = old
    paintMeter()
  }
  function paintMeter() {
    if (!measure.isConnected) return
    if (!meter) { setHTML(measure, '<em>Bir büyü kullan: verdiği hasar burada görünür.</em>'); return }
    const s = spells[meter.i], sec = max(0.1, (meter.last || now) - meter.at)
    setHTML(measure, '<b>' + s.n + '</b> <em>· ' + s.mp + ' mana · ' + _cool(s.i) + ' sn bekleme</em><br>Toplam hasar <b>' + round(meter.total) + '</b>' + (meter.burn ? ' <em>+ ' + round(meter.burn) + ' yanma</em>' : '') + '<br><em>' + meter.hits + ' vuruş · ' + meter.who.size + ' hedef · ' + (meter.total ? sec.toFixed(1) + ' sn sürdü' : s.f ? 'isabet bekleniyor' : 'hasar vermez') + '</em>')
  }
  window.addEventListener('keydown', (e) => {
    if (hovered == null || !session) return
    const k = hotSlot(e)
    if (k < 0) return
    e.preventDefault(); e.stopImmediatePropagation()
    if (!e.repeat) put(hovered, k)
  }, true)
  const wait = setInterval(() => {
    if (session !== 1 || !G) return
    clearInterval(wait)
    G.opts.barLock = false
    G.bar = Array(23).fill(null)
    build()
    document.title = 'Velmora · Deneme alanı'
  }, 120)
  setInterval(() => { if (spot && !box.isConnected) draw() }, 700)
  window.DENEME = { S, use, build, best, get meter() { return meter }, report }
})()

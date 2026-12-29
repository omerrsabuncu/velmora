// Both copies of the hotbar use the same slot index. Moving a shortcut never spends a skill point.
let dragging = null,
  consumeClick = false,
  ctrlHeld = false,
  tipPos = null
function barIndex(el) {
  const b = el?.closest('.tile')
  if (!b) return -1
  return b.dataset.slot != null ? +b.dataset.slot : -1
}
// Taşınan yığının bırakılabileceği yer. Başka her yer işlemi iptal eder.
function stackTarget(d, dest) {
  if (!dest) return null
  const cell = dest.closest('[data-list] [data-cell]')
  if (cell) return cell
  if (panel === 'forge') return dest.closest('[data-forge]')
  if (panel !== 'bag') return null
  const pot = dest.closest('#action .tile')
  return dest.closest('[data-bin]') || (isPot(d.stack.id) && pot?.dataset.act === items[d.stack.id].kind ? pot : null)
}
function abortDrag(cancel = false) {
  if (!dragging) return
  if (cancel && dragging.ghost) {
    consumeClick = true
    setTimeout(() => {
      consumeClick = false
    }, 400)
  }
  dragging.ghost?.remove()
  dragging.node.classList.remove('moving')
  dragging.over?.classList.remove('dropHere')
  dragging = null
}
document.addEventListener(
  'pointerdown',
  (e) => {
    consumeClick = false
    if (
      e.button !== 0 ||
      dragging ||
      tradeChoice ||
      forging ||
      gameOver ||
      !session ||
      e.target.closest('.veil') ||
      $('panels').querySelector('.veil')
    )
      return
    const n = e.target.closest(
      '.spellCard[data-rune],.bindings .tile,#bar .tile,[data-list] button[data-cell]',
    )
    if (!n) return
    const from = barIndex(n),
      list = n.closest('[data-list]')?.dataset.list,
      stack = list && seat(G[list], list === 'bank' ? 48 : 28)[+n.dataset.cell],
      id = from >= 0 ? G.bar[from] : n.hasAttribute('data-rune') ? +n.dataset.rune : null
    if (list ? !stack : id == null) return
    if (from >= 0 && G.opts.barLock !== false) return // kilitli bar: tıklamak çalışır, sürüklemek çalışmaz
    dragging = { node: n, from, list, stack, id, x: e.clientX, y: e.clientY, p: e.pointerId }
  },
  true,
)
document.addEventListener(
  'pointermove',
  (e) => {
    const d = dragging
    if (!d || e.pointerId !== d.p) return
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
      $('tip').hidden = true
      tipPos = null
      d.node.classList.add('moving')
      d.node.setPointerCapture?.(d.p)
      d.ghost = document.createElement('div')
      d.ghost.className = 'heldIcon'
      d.ghost.innerHTML = d.stack ? relic(d.stack.id) + plusBadge(d.stack.id) : rune(learnable(d.id) ? d.id : 5)
      $('hud').append(d.ghost)
    }
    const dest = document.elementFromPoint(e.clientX, e.clientY)
    d.ghost.style.left = e.clientX / ui + 'px'
    d.ghost.style.top = e.clientY / ui + 'px'
    d.over?.classList.remove('dropHere')
    d.over = d.stack ? stackTarget(d, dest) : barIndex(dest) >= 0 ? dest.closest('.tile') : null
    d.over?.classList.add('dropHere')
  },
  true,
)
document.addEventListener(
  'pointerup',
  (e) => {
    let d = dragging
    if (!d || e.pointerId !== d.p) return
    abortDrag()
    if (!d.ghost) {
      if (d.bound) { consumeClick = true; setTimeout(() => { consumeClick = false }, 0) }
      return
    }
    consumeClick = true
    setTimeout(() => {
      consumeClick = false
    }, 0)
    const dest = document.elementFromPoint(e.clientX, e.clientY),
      to = barIndex(dest)
    if (!dest) return
    if (d.stack) {
      const hit = stackTarget(d, dest), from = G[d.list]
      if (!hit || !from.includes(d.stack)) return
      if (hit.dataset.bin != null) beginTrade('trash', from.indexOf(d.stack))
      else if (hit.dataset.forge) forgeDrop(d.stack, hit.dataset.forge)
      else if (hit.dataset.cell) {
        if (!moveStack(from, d.stack, G[hit.closest('[data-list]').dataset.list], +hit.dataset.cell)) return
        focusSlot = vaultPick = null
        tone('equip')
        save()
        refreshPanel()
      } else assignPotion(d.stack.id)
      return
    }
    if (d.from < 0) {
      if (to >= 0) {
        chosen = d.id
        bindKey(to, d.id)
      }
      return
    }
    if (to === d.from || G.bar[d.from] !== d.id) return
    if (to >= 0) moveBinding(d.from, to)
    else {
      if (dest.closest('button,input,select,#progress,#log,.veil')) return
      G.bar[d.from] = null
      if (!G.dismissed.includes(d.id)) G.dismissed.push(d.id)
    }
    paintBar()
    if (panel === 'skills') skillWindow()
    barStatus()
    save()
    tone('equip')
  },
  true,
)
document.addEventListener('pointercancel', abortDrag)
document.addEventListener('keyup', (e) => {
  if (e.key === 'Control') {
    ctrlHeld = e.ctrlKey
    redrawTip()
  }
})
function redrawTip() {
  if (tipPos && !$('tip').hidden)
    tipAt({
      ...tipPos,
      target: document.elementFromPoint(tipPos.clientX, tipPos.clientY) || document.body,
    })
}

// Scale panels independently of the world camera and the edge HUD.
function syncScale() {
  const w = innerWidth,
    h = innerHeight,
    base = Math.min(w / 1230, h / 735, 1.25)
  ui = min((base * sizeUnit.hud * G.opts.hud) / 100, w / 1170)
  const p = min((base * sizeUnit.panes * G.opts.panes) / 118, w / 1170, h / 680)
  const style = $('hud').style
  Object.assign(style, { width: w / ui + 'px', height: h / ui + 'px', transform: 'scale(' + ui + ')' })
  style.setProperty('--eastRatio',min(w/1730,h/920,1.05)/ui)
  style.setProperty('--panelRatio', p / ui)
  style.setProperty('--panelHeight', (h * 0.955) / p + 'px')
  style.setProperty('--feedMax', max(86, h / ui - 343) + 'px')
  const foot = 134 * ui
  style.setProperty('--bookRatio', min(p, (h - foot - 123 * ui) / 653) / ui)
  style.setProperty('--bookFoot', foot / ui + 'px')
  style.setProperty('--text', (sizeUnit.text * G.opts.text) / 100)
  applyLayout()
}
function bonusArt(k) {
  return {
    atk: rune(2),
    hp: '<svg class="gem" viewBox="0 0 24 24"><path fill="#89171c" stroke="#e6a779" d="M12 21C6 16 1 13 1 7A6 6 0 0 1 12 5 6 6 0 0 1 23 7Q23 13 12 21Z"/><path fill="#ee5740" d="M4 11L3 6 7 3 12 7 19 4 20 10 12 17Z"/><path fill="#ffb58a" d="M4 9L5 5 8 5Z"/></svg>',
    mp: '<svg class="gem" viewBox="0 0 24 24"><path fill="#18377b" stroke="#9edfff" d="M12 1 20 8 17 19 12 23 7 19 4 8Z"/><path fill="#238ae3" d="M12 2 16 9 12 22 8 9Z"/><path fill="#92e6ff" d="M5 8 12 2 8 10 12 20Z"/><path fill="#438eef" d="M12 2 19 8 16 9Z"/></svg>',
    int:rune(3),power:rune(21),ice:rune(14),flame:rune(7),electric:rune(22),
    speed: atlasIcon(10), def: atlasIcon(6),
    crit: rune(1),
  }[k]
}
function reqLine(v){
  if(v.slot<0)return ''
  const tag=(label,need,have)=>'<span class="'+(need>have?'worse':'satisfied')+'">'+label+' '+need+'</span>'
  const n=v.level?tag('Sv.',v.level,G.level):''
  const pairs=v.req.map(([a,b])=>tag('INT',a,G.base[3])+' '+tag('MP',b,G.base[4])).join(' <i>veya</i> ')
  return n||pairs?'<div class="reqs">'+n+' '+pairs+'</div>':''
}
function bonusRows(id, compareId) {
  let item = items[id],
    prior = items[compareId]?.bonus || {}
  if (item.slot < 0) return '<div class="flavor">' + item.desc + '</div>'
  return Object.keys(bonusLabels)
    .filter((k) => item.bonus[k] || prior[k])
    .map((k) => {
      const n = item.bonus[k] || 0,
        d = n - (prior[k] || 0),
        unit = k === 'speed' || k === 'crit' ? '%' : ''
      let delta = compareId
        ? d === 0
          ? '<small>＝</small>'
          : `<strong class="${d > 0 ? 'better' : 'worse'}">${d > 0 ? '▲' : '▼'} ${+abs(d).toFixed(2)}${unit}</strong>`
        : ''
      return `<div class="prop">${bonusArt(k)}<span>${bonusLabels[k]}</span><b>${n ? '+' + n + unit : '—'}</b>${delta}</div>`
    })
    .join('')
}
function gearTip(id, worn = false, locked = false) {
  const v = items[id],
    k = v.slot,
    wearable = k >= 0,
    can = wearable && !worn,
    slots = k === 7 || k === 9 ? [k, k + 1] : [k],
    check = ctrlHeld && can
  const names = ['Sol', 'Sağ']
  function card(x, title, compareId) {
    let item = items[x]
    const on = /Kuşanıldı$/.test(title)
    return `<section class="tooltipCard ${on ? 'uzerinde' : check ? 'secilen' : ''}"><header>${on ? title.replace('Kuşanıldı', 'Üzerinde') : title}</header>${relic(x)}<h3 style="color:${qualities[item.grade]}">${item.name}</h3><small>${kindLine(x)}</small>${bonusRows(x, compareId)}${reqLine(item)}${panel === 'shop' && title === 'Çantada' ? '<footer class="money">Satış  ·  ' + money(priceFor(x)) + '</footer>' : ''}</section>`
  }
  let content = card(
    id,
    worn
      ? 'Kuşanıldı'
      : panel === 'shop' && tipPos?.sell
        ? 'Çantada'
        : check
          ? 'Seçilen'
          : can
            ? 'Ekipman'
            : 'Eşya',
  )
  if (check)
    content += slots
      .map((slot, j) =>
        G.worn[slot]
          ? card(G.worn[slot], (slots.length > 1 ? names[j] + '  ·  ' : '') + 'Kuşanıldı', null)
          : '',
      )
      .join('')
  const row = check
    ? slots
        .map(
          (slot, j) =>
            `<section><small>${slots.length > 1 ? names[j] + ' · ' : ''}${G.worn[slot] ? 'Kuşanırsan' : 'Boş yuva'}</small>${bonusRows(id, G.worn[slot])}</section>`,
        )
        .join('')
    : ''
  return (
    '<div class="gearPair">' +
    content +
    '</div>' +
    (row
      ? '<div class="changeRows">' + row + '</div>'
      : can
        ? '<footer>' + (locked ? 'Kilitli　·　' : '') + (panel === 'bag' ? '<kbd>Sağ tık</kbd>  Kuşan　·　' : '') + '<kbd>Ctrl</kbd>  Karşılaştır</footer>'
        : locked ? '<footer>Kilitli　·　<kbd>Alt</kbd> + tık ile aç</footer>' : '')
  )
}
function characterPanel() {
  const root = $('panels')
  root.className = 'codex character'
  root.innerHTML = heroSheet()
}

// Her pencerenin kendi boyutu ve yeri vardır. Kayıt oyundan ayrıdır; yalnız "Arayüzü Sıfırla" siler.
const layoutKey = 'Velmora:windows', layoutMin = 0.7, layoutMax = 1.5
let layout = {}, layoutReady = false, winDrag = null
try {
  for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(layoutKey)) || {}))
    if ([v?.x, v?.y, v?.s].every(Number.isFinite) && abs(v.x) <= 2 && abs(v.y) <= 2) layout[k] = { x: v.x, y: v.y, s: clamp(v.s, layoutMin, layoutMax) }
} catch {}
function saveLayout() {
  try { localStorage.setItem(layoutKey, JSON.stringify(layout)) } catch {}
}
// Açık pencereler ve kayıt adları. Bir ekranda iki pencere varsa ikisi ayrı ayrı taşınır.
function openWindows() {
  const root = $('panels')
  if (!panel || root.hidden) return []
  if (!root.classList.contains('codex')) return [[root, panel]]
  return [...root.children].filter((n) => n.matches('.kwin:not(.kcard),.tome'))
    .map((n) => [n, panel + ':' + ['karm', 'kpack', 'kstore', 'kdepot', 'khero', 'tome'].find((c) => n.classList.contains(c))])
}
// Üst öğenin bir CSS pikseli ekranda kaç piksel?
const winUnit = (n) => { const p = n.parentElement; return p.getBoundingClientRect().width / p.offsetWidth || 1 }
function placeWindow(n, s) {
  if (!s) { n.style.translate = n.style.scale = ''; return }
  const u = winUnit(n)
  let x = s.x * innerWidth, y = s.y * innerHeight
  n.style.scale = s.s
  n.style.translate = x / u + 'px ' + y / u + 'px'
  // Ekran küçülse bile pencere dışarıda kalmaz. Sığmıyorsa üst kenarı görünür kalır.
  const r = n.getBoundingClientRect()
  const dx = r.width > innerWidth - 8 ? 4 - r.left : clamp(0, 4 - r.left, innerWidth - 4 - r.right), dy = r.height > innerHeight - 8 ? 4 - r.top : clamp(0, 4 - r.top, innerHeight - 4 - r.bottom)
  if (dx || dy) n.style.translate = (x + dx) / u + 'px ' + (y + dy) / u + 'px'
  return [x + dx, y + dy]
}
const winTools = '<button data-win="-1" aria-label="Pencereyi küçült" data-hint="Pencereyi küçült">−</button><button data-win="1" aria-label="Pencereyi büyüt" data-hint="Pencereyi büyüt">+</button>'
function applyLayout() {
  if (!layoutReady) return
  const root = $('panels'), list = openWindows()
  if (root.classList.contains('codex') || root.hidden) placeWindow(root)
  for (const [n, k] of list) {
    placeWindow(n, layout[k])
    if (panel !== 'death' && !n.querySelector(':scope>.winTools')) {
      const t = document.createElement('div')
      t.className = 'winTools'
      t.innerHTML = winTools
      n.append(t)
    }
  }
  // Seçili eşyanın kartı kendi penceresinin yanında durur, onunla birlikte gider.
  const card = root.querySelector('.kcard')
  if (card) {
    const base = root.querySelector(card.classList.contains('left') ? '.karm' : '.kpack'), s = layout['bag:' + (card.classList.contains('left') ? 'karm' : 'kpack')]
    card.style.translate = ''
    card.style.scale = s?.s || ''
    const b = base.getBoundingClientRect(), c = card.getBoundingClientRect(), u = winUnit(card), left = b.left - c.width - 4, right = b.right + 4
    const x = card.classList.contains('left') ? (right + c.width < innerWidth ? right : left) : left > 4 ? left : right
    card.style.translate = (clamp(x, 4, innerWidth - c.width - 4) - c.left) / u + 'px ' + (clamp(b.top, 4, max(4, innerHeight - c.height - 4)) - c.top) / u + 'px'
  }
}
function resizeWindow(key, step) {
  const hit = openWindows().find(([, k]) => k === key)
  if (!hit) return
  const n = hit[0], a = n.getBoundingClientRect(), s = layout[key] || { x: 0, y: 0, s: 1 }
  const next = clamp(round((s.s + step * 0.05) * 100) / 100, layoutMin, layoutMax)
  if (next === s.s) return
  layout[key] = { ...s, s: next }
  n.style.scale = next
  // Üst orta nokta yerinde kalır, düğmeler elinin altından kaçmaz.
  const b = n.getBoundingClientRect()
  layout[key].x += ((a.left + a.right) / 2 - (b.left + b.right) / 2) / innerWidth
  layout[key].y += (a.top - b.top) / innerHeight
  const at = placeWindow(n, layout[key])
  Object.assign(layout[key], { x: at[0] / innerWidth, y: at[1] / innerHeight })
  saveLayout()
  applyLayout()
}
function resetLayout() {
  layout = {}
  saveLayout()
  applyLayout()
}
function startLayout() {
  layoutReady = true
  const root = $('panels')
  new MutationObserver(applyLayout).observe(root, { childList: true, attributes: true, attributeFilter: ['class', 'hidden'] })
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-win]')
    if (!b) return
    e.stopPropagation()
    b.blur()
    $('tip').hidden = true
    const w = openWindows().find(([n]) => n.contains(b))
    if (w) resizeWindow(w[1], +b.dataset.win)
  })
  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || dragging || winDrag) return
    if (e.target.closest('button,input,select,label,canvas,a,.slot,.veil,.kcard,[data-act],[data-cell],[data-bin]')) return
    // Kaydırma çubuğu pencereyi taşımaz.
    for (let n = e.target; n && n !== root; n = n.parentElement)
      if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY) && e.clientX > n.getBoundingClientRect().right - 16) return
    const w = openWindows().find(([n]) => n.contains(e.target))
    if (!w) return
    const s = layout[w[1]] || { x: 0, y: 0, s: 1 }
    winDrag = { key: w[1], p: e.pointerId, x: e.clientX, y: e.clientY, from: s, moved: false }
  })
  document.addEventListener('pointermove', (e) => {
    const d = winDrag
    if (!d || e.pointerId !== d.p) return
    if (!d.moved && hypot(e.clientX - d.x, e.clientY - d.y) < 5) return
    d.moved = true
    $('tip').hidden = true
    $('hud').classList.add('movingWindow')
    const n = openWindows().find(([, k]) => k === d.key)?.[0]
    if (!n) return stopWindowDrag()
    layout[d.key] = { ...d.from, x: d.from.x + (e.clientX - d.x) / innerWidth, y: d.from.y + (e.clientY - d.y) / innerHeight }
    const at = placeWindow(n, layout[d.key])
    Object.assign(layout[d.key], { x: at[0] / innerWidth, y: at[1] / innerHeight })
    applyLayout()
  })
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, (e) => { if (winDrag?.p === e.pointerId) stopWindowDrag() })
  window.addEventListener('blur', stopWindowDrag)
}
function stopWindowDrag() {
  if (winDrag?.moved) {
    saveLayout()
    consumeClick = true
    setTimeout(() => { consumeClick = false }, 0)
  }
  winDrag = null
  $('hud').classList.remove('movingWindow')
}

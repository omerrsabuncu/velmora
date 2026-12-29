// 23 kalıcı yuva. Sıra kayıttaki G.bar sırasıdır: 1–8, Alt+1–5, Ctrl+1–5, F1–F4, Space (yalnız hareket büyüsü).
const hotGroups = [
  { from: 18, n: 4, name: '', key: (k) => 'F' + (k + 1) },
  { from: 8, n: 5, name: 'Alt', key: (k) => k + 1 },
  { from: 13, n: 5, name: 'Ctrl', key: (k) => k + 1 },
  { from: 22, n: 1, name: '', key: () => 'Space', cls: 'bosluk' },
]
const hotName = (k) => k < 8 ? '' + (k + 1) : k < 13 ? 'Alt+' + (k - 7) : k < 18 ? 'Ctrl+' + (k - 12) : k < 22 ? 'F' + (k - 17) : 'Space'
// Bir tuş birleşimi yalnız bir yuva döndürür. AltGr ve üçlü birleşimler hiçbir yuvayı çalıştırmaz.
function hotSlot(e) {
  const digit = /^(?:Digit|Numpad)([1-8])$/.exec(e.code)
  if (e.metaKey || e.getModifierState?.('AltGraph')) return -1
  if (e.code === 'Space') return e.altKey || e.ctrlKey || e.shiftKey ? -1 : 22
  if (/^F[1-4]$/.test(e.code)) return e.altKey || e.ctrlKey || e.shiftKey ? -1 : 17 + +e.code[1]
  if (!digit || (e.altKey && e.ctrlKey)) return -1
  const n = +digit[1]
  if (e.altKey) return n <= 5 ? 7 + n : -1
  if (e.ctrlKey) return n <= 5 ? 12 + n : -1
  return n - 1
}
function commitBars() {
  paintBar()
  barStatus()
  if (panel === 'skills') skillWindow()
  save()
}
function skillTile(k, label) {
  const id = G.bar[k], open = id != null && learnable(id)
  return `<button class="tile ${open ? '' : 'dim'}" data-slot="${k}" data-act="${panel === 'skills' ? 'assign:' + k : open ? (k === SPACE ? 'dash' : 'skill:' + id) : 'skills'}" data-hint="${open ? 'spell:' + id : k === SPACE ? 'Space · Hareket büyüsü yuvası|Sıçrama, Şimşek Adımı veya Buz Yürüyüşü' : hotName(k) + ' · K ile büyü ata'}">${open ? rune(id) : '<span class="ico vacancy"></span>'}<mark></mark><kbd>${label}</kbd></button>`
}
const skillTiles = () => Array.from({ length: 8 }, (_, k) => skillTile(k, k + 1)).join('')
function drawExtras() {
  $('extras').innerHTML = hotGroups
    .map((g) => `<div class="auxRow ${g.cls || ''}">${g.name ? `<em>${g.name}</em>` : ''}${Array.from({ length: g.n }, (_, k) => skillTile(g.from + k, g.key(k))).join('')}</div>`)
    .join('')
}
function moveBinding(k, l) {
  if (!fitsSlot(G.bar[k], l) || !fitsSlot(G.bar[l], k)) return toast('Space yuvasına yalnız hareket büyüsü konur.')
  const a = G.bar[k]
  G.bar[k] = G.bar[l]
  G.bar[l] = a
}
let statPick = -1,
  vaultPick = null
function quickAction(ctrl = false) {
  if (dragging || tradeChoice || confirmPage || gameOver) return
  if (panel === 'loot') return actionDo('lootAll')
  if (panel === 'character' && statPick >= 0) {
    const old = ctrlHeld
    ctrlHeld = ctrl
    actionDo('stat:' + statPick)
    ctrlHeld = old
    return
  }
  if (panel === 'bag' && focusSlot && selected()) {
    const { i, w } = focusSlot,
      v = items[selected()]
    if (w) takeOff(i)
    else if (v.slot >= 0) {
      if ([7, 9].includes(v.slot) && G.worn[v.slot] && G.worn[v.slot + 1])
        return panelNote('Sol veya sağ yuvayı seç.')
      equip(i)
    } else if (isPot(selected())) actionDo('drink:' + selected())
  } else if (panel === 'bank' && vaultPick) {
    const { key, i, object } = vaultPick
    if ((key === 'store' ? G.bag : G.bank)[i] === object) shopAction(key, '' + i, i)
  }
}
function shortcutAction(key, i) {
  if (panel === 'bank') {
    if (key === 'transfer') {
      quickAction()
      return true
    }
    if (key === 'pickstore' || key === 'pickcollect') {
      const act = key.slice(4),
        object = (act === 'store' ? G.bag : G.bank)[i]
      if (!object) return true
      if (vaultPick?.object === object) quickAction()
      else {
        vaultPick = { key: act, i, object }
        const val = $('amount')?.value
        merchant()
        if (val) $('amount').value = val
      }
      return true
    }
  }
  if (panel === 'character' && ['pickStat', 'stat'].includes(key) && i >= 0 && i < stats.length) {
    statPick = i
    if (key === 'pickStat') {
      refreshPanel()
      return true
    }
  }
  return false
}
// Tileable grain and a dry-brush mask keep edges irregular at every UI scale.
function makeMaterials() {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  let seed = 1381
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  c.width = 384
  c.height = 192
  for (const s of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < c.width; i += s)
      for (let j = 0; j < c.height; j += s) {
        g.fillStyle = rand() > 0.47 ? '#ffc387' : '#000000'
        g.globalAlpha = rand() * (s === 1 ? 0.081 : 0.029)
        g.fillRect(i, j, s, s)
      }
  }
  document.body.style.setProperty('--grain', 'url(' + c.toDataURL() + ')')
  c.width = 600
  c.height = 58
  for (let i = 0; i < 600; i++) {
    const d = 5 * (1 - Math.pow(Math.sin((Math.PI * i) / 600), 0.28))
    const gap = () => d + rand() * (2 + 3 * d) + 1.2 * Math.sin(i * 0.29) + 1.2 * Math.cos(i * 0.7)
    g.fillRect(i, gap(), 1, 56 - gap() * 1.7)
  }
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 450; i++) {
    g.globalAlpha = rand() * 0.6
    g.fillRect(rand() * 600, rand() * 57, rand() * 15 + 1, rand() * 1.5)
  }
  document.body.style.setProperty('--brush', 'url(' + c.toDataURL() + ')')
}

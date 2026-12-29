let tradeChoice = null
const priceFor=id=>items[id].slot>=0||isMatter(id)?items[id].price:floor(items[id].price*.32)
function cancelTrade() {
  tradeChoice = null
  $('deal')?.remove()
  $('tip').hidden = true
}
function beginTrade(kind, i) {
  const o = G.bag[i]
  if (!o || o.id === 'gold' || tradeChoice || panel !== (kind === 'trash' ? 'bag' : 'shop')) return
  if (items[o.id].key) return panelNote('Anahtar satılamaz ve silinemez. Depoya koyabilirsin.')
  if (o.kilit) return panelNote('Bu eşya kilitli. Alt + tıkla kilidini açabilirsin.')
  tradeChoice = { kind, i, o, n: 1 }
  tradeModal()
}
function tradeModal() {
  const { kind, o, n } = tradeChoice,
    v = items[o.id],
    sell = kind === 'sell'
  let dialog = $('deal')
  if (!dialog) {
    dialog = document.createElement('div')
    dialog.className = 'veil'
    dialog.id = 'deal'
    $('panels').append(dialog)
  }
  dialog.innerHTML = `<section role="dialog" aria-modal="true"><h3>${sell ? 'Potçuya sat' : 'Çöpe at'}</h3><div class="tradeIcon">${relic(o.id)}</div><b style="color:${qualities[v.grade]}">${v.name} × ${n}</b>
 ${o.n > 1 ? '<div class="row quantity">' + action('quantity:-1', '−') + '<b>' + n + ' / ' + o.n + '</b>' + action('quantity:1', '+') + action('quantity:0', 'Tümü') + '</div>' : ''}
 <p class="${sell ? 'money' : 'worse'}">${sell ? '+' + money(n * priceFor(o.id)) : 'Bu işlem geri alınamaz.'}</p>
 <div class="row">${action('cancelTrade', 'Vazgeç')}${action('acceptTrade', sell ? 'Sat' : 'Sil', sell ? '' : 'worse')}</div></section>`
}
function tradeAction(key, i) {
  if (!tradeChoice && panel === 'shop' && basketAction(key, i)) return true
  if (tradeChoice?.kind === 'batch') {
    if (key === 'close' || key === 'cancelTrade') cancelTrade()
    else if (key === 'acceptTrade') commitBasket()
    return true
  }
  if (!tradeChoice) {
    if (key === 'inspect' && panel === 'shop') beginTrade('sell', i)
    else return false
    return true
  }
  const d = tradeChoice,
    { o, kind, n } = d
  if (key === 'cancelTrade' || key === 'close') cancelTrade()
  if (key === 'quantity') {
    d.n = i ? clamp(n + i, 1, o.n) : o.n
    tradeModal()
  }
  if (key === 'acceptTrade') {
    cancelTrade()
    if (G.bag[d.i] !== o || n > o.n || n < 1 || panel !== (kind === 'sell' ? 'shop' : 'bag')) return true
    o.n -= n
    if (o.n === 0) G.bag.splice(d.i, 1)
    let sum = kind === 'sell' ? n * priceFor(o.id) : 0
    G.gold += sum
    focusSlot = null
    const s = items[o.id].name + ' × ' + n + (sum ? '  ·  +' + money(sum) : ' silindi')

    tone('equip')
    save()
    refreshPanel()
    panelNote(s)
  }
  return true
}

// Selection is by stack identity. Quantities are fixed at confirmation time.
let basket = null
function basketSum() {
  return [...basket].reduce((a, o) => a + o.n * priceFor(o.id), 0)
}
function basketAction(k, i) {
  if (k === 'shopTab' || k === 'multi') {
    basket = (k === 'multi' ? basket : !i) ? null : new Set()
    mode = ''
    panData = { qty: panData.qty || 1 }
    merchant()
    return true
  }
  if (!basket) return false
  if (k === 'inspect') {
    const o = G.bag[i]
    if (items[o?.id]?.key) return panelNote('Anahtar satılamaz. Depoya koyabilirsin.'), true
    if (o?.kilit) return panelNote('Bu eşya kilitli. Alt + tıkla kilidini açabilirsin.'), true
    if (o && o.id !== 'gold') {
      if (basket.has(o)) basket.delete(o)
      else basket.add(o)
      merchant()
    }
    return true
  }
  if (k === 'pickMatter') {
    for (const o of G.bag) if (isMatter(o.id) && !o.kilit) basket.add(o)
    merchant()
    return true
  }
  if (k === 'sellMany' && basket.size) {
    const stacks = Array.from(basket, (o) => ({ o, id: o.id, n: o.n })),
      sum = basketSum()
    const rare = stacks.some((v) => items[v.id].grade >= 2)
    tradeChoice = { kind: 'batch', stacks, sum }
    let dlg = document.createElement('div')
    dlg.className = 'veil'
    dlg.id = 'deal'
    dlg.innerHTML =
      '<section role="dialog" aria-modal="true"><h3>Toplu satış · ' +
      stacks.length +
      ' yuva</h3><div class="batchIcons">' +
      stacks
        .map(
          ({ id, n }) =>
            '<div title="' +
            items[id].name +
            '" style="--grade:' +
            qualities[items[id].grade] +
            '">' +
            relic(id) +
            '<small>×' +
            n +
            '</small></div>',
        )
        .join('') +
      '</div>' +
      (rare ? '<div class="worse">High Class eşya seçtin.</div>' : '') +
      '<p class="money">' +
      money(G.gold) +
      '　→　' +
      money(G.gold + sum) +
      '</p><div class="row">' +
      action('cancelTrade', 'Geri') +
      action('acceptTrade', 'Sat  ·  +' + money(sum).replace(' coin', '')) +
      '</div></section>'
    $('panels').appendChild(dlg)
    return true
  }
  if (['buy', 'pickPotion', 'qty'].includes(k)) {
    panelNote('Alışveriş için Satın al sekmesine geç.')
    return true
  }
  return false
}
function commitBasket() {
  const { stacks, sum } = tradeChoice
  cancelTrade()
  if (
    panel !== 'shop' ||
    !basket ||
    !stacks.length ||
    basket.size !== stacks.length ||
    stacks.some(
      ({ o, id, n }) => !basket.has(o) || !G.bag.includes(o) || o.id !== id || o.n !== n || n < 1,
    ) ||
    basketSum() !== sum
  ) {
    basket = null
    refreshPanel()
    panelNote('Çanta değişti. Satış iptal edildi.')
    return
  }
  G.bag = G.bag.filter((o) => !basket.has(o))
  G.gold += sum
  basket = new Set()
  focusSlot = null
  tone('coins')
  save()
  merchant()
  panelNote(stacks.length + ' yuva satıldı  ·  +' + money(sum))
}

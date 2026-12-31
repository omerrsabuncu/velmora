// Velmora genel sunucusu. Hesapları ve karakterleri saklar, oyuncuları birbirine bağlar.
// Yalnız 127.0.0.1 dinlenir; dışarıdan gelenler kopru.js üzerinden buraya ulaşır.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto')
const { promisify } = require('util')
const scrypt = promisify(crypto.scrypt)
const LIMIT = 30, NEAR = 4200

module.exports = function velmora({ kayitlar: SAVES, surum, parca, gerek = require, port: PORT = 4177, yaz = () => {}, degisti = () => {} }) {
const { WebSocketServer } = gerek('ws')
const OLD = path.join(SAVES, 'yedek')
fs.mkdirSync(OLD, { recursive: true })
const say = (s) => yaz(new Date().toTimeString().slice(0, 5) + '  ' + s)
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')
const cleanName = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
const goodName = (s) => /^[\p{L}\p{N}][\p{L}\p{N} ]{1,13}$/u.test(s)
const slug = (s) => 'oyuncu_' + s.toLocaleLowerCase('tr').replace(/[^a-z0-9]/g, (c) => '-' + c.codePointAt(0).toString(16) + '-')
const fileOf = (key) => path.join(SAVES, key + '.json')
const readSave = (key) => { try { return fs.readFileSync(fileOf(key), 'utf8') } catch { return null } }
const atomic = (file, text) => { fs.writeFileSync(file + '.tmp', text); fs.renameSync(file + '.tmp', file) }

// ---- Hesaplar. Şifre saklanmaz, yalnız tuzlanmış özeti durur.
const accountsAt = path.join(SAVES, 'hesaplar.json')
let accounts = {}
if (fs.existsSync(accountsAt)) {
  // Bozuk dosyanın üstüne asla boş liste yazılmaz.
  try { accounts = JSON.parse(fs.readFileSync(accountsAt, 'utf8')) } catch { throw Error('hesaplar.json okunamadı. yedek klasöründeki kopyayı geri koy.') }
  atomic(path.join(OLD, 'hesaplar_' + new Date().toISOString().slice(0, 10) + '.json'), JSON.stringify(accounts))
}
accounts = Object.assign(Object.create(null), accounts)
const keepAccounts = () => { atomic(accountsAt, JSON.stringify(accounts, null, 1)); degisti() }
const lock = async (pass, salt) => (await scrypt(String(pass).normalize('NFC'), salt, 32)).toString('hex')
const equal = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
const misses = new Map()
const barred = (k) => { const m = misses.get(k); return !!m && m.n >= 8 && Date.now() - m.t < 60000 }
const missed = (k) => { const m = misses.get(k); if (!m || Date.now() - m.t > 60000) misses.set(k, { n: 1, t: Date.now() }); else m.n++; if (misses.size > 3000) misses.clear() }
let signups = [], hashing = 0

function backup(key) {
  const text = readSave(key)
  if (!text) return
  fs.writeFileSync(path.join(OLD, key + '_' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '.json'), text)
  const list = fs.readdirSync(OLD).filter((f) => f.startsWith(key + '_')).sort()
  for (const f of list.slice(0, -12)) fs.unlinkSync(path.join(OLD, f))
}
function writeSave(user, text, stamp) {
  if (typeof text !== 'string' || text.length > 600000 || !(stamp > user.stamp)) return false
  try { const o = JSON.parse(text); if (!o || typeof o !== 'object' || !Number.isInteger(o.level) || !Array.isArray(o.bag) || !(o.version >= 15)) return false } catch { return false }
  // 20 seviye düzeni (kayıt 15): eski karakterin üstüne yazmadan önce bir kez kopyası saklanır.
  try { const f = fileOf(user.key), y = f + '.eski14'; if (fs.existsSync(f) && !fs.existsSync(y) && JSON.parse(fs.readFileSync(f, 'utf8')).version < 15) fs.copyFileSync(f, y) } catch {}
  try { atomic(fileOf(user.key), text) } catch (e) { say('Kayıt yazılamadı: ' + e.message); return false }
  user.stamp = stamp
  return true
}

const users = new Map() // sid → oyuncu
let nextId = 1
const sessionsAt = path.join(SAVES, 'oturumlar.json')
try {
  for (const v of JSON.parse(fs.readFileSync(sessionsAt, 'utf8')))
    if (typeof v.sid === 'string' && goodName(v.name) && Date.now() - v.seen < 6 * 3600e3) { users.set(v.sid, { sid: v.sid, id: v.id, name: v.name, key: slug(v.name), ws: null, seen: v.seen, stamp: v.stamp }); nextId = Math.max(nextId, v.id + 1) }
} catch {}
const keepSessions = () => { try { atomic(sessionsAt, JSON.stringify([...users.values()].map(({ sid, id, name, seen, stamp }) => ({ sid, id, name, seen, stamp })))) } catch {} }
const online = (u) => u.ws && u.ws.readyState === 1
const body = (req, limit) => new Promise((done, fail) => {
  const parts = []; let n = 0
  req.on('data', (b) => { n += b.length; if (n > limit) { fail(Error('büyük')); req.destroy() } else parts.push(b) })
  req.on('end', () => { try { done(JSON.parse(Buffer.concat(parts).toString('utf8'))) } catch (e) { fail(e) } })
  req.on('error', fail)
})
function open(key, extra = {}) {
  const acc = accounts[key]
  if ([...users.values()].filter((u) => online(u) && u.key !== key).length >= LIMIT) return [409, { hata: 'Sunucu dolu, biraz sonra tekrar dene.' }]
  // Aynı hesap başka yerden açılırsa eski oturum kapanır.
  for (const u of [...users.values()]) if (u.key === key) { users.delete(u.sid); if (online(u)) { u.ws.send('{"t":"yok","n":"Hesabına başka bir yerden girildi."}'); u.ws.close(); u.ws = null } freeAll(u); others(u, { t: 'gitti', id: u.id }) }
  backup(key)
  const user = { sid: crypto.randomBytes(18).toString('hex'), id: nextId++, name: acc.ad, key, ws: null, seen: Date.now(), stamp: 0 }
  users.set(user.sid, user)
  keepSessions()
  return [200, { sid: user.sid, id: user.id, ad: acc.ad, kayit: readSave(key), ...extra }]
}
function remember(acc) {
  const token = crypto.randomBytes(24).toString('hex')
  acc.anahtarlar = [...(acc.anahtarlar || []).filter((a) => a.son > Date.now()).slice(-4), { h: sha(token), son: Date.now() + 90 * 864e5 }]
  return token
}
async function enterAccount(b, creating) {
  if (b.bicim !== 2) return [409, { hata: 'Velmora yenilendi. Yeni Velmora programını indirip tekrar gir.' }]
  const name = cleanName(b.ad), key = slug(name), pass = typeof b.sifre === 'string' ? b.sifre : ''
  if (!goodName(name)) return [400, { hata: 'İsim 2–14 harf veya rakam olmalı.' }]
  if (pass.length > 100) return [400, { hata: 'Şifre çok uzun.' }]
  if (hashing > 6) return [429, { hata: 'Sunucu meşgul, tekrar dene.' }]
  if (creating) {
    if (accounts[key]) return [409, { hata: 'Bu isim alınmış. Başka bir isim seç.' }]
    if (pass.length < 6) return [400, { hata: 'Şifre en az 6 karakter olmalı.' }]
    signups = signups.filter((t) => Date.now() - t < 60000)
    if (signups.length >= 10) return [429, { hata: 'Şu an çok fazla hesap açılıyor. Bir dakika sonra tekrar dene.' }]
    signups.push(Date.now())
    const tuz = crypto.randomBytes(16).toString('hex')
    let ozet
    hashing++
    try { ozet = await lock(pass, tuz) } finally { hashing-- }
    if (accounts[key]) return [409, { hata: 'Bu isim alınmış. Başka bir isim seç.' }]
    const acc = accounts[key] = { ad: name, tuz, ozet, acilis: Date.now() }
    const extra = b.hatirla ? { anahtar: remember(acc) } : {}
    keepAccounts()
    say('★ ' + name + ' yeni hesap açtı')
    return open(key, extra)
  }
  const acc = accounts[key]
  if (barred(key)) return [429, { hata: 'Çok fazla yanlış deneme. Bir dakika sonra tekrar dene.' }]
  let fine = false
  if (b.anahtar) fine = !!acc?.anahtarlar?.some((a) => a.son > Date.now() && equal(a.h, sha(String(b.anahtar))))
  else {
    hashing++
    try { const h = await lock(pass, acc?.tuz || 'yok'); fine = !!acc && equal(h, acc.ozet) } finally { hashing-- }
  }
  if (!fine) { missed(key); return [403, { hata: b.anahtar ? 'Şifreni yeniden yaz.' : 'İsim veya şifre yanlış.' }] }
  if (acc.engel) return [403, { hata: 'Bu hesap sunucuya giremez.' }]
  misses.delete(key)
  let extra = {}
  if (b.hatirla && !b.anahtar) { extra = { anahtar: remember(acc) }; keepAccounts() }
  return open(key, extra)
}
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  const send = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)) }
  const url = req.url.split('?')[0]
  try {
    if (req.method === 'GET' && url === '/surum') return send(200, { surum: surum(), oyuncu: [...users.values()].filter(online).length })
    if (req.method === 'POST' && (url === '/giris' || url === '/kayitol')) return send(...await enterAccount(await body(req, 4000), url === '/kayitol'))
    if (req.method === 'GET' && url.startsWith('/parca/')) {
      const b = parca(url.slice(7))
      if (!b) return send(404, { hata: 'Yok' })
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': b.length })
      return res.end(b)
    }
    if (req.method === 'POST' && url === '/kaydet') {
      const b = await body(req, 700000), u = users.get(b.sid)
      return send(u && writeSave(u, b.kayit, b.an) ? 200 : 400, {})
    }
    send(404, { hata: 'Yok' })
  } catch { if (!res.headersSent) send(400, { hata: 'Geçersiz istek' }) }
})

// ---- Ortak dünya: hangi yaratığı kim yönetiyor, hangisi ne zaman doğacak.
const owner = new Map(), dead = new Map()
let fresh = true
const keyOk = (k) => Number.isInteger(k) && k >= 0 && k < 2000
const keys = (a) => (Array.isArray(a) ? a.filter(keyOk).slice(0, 600) : [])
const isDead = (k) => { const t = dead.get(k); if (t === undefined) return false; if (t <= Date.now()) { dead.delete(k); return false } return true }
const world = () => ({ ilk: fresh, d: [...dead.keys()].filter(isDead).map((k) => [k, dead.get(k) - Date.now()]), o: [...owner] })
const toAll = (o) => others(null, o)
function setOwner(list, id, extra) {
  if (!list.length) return
  for (const k of list) id ? owner.set(k, id) : owner.delete(k)
  toAll({ t: 's', k: list, id, ...extra })
}
const freeAll = (u) => setOwner([...owner].filter(([, id]) => id === u.id).map(([k]) => k), 0)
const byId = (id) => [...users.values()].find((u) => u.id === id && online(u))
function worldMessage(u, m) {
  if (m.t === 'al') { 
    if (u.awake) setOwner(keys(m.k).filter((k) => !owner.has(k) && !isDead(k)), u.id)
    for (const k of keys(m.k)) if (owner.has(k) && owner.get(k) !== u.id) u.ws.send(JSON.stringify({ t: 's', k: [k], id: owner.get(k) }))
  }
  else if (m.t === 'birak') setOwner(keys(m.k).filter((k) => owner.get(k) === u.id), 0)
  else if (m.t === 'ver') { 
    const v = byId(m.id)
    if (!keyOk(m.k)) return
    if (v?.awake && owner.get(m.k) === u.id) setOwner([m.k], v.id, { h: m.h })
    else u.ws.send(JSON.stringify({ t: 's', k: [m.k], id: owner.get(m.k) || 0 }))
  }
  else if (m.t === 'm') { const s = (Array.isArray(m.s) ? m.s : []).filter((a) => Array.isArray(a) && owner.get(a[0]) === u.id); if (s.length) nearby(u, { t: 'm', id: u.id, s }) }
  else if (m.t === 'w') { if (owner.get(m.k) === u.id) nearby(u, { ...m, id: u.id }) }
  else if (m.t === 'h') {
    const to = new Map()
    for (const e of Array.isArray(m.e) ? m.e.slice(0, 80) : []) {
      const id = Array.isArray(e) && owner.get(e[0])
      if (id) to.set(id, [...(to.get(id) || []), e])
    }
    for (const [id, e] of to) byId(id)?.ws.send(JSON.stringify({ t: 'h', id: u.id, e }))
  } else if (m.t === 'd') {
    if (!keyOk(m.k) || (owner.has(m.k) && owner.get(m.k) !== u.id) || !(m.r > 0) || isDead(m.k)) return
    owner.delete(m.k); dead.set(m.k, Date.now() + Math.min(m.r, 3600e3))
    others(u, { t: 'd', id: u.id, k: m.k, x: m.x, y: m.y })
    if (m.h) shareOut(u, m)
  } else if (m.t === 'basla') {
    if (!fresh) return
    fresh = false
    for (const [k, r] of Array.isArray(m.d) ? m.d : []) if (keyOk(k) && r > 0) dead.set(k, Date.now() + Math.min(r, 3600e3))
    others(u, { t: 'dunya', w: world() })
  } else if (m.t === 'iste') { u.ws.send(JSON.stringify({ t: 'dunya', w: world() })); others(u, { t: 'iste', id: u.id }) }
}

// ---- Parti. En fazla 4 kişi. Kimin ne alacağına yalnız sunucu karar verir.
const parties = new Set(), invites = new Map(), calls = new Map(), offers = new Map(), rolls = new Map()
const MAXP = 4, HOLD = 5 * 60000, NEARLOOT = 1700, DICE = +process.env.VELMORA_ZAR || 20000
let serial = 1
const now = () => Date.now()
const partyOf = (key) => [...parties].find((p) => p.uyeler.some((v) => v.key === key))
const live = (key) => [...users.values()].find((u) => u.key === key && online(u))
const tell = (u, o) => { if (u && online(u)) u.ws.send(JSON.stringify(o)) }
const note = (u, s, c) => tell(u, { t: 'bilgi', s, c })
const toParty = (p, o) => { for (const v of p.uyeler) tell(live(v.key), o) }
const nameOf = (key) => accounts[key]?.ad || '?'
function viewOf(p) {
  return { lider: nameOf(p.lider), uyeler: p.uyeler.map((v) => { const u = live(v.key); return { ad: nameOf(v.key), id: u ? u.id : 0, lv: u?.lv || v.lv || 1, bekle: u ? 0 : Math.max(0, HOLD - (now() - (v.gitti || now()))) } }) }
}
const pushParty = (p) => toParty(p, { t: 'parti', p: viewOf(p) })
function newLeader(p) { const n = p.uyeler.find((v) => live(v.key)); if (n && n.key !== p.lider) { p.lider = n.key; toParty(p, { t: 'bilgi', s: nameOf(n.key) + ' parti lideri oldu.', c: 'parti' }) } }
function leaveParty(p, key, why) {
  const i = p.uyeler.findIndex((v) => v.key === key)
  if (i < 0) return
  p.uyeler.splice(i, 1)
  // Sıra, çıkan kişiden sonrakini atlamasın.
  p.sira %= p.uyeler.length + 1
  if (i < p.sira) p.sira--
  tell(live(key), { t: 'parti', p: null })
  if (why === 'atildi') note(live(key), 'Partiden çıkarıldın.', 'parti')
  toParty(p, { t: 'bilgi', s: nameOf(key) + (why === 'atildi' ? ' partiden çıkarıldı.' : why === 'sure' ? ' geri dönmedi, partiden çıktı.' : ' partiden ayrıldı.'), c: 'parti' })
  if (p.uyeler.length < 2) { parties.delete(p); toParty(p, { t: 'parti', p: null }); toParty(p, { t: 'bilgi', s: 'Parti dağıldı.', c: 'parti' }); return }
  if (p.lider === key) newLeader(p)
  pushParty(p)
}
function partyMessage(u, m) {
  const p = partyOf(u.key), key = slug(cleanName(m.ad)), who = live(key)
  if (m.v === 'davet') {
    if (key === u.key) return note(u, 'Kendini davet edemezsin.')
    if (!who) return note(u, 'Bu isimde çevrimiçi oyuncu yok.')
    if (partyOf(key)) return note(u, who.name + ' zaten bir partide.')
    if (p && p.uyeler.length >= MAXP) return note(u, 'Parti dolu.')
    if ([...invites.values()].some((v) => v.from === u.key && v.to === key && v.end > now())) return note(u, 'Davetin zaten gitti.')
    if ([...invites.values()].filter((v) => v.from === u.key && v.end > now()).length >= 6) return note(u, 'Biraz bekle, davetlerin cevaplanmadı.')
    const no = serial++
    invites.set(no, { from: u.key, to: key, end: now() + 30000 })
    tell(who, { t: 'davet', no, ad: u.name, lv: u.lv || 1, s: 30 })
    note(u, who.name + ' davet edildi.', 'parti')
  } else if (m.v === 'cevap') {
    const d = invites.get(m.no)
    if (!d || d.to !== u.key) return
    invites.delete(m.no)
    const host = live(d.from)
    if (m.e !== 1) return m.sessiz ? undefined : note(host, u.name + ' daveti kabul etmedi.', 'parti')
    if (d.end < now() || !host) return note(u, 'Davetin süresi dolmuş.')
    if (p) return note(u, 'Zaten bir partidesin.')
    let q = partyOf(d.from)
    if (q && q.uyeler.length >= MAXP) return note(u, 'Parti dolmuş.')
    if (!q) parties.add((q = { lider: d.from, sira: 0, uyeler: [{ key: d.from }] }))
    q.sira %= q.uyeler.length
    q.uyeler.push({ key: u.key })
    pushParty(q)
    toParty(q, { t: 'bilgi', s: u.name + ' partiye katıldı.', c: 'parti' })
  } else if (m.v === 'gel') {
    const c = calls.get(m.no)
    if (!c || c.to !== u.key) return
    calls.delete(m.no)
    const host = live(c.from)
    if (m.e !== 1) return note(host, u.name + ' çağrını kabul etmedi.', 'parti')
    if (c.end < now() || !host || host.x === undefined || partyOf(c.from) !== p || !p) return note(u, 'Çağrının süresi dolmuş.')
    if (host.dead) return note(u, host.name + ' öldü, çağrı iptal oldu.')
    tell(u, { t: 'gel', x: host.x, y: host.y })
    note(host, u.name + ' yanına geliyor.', 'parti')
  } else if (!p) return
  else if (m.v === 'cagir') {
    if (u.dead || !who || partyOf(key) !== p || key === u.key) return note(u, 'Bu arkadaşın şu an çağrılamaz.')
    if (now() - (u.cagri || 0) < 30000) return
    u.cagri = now()
    const no = serial++
    calls.set(no, { from: u.key, to: key, end: now() + 20000 })
    tell(who, { t: 'cagri', no, ad: u.name, s: 20 })
    note(u, who.name + ' çağrıldı, cevabı bekleniyor.', 'parti')
  } else if (m.v === 'cik') leaveParty(p, u.key)
  else if (p.lider !== u.key || key === u.key || !p.uyeler.some((v) => v.key === key)) return
  else if (m.v === 'at') leaveParty(p, key, 'atildi')
  else if (m.v === 'lider' && who) { p.lider = key; toParty(p, { t: 'bilgi', s: who.name + ' parti lideri oldu.', c: 'parti' }); pushParty(p) }
}

// ---- Ödül paylaşımı. EXP hasara göre, ganimet en çok vuranın; boss %5 vuran herkese ayrı.
const PARTSHARE = [1, 0.75, 0.6, 0.5]
const cleanGoods = (g) => (Array.isArray(g) ? g : []).slice(0, 8).filter((o) => o && /^[A-Za-z0-9_]{1,20}(~\d{1,2})?$/.test(o.id) && Number.isInteger(o.n) && o.n > 0 && o.n < 1e7).map((o) => ({ id: o.id, n: o.n, c: o.id === 'gold' ? 0 : o.c === 2 ? 2 : 1 }))
const nearTo = (u, at) => u.x !== undefined && Math.hypot(u.x - at.x, (u.y - at.y) * 1.45) < NEARLOOT
function shareOut(u, m) {
  const at = { x: +m.x || 0, y: +m.y || 0 }, groups = new Map()
  let total = 0
  for (const [id, dmg] of Object.entries(m.h).slice(0, 60)) {
    const v = byId(+id)
    if (!v || !(dmg > 0)) continue
    const p = partyOf(v.key), k = p || v.key
    const g = groups.get(k) || { p, dmg: 0, who: [] }
    g.dmg += dmg; g.who.push(v); groups.set(k, g); total += dmg
  }
  if (!total) { const p = partyOf(u.key); groups.set(p || u.key, { p, dmg: 1, who: [u] }); total = 1 }
  const rollsLeft = (Array.isArray(m.l) ? m.l : []).slice(0, 12).map(cleanGoods)
  for (const g of [...groups.values()].sort((a, b) => b.dmg - a.dmg)) {
    const part = g.dmg / total
    let near = (g.p ? g.p.uyeler.map((v) => live(v.key)) : g.who).filter((v) => v && !v.dead && (!g.p || nearTo(v, at)))
    if (!near.length) continue
    // Aralarında 5 seviyeden fazla fark olan düşük üye EXP almaz.
    const top = Math.max(...near.map((v) => v.lv || 1)), able = near.filter((v) => (v.lv || 1) >= top - 5)
    const goods = m.b ? (part >= 0.05 ? rollsLeft.shift() : null) : rollsLeft.shift()
    for (const v of near) tell(v, { t: 'odul', k: m.k, e: able.includes(v) ? part * PARTSHARE[able.length - 1] : 0, l: g.p ? null : goods || null })
    if (g.p && goods) handOut(g.p, near.map((v) => v.key), goods, at)
  }
}
function handOut(p, near, goods, at) {
  for (const o of goods) {
    const job = { p, item: { id: o.id, n: o.n }, near, tried: new Set(), at }
    if (o.c === 0) { const each = Math.floor(o.n / near.length); if (each) for (const k of near) tell(live(k), { t: 'altin', n: each }) }
    else if (o.c === 2 && near.length > 1) startDice(job)
    else giveTurn(job)
  }
}
// Sıra partiyi kurandan başlar ve hiç sıfırlanmaz. Uzaktaki veya çantası dolu olan sırasını kaybeder.
function giveTurn(job) {
  const p = job.p, n = p.uyeler.length
  for (let i = 0; i < n; i++) {
    const v = p.uyeler[p.sira++ % n]
    if (job.near.includes(v.key) && !job.tried.has(v.key) && live(v.key)) return offer(job, v.key, 'sira')
  }
  leaveBox(job)
}
function offer(job, key, how) {
  const no = serial++
  job.first ||= key
  offers.set(no, { job, key, how, t: now() })
  tell(live(key), { t: 'esya', no, ...job.item, x: job.at.x, y: job.at.y })
}
function answer(no, key, took) {
  const f = offers.get(no)
  if (!f || f.key !== key) return
  offers.delete(no)
  const { job, how } = f
  if (took) return toParty(job.p, { t: 'aldi', ad: nameOf(key), ...job.item })
  job.tried.add(key)
  toParty(job.p, { t: 'bilgi', s: nameOf(key) + ' eşyayı alamadı, çantası dolu.', c: 'parti' })
  if (how === 'zar') throwDice(job); else giveTurn(job)
}
// Kimsenin yeri yoksa eşya, sırası gelenin kutusu olarak yerde kalır.
function leaveBox(job) { const u = live(job.first) || live(job.near.find((k) => live(k))); tell(u, { t: 'kutu', x: job.at.x, y: job.at.y, g: [job.item] }) }
function startDice(job) {
  const no = serial++
  rolls.set(no, { job, votes: new Map(), end: now() + DICE })
  for (const k of job.near) tell(live(k), { t: 'zar', no, ...job.item, s: DICE / 1000, x: job.at.x, y: job.at.y })
}
function vote(no, key, yes) {
  const r = rolls.get(no)
  if (!r || !r.job.near.includes(key) || r.votes.has(key)) return
  r.votes.set(key, yes)
  if (r.job.near.every((k) => r.votes.has(k) || !live(k))) endDice(no)
}
function endDice(no) {
  const r = rolls.get(no)
  rolls.delete(no)
  for (const k of r.job.near) tell(live(k), { t: 'zarbitti', no })
  r.job.want = r.job.near.filter((k) => r.votes.get(k) && live(k))
  // Herkes geçtiyse eşya kaybolmaz, sıradakine gider.
  if (!r.job.want.length) return giveTurn(r.job)
  throwDice(r.job)
}
function throwDice(job) {
  const in_ = job.want.filter((k) => !job.tried.has(k) && live(k))
  if (!in_.length) return leaveBox(job)
  let marks
  do marks = in_.map((k) => [k, 1 + crypto.randomInt(100)]).sort((a, b) => b[1] - a[1])
  while (marks.length > 1 && marks[0][1] === marks[1][1])
  toParty(job.p, { t: 'zars', ...job.item, r: marks.map(([k, n]) => [nameOf(k), n]) })
  offer(job, marks[0][0], 'zar')
}

// ---- Düello. İki kişi, belli bir alan, süre sınırı. Ölüm, EXP veya eşya kaybı yoktur.
const duels = new Set(), dares = new Map(), DUELR = 760, DUELTIME = +process.env.VELMORA_DUELLO || 180000
const duelOf = (key) => [...duels].find((d) => d.a === key || d.b === key)
const apart = (u, v) => Math.hypot(u.x - v.x, (u.y - v.y) * 1.45)
// İki tarafın da dövüşe uygun olup olmadığı; değilse sebebi.
function duelBar(u, v) {
  if (!u || !v || u.x === undefined || v.x === undefined) return 'Rakip çevrimdışı.'
  if (!(u.z > 0) || !(v.z > 0)) return 'Düello şehir dışında yapılır. İkiniz de sur kapısından çıkın.'
  if (u.dead || v.dead) return 'Ölüyken düello yapılamaz.'
  if (duelOf(u.key) || duelOf(v.key)) return 'Oyunculardan biri zaten düelloda.'
  if (apart(u, v) > 900) return 'Düello için birbirinize yaklaşın.'
  if (u.savas || v.savas) return 'Önce yaratıklarla savaşı bitirin.'
}
function duelMessage(u, m) {
  if (m.v === 'davet') {
    const key = slug(cleanName(m.ad)), who = live(key)
    if (key === u.key) return note(u, 'Kendinle düello yapamazsın.')
    if (!who) return note(u, 'Bu isimde çevrimiçi oyuncu yok.')
    const why = duelBar(u, who)
    if (why) return note(u, why)
    const open = [...dares.values()].filter((v) => v.from === u.key && v.end > now())
    if (open.some((v) => v.to === key) || open.length >= 3) return note(u, 'Davetin cevabı bekleniyor.')
    const no = serial++
    dares.set(no, { from: u.key, to: key, end: now() + 20000 })
    tell(who, { t: 'duello', v: 'davet', no, ad: u.name, lv: u.lv || 1, s: 20 })
    note(u, who.name + ' düelloya davet edildi.')
  } else if (m.v === 'cevap') {
    const d = dares.get(m.no)
    if (!d || d.to !== u.key) return
    dares.delete(m.no)
    const host = live(d.from)
    if (m.e !== 1) return m.sessiz ? undefined : note(host, u.name + ' düelloyu kabul etmedi.')
    const why = d.end < now() ? 'Davetin süresi dolmuş.' : duelBar(host, u)
    if (why) { note(u, why); return note(host, why) }
    const q = { a: d.from, b: u.key, on: false, t: now(), end: now() + 4000 + DUELTIME, x: (host.x + u.x) / 2, y: (host.y + u.y) / 2, out: {} }
    duels.add(q)
    for (const [v, w] of [[host, u], [u, host]]) tell(v, { t: 'duello', v: 'hazir', id: w.id, ad: w.name, x: q.x, y: q.y, r: DUELR, s: 4, sure: DUELTIME / 1000 })
    setTimeout(() => { if (!duels.has(q)) return; q.on = true; for (const k of [q.a, q.b]) tell(live(k), { t: 'duello', v: 'basla' }) }, 4000)
  } else if (m.v === 'yenildim' || m.v === 'birak') {
    const d = duelOf(u.key)
    if (d && (d.on || m.v === 'birak')) endDuel(d, d.a === u.key ? d.b : d.a, m.v === 'birak' ? 'pes' : 'can')
  }
}
function duelRelay(u, m) {
  const d = duelOf(u.key)
  if (!d?.on || !(m.v >= 0) || m.v > 1e6) return
  const list = Array.isArray(m.a) && m.a.length === 7 && m.a.every(Number.isFinite) ? m.a : 0
  tell(live(d.a === u.key ? d.b : d.a), { t: m.t, v: m.v, c: m.c === 1 ? 1 : 0, a: list, m: Number.isInteger(m.m) ? m.m : 0 })
}
function endDuel(d, winner, why) {
  if (!duels.delete(d)) return
  const ad = winner ? nameOf(winner) : '', other = winner ? nameOf(d.a === winner ? d.b : d.a) : ''
  for (const k of [d.a, d.b]) tell(live(k), { t: 'duello', v: 'bitti', k: ad, n: why })
  if (!winner) return
  for (const v of users.values()) if (online(v) && v.key !== d.a && v.key !== d.b && v.x !== undefined && Math.hypot(v.x - d.x, v.y - d.y) < 2600) note(v, ad + ' düelloda ' + other + ' oyuncusunu yendi.')
}
function watchDuels(t) {
  for (const [no, d] of dares) if (d.end < t) dares.delete(no)
  for (const d of [...duels]) {
    if (t > d.end) { endDuel(d, null, 'sure'); continue }
    for (const [k, rival] of [[d.a, d.b], [d.b, d.a]]) {
      const u = live(k), off = !u || u.x === undefined || u.dead || !(u.z > 0) || apart(u, d) > DUELR
      if (!off) d.out[k] = 0
      else if (t - (d.out[k] ||= t) > 5000) { endDuel(d, rival, 'alan'); break }
    }
  }
}

// ---- Sohbet ve arkadaşlar
const cleanText = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200)
function speak(u, m) {
  const text = cleanText(m.m)
  if (!text) return
  const t = now()
  u.soz = (u.soz || []).filter((v) => t - v < 8000)
  if (u.soz.length >= 6) return note(u, 'Çok hızlı yazıyorsun, biraz bekle.')
  u.soz.push(t)
  if (m.k === 'parti') {
    const p = partyOf(u.key)
    if (!p) return note(u, 'Bir partide değilsin.')
    toParty(p, { t: 'soz', k: 'parti', ad: u.name, m: text })
  } else if (m.k === 'fisilti') {
    const who = live(slug(cleanName(m.a)))
    if (!who) return note(u, 'Bu isimde çevrimiçi oyuncu yok.')
    if (who === u) return
    tell(who, { t: 'soz', k: 'fisilti', ad: u.name, m: text })
    tell(u, { t: 'soz', k: 'fisilti', ad: u.name, a: who.name, m: text })
  } else for (const v of users.values()) tell(v, { t: 'soz', k: 'genel', ad: u.name, m: text })
}
function friends(u, m) {
  const acc = accounts[u.key]
  if (!acc) return
  acc.dost = (acc.dost || []).filter((k) => accounts[k])
  const key = slug(cleanName(m.ad))
  if (m.v === 'ekle') {
    if (!accounts[key]) return note(u, 'Bu isimde bir hesap yok.')
    if (key === u.key) return note(u, 'Kendini ekleyemezsin.')
    if (acc.dost.includes(key)) return note(u, accounts[key].ad + ' zaten listende.')
    if (acc.dost.length >= 60) return note(u, 'Arkadaş listen dolu.')
    acc.dost.push(key); keepAccounts(); note(u, accounts[key].ad + ' arkadaş listene eklendi.')
  } else if (m.v === 'sil') { acc.dost = acc.dost.filter((k) => k !== key); keepAccounts() }
  tell(u, { t: 'dost', l: acc.dost.map((k) => { const v = live(k); return { ad: accounts[k].ad, acik: !!v, lv: v?.lv || accounts[k].sv || 1, z: v ? v.z || 0 : -1 } }) })
}
const tidy = () => {
  const t = now()
  watchDuels(t)
  for (const [no, d] of invites) if (d.end < t) invites.delete(no)
  for (const [no, d] of calls) if (d.end < t) calls.delete(no)
  for (const [no, r] of [...rolls]) if (r.end < t) endDice(no)
  // Cevap vermeyen koptuysa eşya sıradakine geçer.
  for (const [no, f] of [...offers]) if ((!live(f.key) && t - f.t > 2500) || t - f.t > 20000) answer(no, f.key, false)
  for (const p of [...parties]) for (const v of [...p.uyeler]) if (!live(v.key) && t - (v.gitti ||= t) > HOLD) leaveParty(p, v.key, 'sure')
}

const wss = new WebSocketServer({ server, path: '/bag', maxPayload: 700000, perMessageDeflate: false })
wss.on('error', () => {})
const nearby = (u, o) => { const s = JSON.stringify(o); for (const v of users.values()) if (v !== u && online(v) && close(u, v)) v.ws.send(s) }
const close = (u, v) => u.x === undefined || v.x === undefined || Math.hypot(u.x - v.x, (u.y - v.y) * 1.6) < NEAR
const others = (u, o) => { const s = JSON.stringify(o); for (const v of users.values()) if (v !== u && online(v)) v.ws.send(s) }
wss.on('connection', (ws) => {
  let user = null, budget = 300, t0 = Date.now()
  const late = setTimeout(() => { if (!user) ws.terminate() }, 6000)
  ws.on('error', () => {})
  ws.on('message', (raw, binary) => {
    if (binary) return
    const t = Date.now()
    budget = Math.min(400, budget + (t - t0) * 0.16); t0 = t
    if (--budget < 0) return
    let m
    try { m = JSON.parse(raw) } catch { return }
    if (!m || typeof m !== 'object') return
    if (!user) {
      const u = m.t === 'gir' && users.get(String(m.sid))
      if (!u) return ws.send('{"t":"yok"}', () => ws.close())
      if (m.pr !== 7) return ws.send('{"t":"yok","n":"Oyun yenilendi."}', () => ws.close())
      clearTimeout(late)
      const back = u.was
      if (u.ws && u.ws !== ws) u.ws.terminate()
      user = u; u.ws = ws; u.seen = t; u.was = true
      freeAll(u); u.awake = false
      ws.send(JSON.stringify({ t: 'selam', pr: 7, w: world(), id: u.id, ad: u.name, kisiler: [...users.values()].filter((v) => v !== u && online(v)).map((v) => ({ id: v.id, ad: v.name })) }))
      others(u, { t: 'geldi', id: u.id, ad: u.name })
      const p = partyOf(u.key)
      if (p) { p.uyeler.find((v) => v.key === u.key).gitti = 0; pushParty(p) } else tell(u, { t: 'parti', p: null })
      friends(u, {})
      say((back ? '↻ ' : '+ ') + u.name + (back ? ' yeniden bağlandı' : ' oyuna girdi'))
      degisti()
      return
    }
    if (user.ws !== ws) return
    user.seen = t
    if (m.t === 'q') ws.send(JSON.stringify({ t: 'q', n: +m.n || 0 }))
    else if (m.t === 'kayit') { if (writeSave(user, m.kayit, m.an)) ws.send('{"t":"yazildi"}') }
    else if (raw.length > 20000) return
    else if (m.t === 'p') {
      user.lastP = t
      const v = m.v === 1
      if (user.awake && !v) { user.awake = false; freeAll(user) }
      user.awake = v
      if (Number.isFinite(m.x) && Number.isFinite(m.y)) { user.x = m.x; user.y = m.y; user.lv = m.l | 0; user.z = m.z | 0; user.dead = m.k === 1; user.savas = m.f === 1 }
      m.id = user.id
      // Uzaktakiler haritada görünsün diye saniyede bir haber alır.
      if (t - (user.far || 0) > 1000) { user.far = t; others(user, m) } else nearby(user, m)
    } else if (m.t === 'f') { m.id = user.id; nearby(user, m) }
    else if (m.t === 'parti') partyMessage(user, m)
    else if (m.t === 'duello') duelMessage(user, m)
    else if (m.t === 'dvur' || m.t === 'dsay') duelRelay(user, m)
    else if (m.t === 'esya') answer(m.no, user.key, m.v === 1)
    else if (m.t === 'zar') vote(m.no, user.key, m.v === 1)
    else if (m.t === 'soz') speak(user, m)
    else if (m.t === 'dost') friends(user, m)
    else worldMessage(user, m)
  })
  ws.on('close', () => {
    clearTimeout(late)
    if (!user || user.ws !== ws) return
    user.ws = null; user.awake = false; user.x = undefined
    { const d = duelOf(user.key); if (d) endDuel(d, d.a === user.key ? d.b : d.a, 'ayrildi') }
    freeAll(user)
    others(user, { t: 'gitti', id: user.id })
    if (accounts[user.key] && user.lv) accounts[user.key].sv = user.lv
    const p = partyOf(user.key)
    if (p) { const v = p.uyeler.find((v) => v.key === user.key); v.gitti = Date.now(); v.lv = user.lv; if (p.lider === user.key) newLeader(p); pushParty(p) }
    say('− ' + user.name + ' ayrıldı')
    degisti()
  })
})

// Sekmesi donan oyuncunun yaratıkları serbest kalır.
const timers = [setInterval(tidy, 500), setInterval(() => { for (const u of users.values()) if (u.awake && Date.now() - u.lastP > 2500) { u.awake = false; freeAll(u) } }, 700),
setInterval(() => {
  const t = Date.now()
  for (const u of users.values()) {
    if (online(u) && t - u.seen > 15000) u.ws.terminate()
    if (!online(u) && t - u.seen > 6 * 3600e3) users.delete(u.sid)
  }
  if ([...users.values()].some(online)) keepSessions()
}, 3000)]
const kick = (key, why) => { for (const u of [...users.values()]) if (u.key === key) { users.delete(u.sid); if (online(u)) { u.ws.send(JSON.stringify({ t: 'yok', n: why })); u.ws.close() } } }
return {
  basla: () => new Promise((done, fail) => { server.once('error', fail); server.listen(PORT, '127.0.0.1', () => { say('Sunucu açıldı.'); done(server.address().port) }) }),
  dur: () => { keepSessions(); timers.forEach(clearInterval); keepAccounts(); for (const u of users.values()) u.ws?.terminate(); server.close() },
  duyur: (no) => others(null, { t: 'surum', no }),
  oyuncular: () => Object.entries(accounts).map(([key, a]) => { const u = [...users.values()].find((v) => v.key === key && online(v)); let lv = u?.lv; if (!lv) { try { lv = JSON.parse(readSave(key)).level } catch { lv = 1 } } return { key, ad: a.ad, acik: !!u, seviye: lv, engel: !!a.engel } }),
  engelle(key) { const a = accounts[key]; if (!a) return; a.engel = !a.engel; keepAccounts(); if (a.engel) kick(key, 'Bu hesap sunucuya giremez.') },
  async sifirla(key) {
    const a = accounts[key]; if (!a) return
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789', pass = Array.from({ length: 8 }, () => abc[crypto.randomInt(abc.length)]).join('')
    a.tuz = crypto.randomBytes(16).toString('hex'); a.ozet = await lock(pass, a.tuz); a.anahtarlar = []
    keepAccounts(); kick(key, 'Şifren sıfırlandı. Yeniden gir.')
    return pass
  },
  iceAl(dir) { let n = 0; for (const f of fs.readdirSync(dir)) if (/^oyuncu_[a-z0-9-]+\.json$/.test(f) && !fs.existsSync(path.join(SAVES, f))) { fs.copyFileSync(path.join(dir, f), path.join(SAVES, f)); n++ } return n },
}
}

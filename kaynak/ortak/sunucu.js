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
  try { const o = JSON.parse(text); if (!o || typeof o !== 'object' || !Number.isInteger(o.level) || !Array.isArray(o.bag)) return false } catch { return false }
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
  for (const u of [...users.values()]) if (u.key === key) { users.delete(u.sid); if (online(u)) { u.ws.send('{"t":"yok","n":"Hesabına başka bir yerden girildi."}'); u.ws.close() } freeAll(u); others(u, { t: 'gitti', id: u.id }) }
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
    others(u, { t: 'd', id: u.id, k: m.k, p: m.p, x: m.x, y: m.y })
  } else if (m.t === 'basla') {
    if (!fresh) return
    fresh = false
    for (const [k, r] of Array.isArray(m.d) ? m.d : []) if (keyOk(k) && r > 0) dead.set(k, Date.now() + Math.min(r, 3600e3))
    others(u, { t: 'dunya', w: world() })
  } else if (m.t === 'iste') { u.ws.send(JSON.stringify({ t: 'dunya', w: world() })); others(u, { t: 'iste', id: u.id }) }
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
      clearTimeout(late)
      const back = u.was
      if (u.ws && u.ws !== ws) u.ws.terminate()
      user = u; u.ws = ws; u.seen = t; u.was = true
      freeAll(u); u.awake = false
      ws.send(JSON.stringify({ t: 'selam', w: world(), id: u.id, ad: u.name, kisiler: [...users.values()].filter((v) => v !== u && online(v)).map((v) => ({ id: v.id, ad: v.name })) }))
      others(u, { t: 'geldi', id: u.id, ad: u.name })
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
      if (Number.isFinite(m.x) && Number.isFinite(m.y)) { user.x = m.x; user.y = m.y; user.lv = m.l | 0 }
      m.id = user.id
      // Uzaktakiler haritada görünsün diye saniyede bir haber alır.
      if (t - (user.far || 0) > 1000) { user.far = t; others(user, m) } else nearby(user, m)
    } else if (m.t === 'f') { m.id = user.id; nearby(user, m) }
    else worldMessage(user, m)
  })
  ws.on('close', () => {
    clearTimeout(late)
    if (!user || user.ws !== ws) return
    user.ws = null; user.awake = false; user.x = undefined
    freeAll(user)
    others(user, { t: 'gitti', id: user.id })
    say('− ' + user.name + ' ayrıldı')
    degisti()
  })
})

// Sekmesi donan oyuncunun yaratıkları serbest kalır.
const timers = [setInterval(() => { for (const u of users.values()) if (u.awake && Date.now() - u.lastP > 2500) { u.awake = false; freeAll(u) } }, 700),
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
  dur: () => { keepSessions(); timers.forEach(clearInterval); for (const u of users.values()) u.ws?.terminate(); server.close() },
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

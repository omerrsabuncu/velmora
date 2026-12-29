// Velmora programı: oyunu pencerede açar, içine gömülü sunucu anahtarıyla genel sunucuya bağlanır.
const { app, BrowserWindow, Menu, ipcMain, safeStorage, session, shell } = require('electron')
const http = require('http'), net = require('net'), fs = require('fs'), path = require('path'), crypto = require('crypto')
const { mux } = require('./kopru'), { uygun, githubParca, PROGRAM } = require('./guncel')
const K = globalThis.VELMORA_KOK, depo = K.depo
let surum = K.surum
const E = process.env, dataDir = E.VELMORA_VERI
if (!dataDir && !app.requestSingleInstanceLock()) { K.saglam(); app.quit(); return }
const KEY = Buffer.from(E.VELMORA_ANAHTAR || fs.readFileSync(path.join(K.kok, 'sunucu.acik'), 'utf8').trim(), 'hex')
const secret = crypto.randomBytes(18).toString('hex')
let win, link = null, linking = null, state = { d: 'ara', n: '' }, dht = null, port = 0, latest = null
const memAt = () => path.join(app.getPath('userData'), 'ayar.json')
let mem = {}
const keep = () => { try { fs.writeFileSync(memAt(), JSON.stringify(mem)) } catch {} }
const tell = (d, n = '') => { state = { d, n }; if (win && !win.isDestroyed()) win.webContents.send('durum', state) }

const tcp = (host, p, wait) => new Promise((done, fail) => {
  const s = net.connect({ host, port: p })
  s.setNoDelay(true)
  s.setTimeout(wait, () => s.destroy(Error('süre')))
  s.once('connect', () => { s.setTimeout(0); s.removeListener('error', fail); done(s) }); s.once('error', fail); s.once('close', () => fail(Error('kapalı')))
})
const within = (p, ms) => Promise.race([p, new Promise((_, x) => setTimeout(() => x(Error('süre')), ms))])
async function tryLine(make) {
  const line = await make(), m = mux(line)
  try { await within(m.opened, 8000) } catch (e) { m.close(); throw e }
  return m
}
async function direct() {
  if (!dht) { const DHT = K.gerek('hyperdht'); dht = new DHT(E.VELMORA_DHT ? { bootstrap: JSON.parse(E.VELMORA_DHT) } : {}) }
  const s = dht.connect(KEY)
  s.setKeepAlive(5000)
  await within(new Promise((done, fail) => { s.once('open', done); s.once('error', fail); s.once('close', () => fail(Error('kapalı'))) }), 30000).catch((e) => { s.on('error', () => {}); s.destroy(); throw e })
  return s
}
async function connect() {
  if (link?.alive) return link
  return (linking ||= (async () => {
    tell('ara', 'Sunucuya bağlanılıyor…')
    let why
    // Sunucu bu bilgisayardaysa internete çıkmaya gerek yok.
    if (!E.VELMORA_YALNIZ_DHT) try { link = await tryLine(() => tcp('127.0.0.1', 4178, 700)) } catch {}
    if (!link?.alive && mem.adres) try { link = await tryLine(() => tcp(mem.adres, 4178, 4000)) } catch {}
    if (!link?.alive) try { link = await tryLine(direct) } catch (e) { why = e }
    if (!link?.alive) {
      const c = why?.code || ''
      const [d, n] = c === 'PEER_NOT_FOUND' ? ['kapali', 'Sunucu şu an kapalı.'] : /HOLEPUNCH|REMOTE_ABORTED|CANNOT/.test(c) ? ['engel', 'Sunucu açık ama internet hattın doğrudan bağlanamadı.'] : ['kapali', 'Sunucuya ulaşılamadı.']
      if (dht && c !== 'PEER_NOT_FOUND') { const old = dht; dht = null; old.destroy().catch(() => {}) }
      tell(d, n + (c ? ' (' + c + ')' : ''))
      throw Error(n)
    }
    const mine = link; sozVerildi = false
    mine.onClose = () => { if (link === mine) { link = null; if (!sozVerildi) tell('koptu', 'Sunucuyla bağlantı koptu.') } }
    try { latest = JSON.parse((await ask('GET', '/surum')).body) } catch (e) { mine.close(); tell('kapali', 'Sunucu cevap vermiyor.'); throw e }
    await guncelle()
    tell('acik', latest.oyuncu + ' oyuncu çevrimiçi')
    return mine
  })().finally(() => { linking = null }))
}
function remote(method, url, headers, body) {
  return new Promise((done, fail) => {
    const r = http.request({ method, path: url, headers: { ...headers, host: 'velmora', connection: 'close' }, createConnection: () => link.open() }, done)
    r.on('error', fail); r.setTimeout(40000, () => r.destroy(Error('süre'))); r.end(body)
  })
}
async function ask(method, url, headers = {}, body) {
  if (!link?.alive) throw Error('bağlı değil')
  const r = await remote(method, url, headers, body), parts = []
  for await (const b of r) parts.push(b)
  return { code: r.statusCode, body: Buffer.concat(parts) }
}
// Sunucu hangi sürümdeyse oyuncu da ona geçer. Parçalar GitHub'dan, olmazsa sunucudan iner.
let sozVerildi = false, oynuyor = false
async function guncelle() {
  const m = latest?.surum
  if (!uygun(m) || m.no === surum.no || oynuyor) return
  if ((m.taban || 1) > K.TABAN) { sozVerildi = true; tell('eski', 'Velmora yenilendi. Yeni programı indirmen gerekiyor.'); link?.close(); throw Error('eski') }
  if (depo.durum.yasak.includes(m.no)) return
  tell('ara', 'Yeni sürüm hazırlanıyor…')
  try {
    await depo.getir(m, 'oyuncu', [...githubParca, async (h) => { const r = await ask('GET', '/parca/' + h); if (r.code !== 200) throw Error('yok'); return r.body }], (q) => { tell('ara', 'Yeni sürüm iniyor… %' + Math.round(q * 100)) })
  } catch (e) { console.error(e); sozVerildi = true; tell('kapali', 'Yeni sürüm indirilemedi. Yeniden dene.'); link?.close(); throw e }
  const shell = PROGRAM.oyuncu.some((n) => n !== 'giris.html' && m.dosya[n] !== K.surum.dosya[n]), page = m.dosya['giris.html'] !== surum.dosya['giris.html']
  // Sunucu eski sürüme dönmüş olabilir; o zaman o numara sabitlenir.
  depo.durum.sabit = m.no < Math.max(...depo.liste()) ? m.no : 0
  depo.etkinlestir(m.no)
  if (shell) { tell('ara', 'Yeni sürüm açılıyor…'); app.relaunch(); await new Promise((r) => setTimeout(r, 400)); app.exit(0) }
  surum = m; depo.temizle('oyuncu', 2)
  if (page && win && !win.isDestroyed()) win.webContents.reload()
}
const local = http.createServer(async (req, res) => {
  if (req.headers['x-velmora'] !== secret) { res.writeHead(403); return res.end() }
  const url = req.url.split('?')[0]
  try {
    if (req.method === 'GET' && url === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(depo.ac(surum.dosya['giris.html'])) }
    if (req.method === 'GET' && url === '/oyun') {
      const html = depo.oyun(surum)
      oynuyor = true
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(html)
    }
    if (req.method === 'POST' && ['/giris', '/kayitol', '/kaydet'].includes(url)) {
      const parts = []; for await (const b of req) parts.push(b)
      if (url !== '/kaydet') await connect()
      const r = await ask('POST', url, { 'content-type': 'application/json' }, Buffer.concat(parts))
      res.writeHead(r.code, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(r.body)
    }
    res.writeHead(404); res.end()
  } catch (e) { if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ hata: state.d === 'acik' ? 'Sunucu cevap vermedi, tekrar dene.' : state.n || 'Sunucuya ulaşılamadı.' })) }
})
local.on('upgrade', async (req, sock, head) => {
  sock.on('error', () => {})
  if (req.headers['x-velmora'] !== secret || req.url !== '/bag') return sock.destroy()
  try { await connect() } catch { return sock.destroy() }
  const c = link.open()
  c.write('GET /bag HTTP/1.1\r\nHost: velmora\r\n' + ['upgrade', 'connection', 'sec-websocket-key', 'sec-websocket-version'].map((k) => k + ': ' + req.headers[k] + '\r\n').join('') + '\r\n')
  if (head.length) c.write(head)
  sock.setNoDelay(true)
  sock.pipe(c); c.pipe(sock)
  sock.on('close', () => c.destroy()); c.on('close', () => sock.destroy())
})
const listen = (p) => new Promise((done, fail) => { local.once('error', fail); local.listen(p, '127.0.0.1', () => { local.removeListener('error', fail); done(local.address().port) }) })

ipcMain.handle('surum', () => surum.no)
ipcMain.handle('bilgi', () => { let anahtar = ''; try { anahtar = mem.anahtar ? safeStorage.decryptString(Buffer.from(mem.anahtar, 'base64')) : '' } catch {} return { ad: mem.ad || '', anahtar, adres: mem.adres || '', durum: state } })
ipcMain.handle('hatirla', (_, ad, anahtar) => { mem.ad = String(ad || '').slice(0, 20); delete mem.anahtar; if (anahtar && safeStorage.isEncryptionAvailable()) mem.anahtar = safeStorage.encryptString(String(anahtar)).toString('base64'); keep() })
ipcMain.handle('baglan', async (_, adres) => { if (adres !== undefined) { mem.adres = /^[\w.-]{1,80}$/.test(adres) ? adres : ''; keep() } try { await connect() } catch {} return state })
app.whenReady().then(async () => {
  try { mem = JSON.parse(fs.readFileSync(memAt(), 'utf8')) || {} } catch {}
  Menu.setApplicationMenu(null)
  // Sabit kapı: pencere düzeni gibi yerel ayarlar her açılışta aynı yerde kalır.
  for (const p of [41771, 41772, 41773, 41774, 0]) try { port = await listen(p); break } catch {}
  const base = 'http://127.0.0.1:' + port
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: [base + '/*', base.replace('http', 'ws') + '/*'] }, (d, next) => next({ requestHeaders: { ...d.requestHeaders, 'X-Velmora': secret } }))
  session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(['fullscreen', 'pointerLock'].includes(what)))
  win = new BrowserWindow({ width: 1440, height: 860, minWidth: 900, minHeight: 600, backgroundColor: '#0b0908', title: 'Velmora', icon: K.simge, show: false, webPreferences: { preload: path.join(__dirname, 'gecit.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } })
  if (mem.pencere?.w) win.setSize(mem.pencere.w, mem.pencere.h)
  if (mem.pencere?.m !== false) win.maximize()
  if (mem.pencere?.f) win.setFullScreen(true)
  win.once('ready-to-show', () => { win.show(); K.acildi() })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e, to) => { if (!to.startsWith(base + '/')) e.preventDefault() })
  win.webContents.on('will-prevent-unload', (e) => e.preventDefault())
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault() } })
  let leaving = false
  win.on('close', (e) => {
    if (leaving) return
    e.preventDefault(); leaving = true
    const [w, h] = win.getNormalBounds ? [win.getNormalBounds().width, win.getNormalBounds().height] : win.getSize()
    mem.pencere = { w, h, m: win.isMaximized(), f: win.isFullScreen() }; keep()
    // Son kayıt sunucuya ulaşsın.
    within(win.webContents.executeJavaScript('typeof pushSave==="function"&&(save(),pushSave(true)),1'), 1500).catch(() => {}).finally(() => setTimeout(() => win.destroy(), 450))
  })
  win.loadURL(base + '/')
  connect().catch(() => {})
})
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
app.on('window-all-closed', () => { link?.close(); const end = () => app.exit(0); if (dht) within(dht.destroy(), 1500).then(end, end); else end() })

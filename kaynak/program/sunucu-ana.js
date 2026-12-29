// Velmora Sunucu programı. Genel sunucuyu çalıştırır, durumunu gösterir.
const { app, BrowserWindow, Menu, Tray, ipcMain, shell, dialog, powerSaveBlocker, nativeImage } = require('electron')
const fs = require('fs'), path = require('path'), net = require('net')
const { serve, vpn } = require('./kopru'), velmora = require('./sunucu'), { uygun, sonSurum, githubParca, PROGRAM } = require('./guncel')
const zlib = require('zlib'), K = globalThis.VELMORA_KOK, depo = K.depo
const max = Math.max
let surum = K.surum, haber = '', calisiyor = null, bekleyen = false
const E = process.env
if (!E.VELMORA_VERI && !app.requestSingleInstanceLock()) { K.saglam(); app.quit(); return }
const saves = E.VELMORA_KAYIT || path.join(app.getPath('documents'), 'Velmora Sunucu')
// Sunucunun gizli anahtarı kayıtların yanında durur; sonraki programların onu taşıması gerekmez.
function anahtar() {
  const kept = path.join(saves, 'sunucu.gizli'), own = path.join(K.kok, 'sunucu.gizli')
  if (!fs.existsSync(kept)) { fs.mkdirSync(saves, { recursive: true }); fs.copyFileSync(own, kept) }
  const b = Buffer.from(fs.readFileSync(kept, 'utf8').trim(), 'hex')
  if (b.length !== 32) throw Error('sunucu.gizli dosyası bozuk')
  return b
}
let win, tray, core, dht, door, quitting = false, told = false, lines = [], net1 = 'Bağlanıyor…', reach = false
const count = { n: 0 }, doors = new Map(), hidden = process.argv.includes('--gizli')
const info = () => ({ acik: reach, ag: net1, oyuncular: core ? core.oyuncular() : [], gunluk: lines.slice(-60), oto: app.isPackaged && app.getLoginItemSettings({ args: ['--gizli'] }).openAtLogin, radmin: vpn(), surum: surum.no, not: surum.not || '', haber, bekleyen, geri: depo.liste().some((n) => n < surum.no) })
const push = () => { if (win && !win.isDestroyed()) win.webContents.send('bilgi', info()); if (tray) tray.setToolTip('Velmora Sunucu · ' + (core ? core.oyuncular().filter((o) => o.acik).length : 0) + ' oyuncu') }
const write = (s) => { lines.push(s); if (lines.length > 300) lines.shift(); push() }
function show() { if (win) { win.show(); win.focus(); push() } }
async function openLine() {
  const DHT = K.gerek('hyperdht'), pair = DHT.keyPair(anahtar())
  for (let wait = 5000; !quitting; wait = Math.min(wait * 2, 60000)) {
    try {
      dht = new DHT(E.VELMORA_DHT ? { bootstrap: JSON.parse(E.VELMORA_DHT) } : {})
      const s = dht.createServer((c) => { c.on('error', () => {}); if (count.n >= 80) return c.destroy(); c.setKeepAlive(5000); serve(c, 4177, count) })
      await s.listen(pair)
      reach = true; net1 = 'Sunucu açık. Oyuncular girebilir.'; write(new Date().toTimeString().slice(0, 5) + '  İnternete açıldı.')
      dht.on('network-change', () => write(new Date().toTimeString().slice(0, 5) + '  İnternet bağlantısı değişti.'))
      return
    } catch (e) {
      reach = false; net1 = 'İnternete açılamadı, yeniden deneniyor…'; write('       ' + (e.message || e))
      try { await dht.destroy({ force: true }) } catch {}
      await new Promise((r) => setTimeout(r, wait))
    }
  }
}
// ---- Kendini güncelleme
function gec(m) {
  if ((m.taban || 1) > K.TABAN) { haber = 'Yeni sürüm için sunucu programını yeniden indirmen gerekiyor.'; return push() }
  const prog = PROGRAM.sunucu.some((n) => m.dosya[n] !== K.surum.dosya[n])
  // Sunucunun kendisi de değiştiyse yeni içerik ancak yeniden açılınca dağıtılır; eski sunucu yeni oyunla konuşamaz.
  if (!prog) surum = m
  depo.etkinlestir(m.no)
  write(new Date().toTimeString().slice(0, 5) + '  Sürüm ' + m.no + ' hazır' + (m.not ? ': ' + m.not : '.'))
  haber = 'Güncel.'; bekleyen = prog
  if (!prog) core.duyur(m.no)
  depo.temizle('sunucu', 3); push()
  if (prog) setTimeout(yenidenAc, 1000)
}
// Program dosyaları değiştiyse kimse oynamıyorken kendini yeniden açar.
function yenidenAc(simdi = false) {
  if (!bekleyen || quitting || (simdi !== true && core.oyuncular().some((o) => o.acik))) return
  quitting = true
  app.relaunch({ args: process.argv.slice(1).filter((a) => a !== '--gizli').concat(win?.isVisible() ? [] : ['--gizli']) }); app.quit()
}
const denetle = (elle) => (calisiyor ||= (async () => {
  try {
    if (elle === true) { haber = 'Denetleniyor…'; push() }
    const m = await sonSurum()
    if (depo.durum.sabit) haber = 'Eski sürümde kalıyor. Yenisi için "Güncellemeyi denetle" de.'
    else if (m.no > max(surum.no, depo.durum.etkin) && !depo.durum.yasak.includes(m.no)) {
      if ((m.taban || 1) <= K.TABAN) await depo.getir(m, 'sunucu', githubParca, (q) => { haber = 'Sürüm ' + m.no + ' iniyor… %' + Math.round(q * 100); push() })
      gec(m)
    } else haber = 'Güncel.'
  } catch (e) { haber = 'Güncelleme denetlenemedi (' + (e.message || e) + ').' }
  push()
})().finally(() => { calisiyor = null }))
function openDoor(host) {
  if (doors.has(host)) return
  const s = net.createServer((c) => { c.setNoDelay(true); c.on('error', () => {}); if (count.n >= 80) return c.destroy(); serve(c, 4177, count) })
  doors.set(host, s)
  s.on('error', () => doors.delete(host))
  s.listen(4178, host)
}
app.whenReady().then(async () => {
  Menu.setApplicationMenu(null)
  const icon = K.simge
  win = new BrowserWindow({ width: 860, height: 660, minWidth: 680, minHeight: 480, backgroundColor: '#0b0908', title: 'Velmora Sunucu', icon, show: false, webPreferences: { preload: path.join(__dirname, 'gecit-sunucu.js'), contextIsolation: true, sandbox: true } })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.loadFile(path.join(__dirname, 'sunucu.html'))
  win.once('ready-to-show', () => { if (!hidden) win.show(); push() })
  try {
    tray = new Tray(nativeImage.createFromPath(icon).resize({ width: 32 }))
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Göster', click: show }, { label: 'Sunucuyu kapat', click: () => { quitting = true; app.quit() } }]))
    tray.on('click', show)
  } catch {}
  win.on('close', (e) => {
    if (quitting) return
    e.preventDefault()
    const k = dialog.showMessageBoxSync(win, { type: 'question', title: 'Velmora Sunucu', message: 'Sunucu ne yapsın?', detail: 'Arka planda çalışırsa oyuncular oynamaya devam eder. Simgesi saatin yanında durur.', buttons: ['Arka planda çalışsın', 'Sunucuyu kapat', 'Vazgeç'], defaultId: 0, cancelId: 2 })
    if (k === 0) win.hide(); else if (k === 1) { quitting = true; app.quit() }
  })
  try {
    core = velmora({ kayitlar: saves, surum: () => surum, parca: (h) => depo.gz(h), gerek: K.gerek, yaz: write, degisti: () => { setTimeout(push, 30); setTimeout(yenidenAc, 1500) } })
    await core.basla()
  } catch (e) {
    dialog.showErrorBox('Velmora Sunucu', e.code === 'EADDRINUSE' ? 'Sunucu zaten açık görünüyor. Eski siyah pencere açıksa kapatıp yeniden dene.' : 'Sunucu açılamadı: ' + e.message)
    quitting = true; return app.quit()
  }
  powerSaveBlocker.start('prevent-app-suspension')
  openDoor('127.0.0.1')
  const look = () => { for (const a of vpn()) openDoor(a) }
  look(); setInterval(() => { look(); push() }, 5000)
  push(); openLine(); K.acildi()
  setTimeout(denetle, 3000); setInterval(denetle, 10 * 60000)
  ipcMain.handle('bilgi', info)
  ipcMain.handle('engelle', (_, k) => { core.engelle(String(k)); push() })
  ipcMain.handle('sifirla', async (_, k) => core.sifirla(String(k)))
  // Deneme alanı: oyunun aynısı, sunucuya bağlanmadan ve kayıt tutmadan ayrı pencerede açılır.
  let test = null
  ipcMain.handle('deneme', () => {
    if (test && !test.isDestroyed()) { test.show(); test.focus(); return '' }
    try {
      const html = depo.oyun(surum), at = html.indexOf('<script>'), file = path.join(app.getPath('userData'), 'deneme.html')
      if (at < 0) throw Error('oyun dosyası beklenenden farklı')
      fs.writeFileSync(file, Buffer.concat([html.subarray(0, at), Buffer.from('<script>window.VELMORA_DENEME=1;window.VELMORA_NO=' + surum.no + '</script>'), html.subarray(at)]))
      test = new BrowserWindow({ width: 1440, height: 860, minWidth: 900, minHeight: 600, backgroundColor: '#0b0908', title: 'Velmora · Deneme alanı', icon, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } })
      test.maximize()
      test.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
      test.webContents.on('will-prevent-unload', (e) => e.preventDefault())
      test.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { test.setFullScreen(!test.isFullScreen()); e.preventDefault() } })
      test.on('closed', () => { test = null })
      test.loadFile(file)
      return ''
    } catch (e) { return 'Deneme alanı açılamadı: ' + e.message }
  })
  ipcMain.handle('klasor', () => shell.openPath(saves))
  ipcMain.handle('oto', (_, on) => { if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!on, args: ['--gizli'] }); push() })
  ipcMain.handle('denetle', () => { depo.durum.sabit = 0; depo.durum.yasak = []; depo.yaz(); return denetle(true) })
  ipcMain.handle('ac', () => yenidenAc(true))
  ipcMain.handle('geri', async () => {
    const no = depo.liste().find((n) => n < surum.no && !depo.durum.yasak.includes(n) && depo.oku(n) && !depo.eksik(depo.oku(n), 'sunucu').length)
    if (!no) return
    depo.durum.sabit = no; gec(depo.oku(no)); haber = 'Eski sürümde kalıyor. Yenisi için "Güncellemeyi denetle" de.'; push()
  })
  ipcMain.handle('dosya', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Güncelleme dosyasını seç', properties: ['openFile'], filters: [{ name: 'Velmora güncellemesi', extensions: ['velmora'] }] })
    if (r.canceled) return ''
    try {
      const o = JSON.parse(zlib.gunzipSync(fs.readFileSync(r.filePaths[0]), { maxOutputLength: 300e6 }))
      await depo.getir(o.surum, 'sunucu', [async (h) => { if (!o.parca[h]) throw Error('Bu dosyadan önceki güncelleme eksik'); return Buffer.from(o.parca[h], 'base64') }])
      depo.durum.sabit = 0; gec(o.surum); return 'Sürüm ' + o.surum.no + ' yüklendi.'
    } catch (e) { return 'Yüklenemedi: ' + e.message }
  })
  ipcMain.handle('ice', async () => { const r = await dialog.showOpenDialog(win, { title: 'Eski "kayitlar" klasörünü seç', properties: ['openDirectory'] }); if (r.canceled) return ''; try { const n = core.iceAl(r.filePaths[0]); push(); return n ? n + ' karakter alındı. Sahibi aynı isimle "Yeni hesap" açınca kaldığı yerden sürer.' : 'Bu klasörde alınacak yeni karakter yok.' } catch (e) { return 'Alınamadı: ' + e.message } })
})
app.on('second-instance', show)
app.on('before-quit', () => { quitting = true })
app.on('will-quit', () => { core?.dur(); dht?.destroy({ force: true }).catch(() => {}) })
app.on('window-all-closed', () => app.quit())

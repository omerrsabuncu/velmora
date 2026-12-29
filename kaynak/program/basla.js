// Değişmeyen başlatıcı. En yeni sağlam sürümü seçer; açılamayan sürümü bir daha denemez.
const { app } = require('electron'), fs = require('fs'), path = require('path')
const rol = require('./package.json').rol, TABAN = 1
if (process.env.VELMORA_VERI) app.setPath('userData', process.env.VELMORA_VERI)
const ilk = require('./guncel')
const depo = new ilk.Depo(path.join(__dirname, 'icerik'), path.join(app.getPath('userData'), 'surumler'), TABAN)
globalThis.VELMORA_KOK = { rol, gerek: require, depo, TABAN, simge: path.join(__dirname, 'simge.png'), kok: __dirname }
const sec = depo.sec(rol)
VELMORA_KOK.surum = sec.surum; VELMORA_KOK.klasor = sec.klasor; VELMORA_KOK.saglam = () => depo.saglam(sec.surum.no)
const bozuk = (e) => {
  console.error(e)
  if (!sec.hazir) { depo.yasakla(sec.surum.no); app.relaunch(); app.exit(1) } else { require('electron').dialog.showErrorBox('Velmora', 'Program açılamadı. Yeniden indirmen gerekebilir.\n\n' + e.message); app.exit(1) }
}
const erken = (e) => bozuk(e)
process.on('uncaughtException', erken); process.on('unhandledRejection', erken)
VELMORA_KOK.acildi = () => { process.removeListener('uncaughtException', erken); process.removeListener('unhandledRejection', erken); process.on('uncaughtException', (e) => console.error(e)); process.on('unhandledRejection', (e) => console.error(e)); VELMORA_KOK.saglam() }
try { require(path.join(sec.klasor, rol === 'sunucu' ? 'sunucu-ana.js' : 'oyuncu.js')) } catch (e) { bozuk(e) }

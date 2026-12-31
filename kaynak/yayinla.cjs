// Yayın hazırlar: node yayinla.cjs <yayin klasörü> "not" [taban]. Yalnız değişen parçalar yeni dosya olur.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { execFileSync } = require('child_process')
const [, , dirArg, not = '', taban = '1'] = process.argv, dir = path.resolve(dirArg), tmp = fs.mkdtempSync('/tmp/yayin-')
execFileSync('node', ['build-ortak.cjs', tmp])
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex'), parts = path.join(dir, 'parca')
fs.mkdirSync(parts, { recursive: true })
const fresh = []
const put = (b) => { b = Buffer.from(b); const h = sha(b), f = path.join(parts, h); if (!fs.existsSync(f)) { fs.writeFileSync(f, zlib.gzipSync(b, { level: 9 })); fresh.push(h) } return h }
// Resim ve sesler ayrı parçalardır; arada kalan küçük yazılar yanındaki parçaya eklenir.
const html = zlib.gunzipSync(fs.readFileSync(path.join(tmp, 'oyun.gz'))).toString('utf8'), list = []
let small = ''
// Uzun resim dizilerini ayırır. Düzenli ifade çok büyük resimde yığını taşırıyordu; sonuç onunkiyle aynıdır.
function bol(t) {
  const b64 = new Uint8Array(65536), out = []; for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=') b64[c.charCodeAt(0)] = 1
  let from = 0, i = 0
  while (i < t.length) { if (!b64[t.charCodeAt(i)]) { i++; continue } let j = i; while (j < t.length && b64[t.charCodeAt(j)]) j++; if (j - i >= 8000) { out.push(t.slice(from, i), t.slice(i, j)); from = j } i = j }
  out.push(t.slice(from)); return out
}
for (const s of bol(html)) { if (!s) continue; if (s.length < 2000) { small += s; continue } list.push(small + s); small = '' }
if (small) list.push(small)
if (list.join('') !== html) throw Error('Bölme hatası')
const oyun = list.map(put), dosya = {}
for (const f of ['oyuncu.js', 'kopru.js', 'gecit.js', 'guncel.js', 'sunucu-ana.js', 'gecit-sunucu.js']) dosya[f] = put(fs.readFileSync('program/' + f))
dosya['sunucu.js'] = put(fs.readFileSync('ortak/sunucu.js'))
for (const f of ['giris.html', 'sunucu.html']) dosya[f] = put(fs.readFileSync(path.join(tmp, f)))
const at = path.join(dir, 'surum.json'), oldAt = path.join(dir, 'gecmis.json')
const prev = fs.existsSync(at) ? JSON.parse(fs.readFileSync(at)) : null, past = fs.existsSync(oldAt) ? JSON.parse(fs.readFileSync(oldAt)) : []
if (prev && JSON.stringify([prev.oyun, prev.dosya]) === JSON.stringify([oyun, dosya])) { console.log('Değişiklik yok, sürüm ' + prev.no); process.exit() }
const m = { bicim: 1, no: (prev?.no || 0) + 1, tarih: new Date().toISOString().slice(0, 10), not, taban: +taban, oyun, dosya }
if (prev) past.unshift(prev)
past.splice(4)
fs.writeFileSync(at, JSON.stringify(m)); fs.writeFileSync(oldAt, JSON.stringify(past))
const used = new Set([m, ...past].flatMap((v) => [...v.oyun, ...Object.values(v.dosya)]))
for (const f of fs.readdirSync(parts)) if (!used.has(f)) fs.unlinkSync(path.join(parts, f))
// Elle güncelleme dosyası: son yayından bu yana değişen parçalar.
const pack = { surum: m, parca: Object.fromEntries(fresh.map((h) => [h, fs.readFileSync(path.join(parts, h)).toString('base64')])) }
if (process.env.VELMORA_DOSYA) fs.writeFileSync(process.env.VELMORA_DOSYA, zlib.gzipSync(JSON.stringify(pack)))
fs.rmSync(tmp, { recursive: true })
console.log(`Sürüm ${m.no}: ${oyun.length} oyun parçası, ${fresh.length} yeni, ${(fresh.reduce((n, h) => n + fs.statSync(path.join(parts, h)).size, 0) / 1e6).toFixed(2)} MB`)

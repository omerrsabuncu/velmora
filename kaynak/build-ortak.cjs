// Birlikte oynama paketi: node build-ortak.cjs <çıktı klasörü>. Önce tek kişilik dosyayı üretir, üstüne ortak/ parçalarını ekler.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process')
const out = path.resolve(process.argv[2] || 'ortak-cikti'), tmp = path.join(out, 'tek.html')
fs.mkdirSync(out, { recursive: true })
execFileSync('node', ['build.cjs', tmp])
let html = fs.readFileSync(tmp, 'utf8')
fs.unlinkSync(tmp)
const put = (mark, text) => {
  const at = html.lastIndexOf(mark)
  if (at < 0) throw Error('Yer bulunamadı: ' + mark)
  html = html.slice(0, at) + text + '\n;' + html.slice(at)
}
put('\ninit().catch(', '\n' + fs.readFileSync('ortak/son.js', 'utf8') + '\n;' + fs.readFileSync('ortak/avlar.js', 'utf8') + '\n;' + fs.readFileSync('ortak/parti.js', 'utf8') + '\n;' + fs.readFileSync('ortak/duello.js', 'utf8') + '\n;' + fs.readFileSync('ortak/deneme.js', 'utf8'))
put(fs.readFileSync('world.js', 'utf8'), fs.readFileSync('ortak/on.js', 'utf8') + '\n')
fs.writeFileSync(path.join(out, 'oyun.gz'), zlib.gzipSync(html, { level: 9 }))
const url = (f, type) => `url(data:${type};base64,${fs.readFileSync(f).toString('base64')})`, kara = (n) => url('art/kara/' + n + '.webp', 'image/webp')
const faces = [['Plex', 'spectral', 500], ['Caps', 'spectral-sc', 500]].flatMap(([n, f, cut]) =>
  [['latin', 'U+0000-00FF,U+0131,U+2000-206F'], ['latin-ext', 'U+0100-0130,U+0132-02BA,U+1E00-1EFF']].map(([part, r]) => `@font-face{font-family:${n};unicode-range:${r};src:${url(`fonts/${f}-${part}-${cut}-normal.woff2`, 'font/woff2')} format("woff2")}`)).join('')
const dress = (from, to) => fs.writeFileSync(path.join(out, to), Object.entries({ YAZI: faces, CIZGI: kara('line'), DUGMEU: kara('btnh'), DUGME: kara('btn'), XP: kara('xp') }).reduce((t, [k, v]) => t.replaceAll('/*' + k + '*/', () => v), fs.readFileSync(from, 'utf8')))
dress('ortak/giris.html', 'giris.html')
dress('program/sunucu.html', 'sunucu.html')

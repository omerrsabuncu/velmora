// Sürüm deposu. Her sürüm, içeriğinin özetiyle adlandırılmış parçalardan oluşur; yalnız eksik parçalar iner.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib')
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex'), HASH = /^[0-9a-f]{64}$/, MAX = 80e6
const write = (f, b) => { fs.writeFileSync(f + '.tmp', b); fs.renameSync(f + '.tmp', f) }
const PROGRAM = { oyuncu: ['oyuncu.js', 'kopru.js', 'gecit.js', 'guncel.js', 'giris.html'], sunucu: ['sunucu-ana.js', 'sunucu.js', 'kopru.js', 'gecit-sunucu.js', 'guncel.js', 'sunucu.html'] }
function uygun(m) {
  return !!m && m.bicim === 1 && Number.isInteger(m.no) && m.no > 0 && m.no < 1e9 && Array.isArray(m.oyun) && m.oyun.length > 0 && m.oyun.length < 3000 && m.oyun.every((h) => HASH.test(h)) &&
    m.dosya && Object.entries(m.dosya).every(([n, h]) => /^[a-z-]+\.(js|html)$/.test(n) && HASH.test(h)) && Object.values(PROGRAM).flat().every((n) => m.dosya[n])
}
class Depo {
  constructor(built, dir, taban) {
    this.built = built; this.dir = dir; this.taban = taban; this.parts = path.join(dir, 'parca')
    fs.mkdirSync(this.parts, { recursive: true })
    this.gomulu = JSON.parse(fs.readFileSync(path.join(built, 'surum.json'), 'utf8'))
    this.durum = { yasak: [], etkin: 0, sabit: 0, deneme: 0 }
    try { const d = JSON.parse(fs.readFileSync(path.join(dir, 'durum.json'), 'utf8')); if (Array.isArray(d.yasak)) Object.assign(this.durum, d) } catch {}
  }
  yaz() { write(path.join(this.dir, 'durum.json'), JSON.stringify(this.durum)) }
  oku(no) { if (no === this.gomulu.no) return this.gomulu; try { const m = JSON.parse(fs.readFileSync(path.join(this.dir, no + '.json'), 'utf8')); return uygun(m) && m.no === no ? m : null } catch { return null } }
  liste() { const n = fs.readdirSync(this.dir).map((f) => /^(\d+)\.json$/.exec(f)).filter(Boolean).map((r) => +r[1]); return [...new Set([this.gomulu.no, ...n])].sort((a, b) => b - a) }
  yer(h) { for (const f of [path.join(this.parts, h), path.join(this.built, 'parca', h)]) if (fs.existsSync(f)) return f; return null }
  gz(h) { const f = HASH.test(h) && this.yer(h); return f ? fs.readFileSync(f) : null }
  ac(h) { const b = this.gz(h); if (!b) throw Error('Parça yok: ' + h.slice(0, 8)); const r = zlib.gunzipSync(b, { maxOutputLength: MAX }); if (sha(r) !== h) { try { fs.unlinkSync(path.join(this.parts, h)) } catch {} throw Error('Bozuk parça') } return r }
  ekle(h, gz) { if (sha(zlib.gunzipSync(gz, { maxOutputLength: MAX })) !== h) throw Error('Parça doğrulanamadı'); write(path.join(this.parts, h), gz) }
  gerekli(m, rol) { return [...new Set([...m.oyun, ...(rol === 'sunucu' ? Object.values(m.dosya) : PROGRAM.oyuncu.map((n) => m.dosya[n]))])] }
  eksik(m, rol) { return this.gerekli(m, rol).filter((h) => !this.yer(h)) }
  oyun(m) { return Buffer.concat(m.oyun.map((h) => this.ac(h))) }
  // Eksik parçaları indirir. kaynaklar: (özet) => Promise<Buffer> listesi, sırayla denenir.
  async getir(m, rol, kaynaklar, ilerle = () => {}) {
    if (!uygun(m)) throw Error('Sürüm bilgisi geçersiz')
    const list = this.eksik(m, rol); let done = 0, k = 0
    const work = async () => {
      while (k < list.length) {
        const h = list[k++]; let last = Error('Kaynak yok'), ok = false
        for (const f of kaynaklar) { try { this.ekle(h, await f(h)); ok = true; break } catch (e) { last = e } }
        if (!ok) throw last
        ilerle(++done / list.length)
      }
    }
    await Promise.all([work(), work(), work(), work()])
    if (m.no !== this.gomulu.no) write(path.join(this.dir, m.no + '.json'), JSON.stringify(m))
    return list.length
  }
  etkinlestir(no) { this.durum.etkin = no; this.yaz() }
  kur(m, rol) {
    const d = path.join(this.dir, 'p-' + m.no)
    fs.mkdirSync(d, { recursive: true })
    for (const n of PROGRAM[rol]) { const f = path.join(d, n), h = m.dosya[n]; let same = false; try { same = sha(fs.readFileSync(f)) === h } catch {} if (!same) write(f, this.ac(h)) }
    return d
  }
  sec(rol) {
    const s = this.durum
    if (s.deneme && s.deneme !== this.gomulu.no) {
      s.dusen = s.dusen?.no === s.deneme ? { no: s.deneme, n: s.dusen.n + 1 } : { no: s.deneme, n: 1 }
      if (s.dusen.n >= 2 && !s.yasak.includes(s.deneme)) s.yasak = [...s.yasak, s.deneme].slice(-30)
    }
    s.deneme = 0
    const try1 = [...new Set([s.etkin, ...this.liste()])].filter((n) => n && !s.yasak.includes(n) && (n > this.gomulu.no || n === s.sabit))
    for (const no of s.sabit === this.gomulu.no ? [] : try1) {
      const m = this.oku(no)
      if (!m || (m.taban || 1) > this.taban || this.eksik(m, rol).length) continue
      try { const klasor = this.kur(m, rol); s.etkin = no; s.deneme = no; this.yaz(); return { surum: m, klasor, hazir: false } } catch {}
    }
    this.yaz()
    return { surum: this.gomulu, klasor: this.kur(this.gomulu, rol), hazir: true }
  }
  saglam(no) { if (this.durum.deneme === no) { this.durum.deneme = 0; this.durum.dusen = null; this.yaz() } }
  yasakla(no) { if (!this.durum.yasak.includes(no)) this.durum.yasak.push(no); this.durum.deneme = 0; this.durum.etkin = 0; this.yaz() }
  // Son sürümler dışındakiler ve artık kullanılmayan parçalar silinir.
  temizle(rol, kalan = 3) {
    const keep = this.liste().filter((n) => n !== this.gomulu.no).slice(0, kalan), used = new Set()
    if (this.durum.etkin && !keep.includes(this.durum.etkin)) keep.push(this.durum.etkin)
    for (const n of keep) { const m = this.oku(n); if (m) for (const h of this.gerekli(m, rol)) used.add(h) }
    for (const f of fs.readdirSync(this.dir)) { const r = /^(?:p-)?(\d+)(?:\.json)?$/.exec(f); if (r && !keep.includes(+r[1]) && +r[1] !== this.gomulu.no) fs.rmSync(path.join(this.dir, f), { recursive: true, force: true }) }
    for (const f of fs.readdirSync(this.parts)) if (!used.has(f)) fs.rmSync(path.join(this.parts, f), { force: true })
  }
}
// ---- GitHub yayını
const REPO = 'omerrsabuncu/velmora', E = process.env
async function al(url, ms = 25000, headers = {}) { const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers, cache: 'no-store' }); if (!r.ok) throw Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()) }
const kok = E.VELMORA_YAYIN || 'https://raw.githubusercontent.com/' + REPO + '/main/yayin'
async function sonSurum() {
  let last
  for (const f of [() => al(kok + '/surum.json?' + Date.now(), 15000), ...(E.VELMORA_YAYIN ? [] : [() => al('https://api.github.com/repos/' + REPO + '/contents/yayin/surum.json', 15000, { accept: 'application/vnd.github.raw+json', 'user-agent': 'velmora' })])]) {
    try { const m = JSON.parse(await f()); if (uygun(m)) return m; last = Error('Sürüm bilgisi geçersiz') } catch (e) { last = e }
  }
  throw last
}
const githubParca = [(h) => al(kok + '/parca/' + h, 60000), ...(E.VELMORA_YAYIN ? [] : [(h) => al('https://cdn.jsdelivr.net/gh/' + REPO + '@main/yayin/parca/' + h, 60000)])]
module.exports = { Depo, uygun, sonSurum, githubParca, PROGRAM, sha }

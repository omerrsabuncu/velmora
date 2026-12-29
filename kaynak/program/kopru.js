// Tek bir bağlantı üzerinden çok sayıda kanal taşır. İki uç doğrudan bağlanır (hyperdht) ya da düz TCP kullanır.
const { Duplex } = require('stream'), net = require('net'), os = require('os')
const MAGIC = Buffer.from('VELMORA1'), OPEN = 0, DATA = 1, END = 2, KILL = 3
function mux(line, { onOpen, limit = 12 } = {}) {
  const channels = new Map(); let next = 1, buf = Buffer.alloc(0), over = false, ok = false, waiting = [], ready
  const opened = new Promise((r, x) => (ready = { r, x })); opened.catch(() => {})
  const write = (id, type, data) => {
    if (over) return true
    const h = Buffer.alloc(9); h.writeUInt32BE(data ? data.length : 0, 0); h.writeUInt32BE(id, 4); h[8] = type
    return line.write(data ? Buffer.concat([h, data]) : h)
  }
  line.on('drain', () => { const w = waiting; waiting = []; for (const f of w) f() })
  function channel(id) {
    const c = new Duplex({
      read() {},
      write(chunk, _, done) {
        let fine = true
        for (let i = 0; i < chunk.length; i += 32768) fine = write(id, DATA, chunk.subarray(i, i + 32768))
        if (fine || over) done(); else waiting.push(done)
      },
      final(done) { write(id, END); done() },
      destroy(e, done) { if (channels.delete(id)) write(id, KILL); done(e) },
    })
    c.setNoDelay = c.setKeepAlive = c.setTimeout = c.ref = c.unref = () => c
    c.on('error', () => {})
    channels.set(id, c)
    return c
  }
  function close() {
    if (over) return
    over = true
    const w = waiting; waiting = []; for (const f of w) f()
    for (const c of [...channels.values()]) c.destroy()
    channels.clear(); line.destroy(); ready.x(Error('koptu')); api.onClose?.()
  }
  line.on('data', (b) => {
    if (over) return
    buf = buf.length ? Buffer.concat([buf, b]) : Buffer.from(b)
    if (!ok) {
      if (buf.length < MAGIC.length) return
      if (!buf.subarray(0, MAGIC.length).equals(MAGIC)) return close()
      ok = true; buf = buf.subarray(MAGIC.length); ready.r()
    }
    while (buf.length >= 9) {
      const n = buf.readUInt32BE(0), id = buf.readUInt32BE(4), type = buf[8]
      if (n > 65536) return close()
      if (buf.length < 9 + n) break
      const data = buf.subarray(9, 9 + n); buf = buf.subarray(9 + n)
      let c = channels.get(id)
      if (type === OPEN) { if (!onOpen || c || channels.size >= limit) { write(id, KILL); continue } c = channel(id); onOpen(c) }
      else if (!c) continue
      else if (type === DATA) c.push(Buffer.from(data))
      else if (type === END) c.push(null)
      else if (type === KILL) { channels.delete(id); c.destroy() }
    }
  })
  line.on('error', close); line.on('close', close); line.on('end', close)
  line.write(MAGIC)
  const api = { opened, close, get alive() { return !over }, open() { const id = next++; write(id, OPEN); return channel(id) } }
  return api
}
// Sunucu ucu: gelen her kanalı oyun sunucusuna bağlar.
function serve(line, port, count) {
  count.n++
  const m = mux(line, { onOpen(c) {
    const s = net.connect(port, '127.0.0.1')
    s.setNoDelay(true)
    c.on('data', (b) => { if (!s.write(b)) { c.pause(); s.once('drain', () => c.resume()) } })
    c.on('end', () => s.end())
    s.on('data', (b) => { if (!c.write(b)) { s.pause(); c.once('drain', () => s.resume()) } })
    s.on('end', () => c.end())
    s.on('error', () => c.destroy()); s.on('close', () => c.destroy()); c.on('close', () => s.destroy())
  } })
  const late = setTimeout(() => { if (!m.isOk) m.close() }, 10000)
  m.opened.then(() => { m.isOk = true; clearTimeout(late) }, () => clearTimeout(late))
  m.onClose = () => { count.n-- }
  return m
}
// Radmin VPN adresleri 26 ile başlar. Yerel ağ adresleri bilerek dinlenmez.
const vpn = () => Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && /^26\./.test(a.address)).map((a) => a.address)
module.exports = { mux, serve, vpn }

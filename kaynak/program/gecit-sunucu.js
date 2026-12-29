const { contextBridge, ipcRenderer } = require('electron')
const f = (n) => (...a) => ipcRenderer.invoke(n, ...a)
contextBridge.exposeInMainWorld('S', { bilgi: f('bilgi'), engelle: f('engelle'), sifirla: f('sifirla'), klasor: f('klasor'), oto: f('oto'), ice: f('ice'), denetle: f('denetle'), ac: f('ac'), geri: f('geri'), dosya: f('dosya'), deneme: f('deneme'), dinle: (g) => { ipcRenderer.on('bilgi', (_, d) => g(d)) } })

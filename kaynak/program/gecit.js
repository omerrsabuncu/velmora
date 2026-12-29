const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('VELMORA', {
  bilgi: () => ipcRenderer.invoke('bilgi'), hatirla: (ad, k) => ipcRenderer.invoke('hatirla', ad, k), baglan: (a) => ipcRenderer.invoke('baglan', a),
  durum: (f) => { ipcRenderer.on('durum', (_, d) => f(d)) }, surum: () => ipcRenderer.invoke('surum'),
})

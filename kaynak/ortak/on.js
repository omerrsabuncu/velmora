// Ortak oyun, ilk parça: kayıt sunucudan gelir. Diğer modüllerden önce çalışır.
const NET = window.VELMORA_NET || { sid: '', id: 0, ad: 'Büyücü', kayit: null }
loadSave = () => {
  if (!NET.kayit) return fresh()
  try {
    const state = migrate(JSON.parse(NET.kayit))
    if (valid(state)) return upgradeState(state)
  } catch {}
  NET.broken = true
  return fresh()
}

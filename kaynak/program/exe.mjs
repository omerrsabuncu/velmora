import fs from 'fs'; import * as R from 'resedit'
const [,, dir, name] = process.argv
const exe = R.NtExecutable.from(fs.readFileSync(dir + '/electron.exe')), res = R.NtExecutableResource.from(exe)
const ico = R.Data.IconFile.from(fs.readFileSync('simge.ico'))
for (const g of R.Resource.IconGroupEntry.fromEntries(res.entries)) R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, ico.icons.map((i) => i.data))
const v = R.Resource.VersionInfo.fromEntries(res.entries)[0], l = v.getAllLanguagesForStringValues()[0]
v.setFileVersion(1, 0, 0, 0); v.setProductVersion(1, 0, 0, 0)
v.setStringValues(l, { FileDescription: name, ProductName: name, CompanyName: 'Velmora', InternalName: name, OriginalFilename: name + '.exe', LegalCopyright: '' })
v.outputToResourceEntries(res.entries); res.outputResource(exe)
fs.writeFileSync(dir + '/' + name + '.exe', Buffer.from(exe.generate())); fs.unlinkSync(dir + '/electron.exe')

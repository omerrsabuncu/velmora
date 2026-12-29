const sharp = require('sharp')
const fs = require('fs')
const src = (n) => 'terrain/source/' + n
async function atlas() {
  const rects = [],
    tiles = []
  async function load(name, size, cols, n) {
    const { data, info } = await sharp(src(name + '.png'))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    for (let i = 0; i < data.length; i += 4) {
      let a = data[i + 3],
        q =
          name === 'nature'
            ? Math.max(0, Math.min(1, (a - 125) / 117))
            : Math.max(0, Math.min(1, (a - 25) / 206))
      if (
        name === 'nature' &&
        (i / 4) % info.width < 362 &&
        i / 4 >= info.width * 362 &&
        i / 4 < info.width * 724 &&
        data[i] > 160 &&
        data[i + 1] > 150 &&
        data[i + 2] > 148
      )
        q *= 0.21
      data[i + 3] = Math.round(q * q * (3 - 2 * q) * 255)
    }
    for (let i = 0; i < n; i++) {
      let left = (i % cols) * size,
        top = Math.floor(i / cols) * size
      let w = size,
        h = size
      if (i === 4 && name === 'buildings') {
        left = 550
        w = 427
      }
      if (i === 5 && name === 'buildings') {
        left = 996
        w = 540
      }
      if (i === 3 && name === 'buildings') w = 533
      const img = sharp(data, { raw: info }).extract({ left, top, width: w, height: h })
      let buf = await img.png().toBuffer()
      tiles.push(await sharp(buf).trim({ threshold: 6 }).png().toBuffer())
    }
  }
  await load('nature', 362, 4, 12)
  await load('buildings', 512, 3, 6)
  const npcs = [
    [
      [286, 438],
      [289, 419],
      [296, 398],
      [306, 388],
      [315, 389],
      [322, 401],
      [319, 413],
      [330, 423],
      [344, 469],
      [334, 480],
      [289, 479],
      [277, 464],
      [280, 435],
    ],
    [
      [976, 298],
      [981, 266],
      [986, 247],
      [979, 245],
      [984, 213],
      [991, 202],
      [989, 191],
      [994, 182],
      [1005, 182],
      [1011, 188],
      [1010, 200],
      [1018, 219],
      [1014, 240],
      [1022, 288],
      [1015, 298],
    ],
    [
      [1327, 166],
      [1331, 148],
      [1338, 168],
      [1335, 175],
      [1339, 207],
      [1347, 207],
      [1347, 196],
      [1354, 191],
      [1350, 180],
      [1354, 172],
      [1360, 167],
      [1370, 171],
      [1373, 182],
      [1370, 189],
      [1383, 196],
      [1384, 222],
      [1377, 229],
      [1383, 255],
      [1376, 263],
      [1379, 305],
      [1371, 310],
      [1364, 305],
      [1366, 297],
      [1361, 271],
      [1357, 299],
      [1344, 306],
      [1337, 304],
      [1346, 294],
      [1344, 263],
      [1341, 238],
      [1334, 236],
      [1332, 222],
      [1338, 211],
      [1332, 173],
    ],
    [
      [847, 245],
      [858, 236],
      [862, 211],
      [857, 202],
      [861, 190],
      [868, 171],
      [867, 161],
      [862, 150],
      [861, 142],
      [868, 134],
      [878, 136],
      [882, 147],
      [882, 151],
      [895, 169],
      [898, 206],
      [891, 211],
      [906, 240],
      [898, 248],
      [890, 244],
      [875, 217],
      [866, 247],
      [853, 248],
    ],
  ]
  for (let p of npcs) {
    let mask = Buffer.from(
      '<svg width="1672" height="941"><polygon points="' + p.join(' ') + '" fill="white"/></svg>',
    )
    let buf = await sharp(src('town.webp'))
      .modulate({ brightness: 1.52 })
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer()
    tiles.push(await sharp(buf).trim({ threshold: 4 }).png().toBuffer())
  }
  let pack = []
  for (let [i, input] of tiles.entries()) {
    let { width, height } = await sharp(input).metadata(),
      left = (i % 5) * 552 + 2,
      top = Math.floor(i / 5) * 524 + 2
    rects.push([left, top, width, height])
    pack.push({ input, left, top })
  }
  await sharp({ create: { width: 2760, height: 2620, channels: 4, background: '#00000000' } })
    .composite(pack)
    .webp({ quality: 94, alphaQuality: 96 })
    .toFile('art/landmarks.webp')
  fs.writeFileSync('terrain/layout.json', JSON.stringify(rects))
}
atlas()

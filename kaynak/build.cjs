const fs = require('fs'),
  read = (n) => fs.readFileSync(n, 'utf8')
let assets = {}
for (const f of fs.readdirSync('art'))
  if (f.endsWith('.webp') && f !== 'east.webp')
    assets[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync('art/' + f).toString('base64')
fs.writeFileSync(
  process.argv[2] || 'Velmora_0_9_7.html',
  read('game.html')
    .replace(
      '/*STYLE*/',
      () =>
        // Yazı tipleri. Latin ve Türkçe ek harfler ayrı dosyalardadır.
        [['Plex', 400, 'spectral', 500], ['Plex', 700, 'spectral', 600], ['Caps', 400, 'spectral-sc', 500]]
          .flatMap(([family, weight, file, cut]) =>
            [['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215'], ['latin-ext', 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF']].map(
              ([part, range]) =>
                `@font-face{font-family:${family};font-weight:${weight};unicode-range:${range};src:url(data:font/woff2;base64,${fs.readFileSync(`fonts/${file}-${part}-${cut}-normal.woff2`).toString('base64')}) format("woff2")}`,
            ),
          )
          .join('') +
        ':root{' +
        fs.readdirSync('art/kara').map((f) => `--k-${f.slice(0, -5)}:url(data:image/webp;base64,${fs.readFileSync('art/kara/' + f).toString('base64')})`).join(';') +
        '}' +
        // Eski stiller alt katmandadır. kara.css katmansız olduğu için her zaman üstte kalır.
        '@layer eski{' +
        ['screen', 'raven', 'royal', 'grimoire', 'hunt', 'east', 'crown'].map((f) => read(f + '.css')).join('\n').replace(/\s*!important/g, '') +
        '}' +
        read('kara.css'),
    )
    .replace('/*SOUNDS*/', () =>
      JSON.stringify(
        Object.fromEntries(
          fs
            .readdirSync('sfx')
            .filter((x) => x.endsWith('.wav') || x.endsWith('.mp3') || x.endsWith('.ogg'))
            .map((x) => [x.slice(0, -4), fs.readFileSync('sfx/' + x).toString('base64')]),
        ),
      ),
    )
    .replace('/*PACK*/', () => JSON.stringify(assets))
    .replace('/*ORB*/', () => read('orb.json'))
    .replace('/*SCENE*/', () => read('terrain/scene.json'))
    .replace('/*GAME*/', () =>
      'const CANLI=' + JSON.stringify(Object.fromEntries(fs.readdirSync('canli').map((f) => [f.slice(0, -5), JSON.parse(read('canli/' + f))]))) + '\n;' + [
        'world',
        'camps',
        'areas',
        'magic',
        'flame',
        'catalog',
        'canli',
        'bestiary',
        'economy',
        'model',
        'combat',
        'battle',
        'ground',
        'nature',
        'graphics',
        'sorcery',
        'atlas',
        'interface',
        'windows',
        'controls',
        'layout',
        'trade',
        'smith',
        'feedback',
        'soundbank',
        'shortcuts',
        'koru',
        'boot',
      ]
        .map((f) => read(f + '.js'))
        .join('\n;\n'),
    ),
)

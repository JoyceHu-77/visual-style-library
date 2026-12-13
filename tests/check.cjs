'use strict'
const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  C = require('../core')
const { D, valid, compose, brief, validateProfile } = C
require('../data/library.js')
assert.deepEqual(globalThis.Library, D)
assert.equal(new Set(D.styles.map((s) => s.id)).size, D.styles.length)
const concepts = [
  ['现实主义', 'Realism', 'A13'],
  ['浪漫主义', 'Romanticism', 'A14'],
  ['印象派', 'Impressionism', 'A02'],
  ['表现主义', 'Expressionism', 'A12'],
  ['立体主义', 'Cubism', 'A08'],
  ['超现实主义', 'Surrealism', 'A15'],
  ['波普艺术', 'Pop Art', 'A16'],
  ['抽象艺术', 'Abstract Art', 'A17'],
  ['水墨', 'Ink Wash', 'I06'],
  ['水彩', 'Watercolor', 'I01'],
  ['油画', 'Oil Painting', 'I14'],
  ['浮世绘', 'Ukiyo-e', 'A01'],
  ['版画', 'Printmaking', 'I12'],
  ['拼贴', 'Collage', 'I10'],
  ['像素', 'Pixel Art', 'I07'],
  ['黏土', 'Clay', 'I11'],
  ['等距插画', 'Isometric', 'I08'],
  ['扁平插画', 'Flat Illustration', 'I13'],
  ['电影写实', 'Cinematic', 'V13'],
  ['黑色电影', 'Film Noir', 'V01'],
  ['赛博朋克', 'Cyberpunk', 'V14'],
  ['蒸汽朋克', 'Steampunk', 'V15'],
  ['复古未来', 'Retro Futurism', 'V16'],
  ['录像带', 'VHS', 'V17'],
  ['定格动画', 'Stop Motion', 'V18'],
  ['动态图形', 'Motion Graphics', 'V19'],
  ['纪录片', 'Documentary', 'V03'],
  ['极简主义', 'Minimalism', 'U02'],
  ['瑞士风格', 'Swiss Style', 'U01'],
  ['包豪斯', 'Bauhaus', 'U13'],
  ['杂志风', 'Editorial', 'U08'],
  ['扁平化', 'Flat Design', 'U12'],
  ['拟物化', 'Skeuomorphism', 'U05'],
  ['玻璃拟态', 'Glassmorphism', 'U04'],
  ['新拟态', 'Neumorphism', 'U14'],
  ['新粗野主义', 'Neo-Brutalism', 'U03'],
  ['便当网格', 'Bento Grid', 'U06'],
  ['装饰艺术', 'Art Deco', 'U15'],
]
for (const [zh, en, id] of concepts)
  for (const q of [zh, en])
    assert(
      C.search(q).some((s) => s.id === id),
      q,
    )
assert.equal(C.search('粘土')[0].id, 'I11')
assert(C.search('浮世绘', 'I').some((s) => s.id === 'A01'))
for (const s of D.styles) {
  assert.match(s.id, /^[AIVU]\d\d$/)
  assert.equal(s.id[0], s.category)
  for (const k of ['features', 'usage', 'light', 'composition', 'name', 'en', 'mood', 'keywords'])
    assert(s[k]?.length, k)
  assert(s.reference.title && s.reference.url.startsWith('https://'))
  assert.equal(s.palette.length, 5)
  s.palette.forEach((c) => assert.match(c, /^#[0-9A-F]{6}$/))
  if (s.preview.src) {
    const buff = fs.readFileSync(s.preview.src)
    assert.equal(buff.toString('ascii', 8, 12), 'WEBP')
    assert(buff.length > 5000)
  } else assert(s.tokens || s.preview.mode === 'motion')
  if (s.preview.mode === 'museum') assert.equal(s.preview.license, 'CC0')
  if (s.category === 'V') assert(s.shot.seconds && s.shot.change && D.moves[s.shot.motion])
  if (s.category === 'U')
    assert(s.tokens.body >= 16 && s.tokens.touch >= 44 && s.components.web && s.components.app)
  for (const en of [true, false]) {
    assert(!/undefined|null/.test(brief(s, en)))
    assert(!/undefined|null/.test(compose(C.add(C.base, s.id), en)))
  }
}
for (const { recipe } of D.presets) {
  assert(valid(recipe))
  for (const t of Object.keys(C.targets)) assert(valid(C.target(recipe, t)))
  for (const en of [true, false])
    assert(compose(recipe, en).includes(en ? recipe.subjectEn : recipe.subject))
}
assert(validateProfile({ ...C.empty(), recipes: D.presets }))
for (const opts of [
  { extra: 1 },
  { art: 'U01' },
  { medium: '__proto__' },
  { target: 'video' },
  { surface: 'U04' },
  { target: 'app' },
  { version: 9 },
  { subject: 'a'.repeat(801) },
  { ratio: '9:8' },
  { art: ['A01'] },
])
  assert(!valid({ ...C.base, ...opts }))
for (const d of [
  null,
  {},
  [],
  42,
  { ...C.empty(), notes: { A01: { image: 'bad' } } },
  { ...C.empty(), favorites: ['A03', 'A03'] },
])
  assert(!validateProfile(d))
if (process.env.SCHEMAS) {
  const ajv = new (require('ajv'))({ strict: false })
  ajv.addSchema(require('../data/recipe.schema.json'))
  for (const [kind, sample] of [
    ['library', D],
    ['profile', { ...C.empty(), recipes: D.presets }],
  ]) {
    const check = ajv.compile(require('../data/' + kind + '.schema.json'))
    assert(check(sample), JSON.stringify(check.errors))
  }
}
console.log(
  'PASS',
  D.styles.length,
  'styles,',
  concepts.length,
  'bilingual concepts,',
  D.presets.length,
  'presets, assets, prompts, validation',
)

const cli = require('node:child_process').execFileSync
const tmp = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'atlas-test-'))
try {
  const tea = {
    ...C.target(C.base, 'video'),
    video: 'V02',
    subject: '白瓷茶壶',
    subjectEn: 'white porcelain teapot',
  }
  const path = tmp + '/recipe.json'
  fs.writeFileSync(path, JSON.stringify(tea))
  const result = JSON.parse(cli(process.execPath, ['tools/atlas.cjs', 'compose', path, '--json']))
  assert.equal(result.en, C.compose(tea, true))
  assert.equal(result.zh, C.compose(tea))
  assert.doesNotMatch(result.zh + result.en, /桥|红伞|人脸|浪尖|bridge|umbrella|face |estuary/i)
  console.log('PASS teapot CLI matches browser engine')
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
const bento = { ...C.target(C.base, 'web'), ui: 'U06', surface: 'U04' }
assert.equal(C.tokens(bento).material, 'Glassmorphism')
assert.equal(C.tokens(bento).columns, 12)
assert.equal(C.tokens(C.target(bento, 'app')).columns, 4)
assert.doesNotMatch(C.compose(bento), /无文字/)
for (const s of D.styles.filter((s) => s.tokens)) {
  const luminance = (x) =>
    [1, 3, 5]
      .map((i, n) => {
        const v = parseInt(x.slice(i, i + 2), 16) / 255
        return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][n]
      })
      .reduce((a, b) => a + b, 0.05)
  const bg = luminance(s.tokens.paper)
  for (const fg of [s.tokens.ink, s.tokens.accent].map(luminance))
    assert(Math.max(fg / bg, bg / fg) >= 4.5)
}

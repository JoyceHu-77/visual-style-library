'use strict'
// ID enums are regenerated from the catalog for every release.
const fs = require('node:fs')
const { D, targets, surfaces, ratios, designs, roles, samples } = require('../core')
const string = { type: 'string', minLength: 1 },
  number = { type: 'number' },
  version = { const: 1 }
const text = (maxLength) => ({ type: 'string', maxLength })
const obj = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required,
})
const arr = (items, extra = {}) => ({ type: 'array', items, ...extra })
const set = (...options) => ({ enum: options })
const keys = (o) => set(...Object.keys(o))
const styles = (group) => D.styles.filter((x) => !group || x.category === group).map((x) => x.id)
const layer = (g) => set('', ...styles(g))
const color = { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$' }
const recipe = obj({
  version,
  target: keys(targets),
  art: layer('A'),
  medium: layer('I'),
  ui: layer('U'),
  video: layer('V'),
  surface: set('', ...surfaces),
  mood: keys(D.moods),
  motion: set('', ...Object.keys(D.moves)),
  ratio: set(...ratios),
  frame: keys(D.frames),
  subject: text(800),
  subjectEn: text(800),
})
recipe.properties.character = obj({
  role: set('custom', ...Object.keys(roles)),
  style: keys(designs),
  seconds: set(4, 6, 8, 10, 12),
  action: text(400),
  actionEn: text(400),
  scene: text(400),
  sceneEn: text(400),
})
recipe.allOf = [
  {
    if: { required: ['character'] },
    then: {
      properties: { motion: keys(D.moves) },
      allOf: Object.values(roles).map(({ id, identity }) => ({
        if: { properties: { character: { properties: { role: { const: id } } } } },
        then: { properties: { subject: { const: identity.zh }, subjectEn: { const: identity.en } } },
      })),
    },
    else: {
      if: { properties: { target: { const: 'video' } } },
      then: { properties: { video: set(...styles('V')), motion: keys(D.moves) } },
      else: { properties: { motion: { const: '' } } },
    },
  },
  {
    if: { properties: { target: set('web', 'app') } },
    then: { properties: { ui: set(...styles('U')) } },
  },
  { if: { properties: { ui: { const: '' } } }, then: { properties: { surface: { const: '' } } } },
  ...surfaces.map((id) => ({ not: { properties: { ui: { const: id }, surface: { const: id } } } })),
]
const bilingual = obj({ zh: string, en: string })
const sample = (s) =>
  obj(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? number : string])))
const preview = obj(
  {
    mode: set('ui', 'museum', 'ai', 'motion'),
    src: { type: 'string', pattern: '^assets/[AIV][0-9]+[.]webp$' },
    license: { const: 'CC0' },
    source: string,
  },
  ['mode'],
)
preview.allOf = [
  { if: { properties: { mode: { const: 'museum' } } }, then: { required: ['license', 'source', 'src'] } },
  { if: { properties: { mode: { const: 'ai' } } }, then: { required: ['src'] } },
]
const entry = obj({
  id: set(...styles()),
  category: set('A', 'I', 'V', 'U'),
  name: string,
  en: string,
  keywords: arr(string, { minItems: 1 }),
  usage: string,
  mood: string,
  features: string,
  composition: string,
  light: string,
  palette: arr(color, { minItems: 5, maxItems: 5 }),
  reference: obj({ title: string, url: { type: 'string', pattern: '^https://' } }),
  preview,
  blend: bilingual,
  positive: bilingual,
  avoid: bilingual,
})
const ui = D.styles.find((s) => s.tokens)
Object.assign(entry.properties, {
  shot: sample(D.styles.find((s) => s.shot).shot),
  tokens: sample(ui.tokens),
  components: sample(ui.components),
})
entry.allOf = [
  { if: { properties: { category: { const: 'U' } } }, then: { required: ['tokens', 'components'] } },
  { if: { properties: { category: { const: 'V' } } }, then: { required: ['shot'] } },
]
const maps = (o) =>
  obj(
    Object.fromEntries(
      Object.entries(o).map(([k, v]) => [k, arr(string, { minItems: v.length, maxItems: v.length })]),
    ),
  )
const named = obj({
  name: { type: 'string', pattern: '\\S', maxLength: 60 },
  recipe: { $ref: 'recipe.schema.json' },
})
const library = obj({
  version,
  moves: maps(D.moves),
  moods: maps(D.moods),
  frames: maps(D.frames),
  presets: arr(named),
  styles: arr(entry),
})
const note = obj({
  like: text(1500),
  keep: text(1500),
  url: { ...text(1200), pattern: '^(https?://[^\\s]+)?$' },
  time: text(50),
  image: { ...text(160000), pattern: '^(data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+=*)?$' },
})
const profile = obj({
  version,
  favorites: arr(set(...styles(), ...Object.keys(samples)), { uniqueItems: true }),
  notes: { type: 'object', propertyNames: set(...styles()), additionalProperties: note },
  recipes: arr(named, { maxItems: 200 }),
})
for (const [k, schema] of Object.entries({ recipe, library, profile })) {
  const file = k + '.schema.json'
  const target = __dirname + '/../data/' + file
  const contents = JSON.stringify(
    {
      $schema: 'http://json-schema.org/draft-07/schema#',
      $id: file,
      title: 'Guanxiang · ' + k + ' v1',
      ...schema,
    },
    null,
    2,
  ) + '\n'
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== contents)
    fs.writeFileSync(target, contents)
}

'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const C = require('../core')
const cli = (...args) => require('node:child_process').execFileSync(
  process.execPath, ['tools/atlas.cjs', ...args], { encoding: 'utf8' })
const { characters: D, samples, roles, designs } = C
assert.equal(Object.keys(samples).length, 48)
assert.equal(Object.keys(roles).length, 4)
assert.equal(Object.keys(designs).length, 12)
assert.equal(D.samples.length, 48)
const html = fs.readFileSync('index.html', 'utf8')
function embedded(id) {
  return JSON.parse(html.split('id="character-' + id + '">')[1].split('</script>')[0])
}
assert.deepEqual(embedded('data'), D)
const images = embedded('images')
const sources = require('../tools/characters.cjs')
assert.equal(sources.length, 53)
assert.equal(new Set(sources).size, sources.length)
assert.deepEqual(Object.keys(images), sources)
const fingerprints = new Set()
for (const src of sources) {
  const bytes = fs.readFileSync(src)
  assert(bytes.equals(Buffer.from(images[src], 'base64')), src)
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
  const shape = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
  if (src.endsWith('-sheet.png')) assert.deepEqual(shape, [1536, 1024])
  else if (src === D.example.src) assert(Math.abs(shape[0]/shape[1] - 9/16) < 0.002)
  else assert.deepEqual(shape, [358, 358])
  fingerprints.add(require('node:crypto').createHash('sha256').update(bytes).digest('hex'))
}
assert.equal(fingerprints.size, sources.length)
const old = { ...C.empty(), favorites: ['A01'], recipes: C.D.presets }
assert(C.validateProfile(old))
const noLeaks = /雨桥|红伞|木拱桥|umbrella|estuary|bridge|柚子|林夏|麦麦|豆灯|Yuzu|Momo|\bLin\b|Dodo|三角巾|虎斑|垂耳|猎犬|猫|姜黄|眼镜|天线|背带裤|bandana|beagle|tabby|overalls|amber glasses|antenna|stale/i
const schemas = process.env.SCHEMAS && new (require('ajv'))({ strict:false })
const checkRecipe = schemas && schemas.compile(require('../data/recipe.schema.json'))
const checkBackup = schemas && schemas.compile(require('../data/profile.schema.json'))
for (const r of D.roles) {
  assert(samples[r.sheet.style + '-' + r.id])
  assert.equal(C.characterSearch(r.name).length, 12)
  for (const design of D.styles) {
    const id = design.id + '-' + r.id
    const x = C.characterRecipe(id)
    const pack = C.characterPack(x)
    assert.equal(pack.reference, samples[id].src)
    for (const lang of ['en', 'zh']) {
      const en = lang === 'en'
      for (const kind of ['image', 'video', 'sheet']) {
        const prompt = pack.prompts[kind][lang]
        assert(prompt.includes(r.identity[lang]) && prompt.includes(design.material[lang]))
        assert.doesNotMatch(prompt, /undefined|null|雨桥|木拱桥|红伞|umbrella|bridge/i)
        if (kind === 'sheet') {
          assert(!prompt.includes(r.action[lang]))
          assert.match(prompt, /侧面|profile/)
        } else assert.equal(prompt, C.compose(C.target(x, kind), en))
        if (kind === 'image') {
          assert(prompt.includes(r.pose[lang]))
          assert(!prompt.includes(r.action[lang]))
          assert.doesNotMatch(prompt, /视线先|轻扫一次|招呼一次|变亮一次|\bonce\b|sweep the tail|gentle greeting/i)
        }
        if (kind === 'video') {
          assert(prompt.includes(r.action[lang]))
          assert(!prompt.includes(r.pose[lang]))
          assert(prompt.includes(r.anatomy[lang]))
          assert.match(prompt, /0–1/)
          assert.match(prompt, /1–5/)
          assert.match(prompt, /5–6/)
        }
      }
    }
    const override = structuredClone(x)
    override.character.action = '侧头看窗外，再抬头看天空'
    override.character.actionEn = 'Look out the window, then up at the sky'
    for (const en of [false, true]) {
      const action = en ? override.character.actionEn : override.character.action
      assert(C.characterPrompt(override, 'image', en).includes(action))
      assert(C.characterPrompt(override, 'video', en).includes(action))
      assert(!C.characterPrompt(override, 'image', en).includes(r.pose[en ? 'en' : 'zh']))
    }
    const profile = { ...old, favorites: [...old.favorites, id], recipes: [...old.recipes, { name: id, recipe:x }] }
    assert(C.validateProfile(profile))
    if (schemas) {
      assert(checkRecipe(x),JSON.stringify(checkRecipe.errors))
      assert(checkBackup(profile),JSON.stringify(checkBackup.errors))
    }
    for (const change of [{ role:'__proto__' }, { style:'C77' }, { seconds:2 }, { url:'malformed' },
      { action:'a'.repeat(401) }, { sceneEn:null }, { role:['custom'] }]) {
      assert(!C.valid({ ...x, character:{ ...x.character, ...change } }))
    }
    assert(!C.valid({ ...x, subject:'unmatched' }))
    x.character.sceneEn = 'stale'
    C.editIdentity(x, 'subject', '小岚，短银发，紫色衬衫')
    assert.equal(x.subjectEn, '')
    assert.equal(x.character.role, 'custom')
    x.character.style = 'C08'
    const custom = C.add(C.add(C.add(x,'I06'),'A04'),'V02')
    const safe = C.characterPack(custom)
    assert(!safe.reference)
    assert.doesNotMatch(JSON.stringify(safe), noLeaks)
    assert(safe.prompts.video.en.includes(x.subject))
  }
}
assert.equal(cli('characters','柚子').trim().split('\n').length,12)
const sample = C.characterPack(C.characterRecipe('C03-yuzu'))
assert.deepEqual(JSON.parse(cli('character','C03-yuzu','--json')), sample)
assert.equal(cli('character','C03-yuzu','image','--zh').trim(), sample.prompts.image.zh)
assert.equal(cli('character','C03-yuzu','image','--en').trim(), sample.prompts.image.en)
assert.equal(cli('character','C03-yuzu','video','--en').trim(), sample.prompts.video.en)
assert.equal(D.example.sample,'C03-yuzu')
for (const k of ['video','image']) for (const lang of ['zh','en'])
  assert(fs.readFileSync('docs/yuzu.md','utf8').includes(D.example[k][lang]))
console.log('PASS 48 unique character samples × 6 prompts, 4 model sheets, portrait example, JSON, CLI, custom identities, legacy profiles')

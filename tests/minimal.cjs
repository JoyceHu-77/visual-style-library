'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const data = require('../data/minimal.json')
const M = require('../minimal.js')
const html = fs.readFileSync('index.html','utf8')
const mirror = (key) => JSON.parse(html.split('id="minimal-' + key + '">')[1].split('</script>')[0])
assert.deepEqual(mirror('data'), data)
const images = mirror('images')
assert.deepEqual(Object.keys(images), require('../tools/minimal.cjs'))
assert.equal(new Set(Object.values(images)).size,17)
for (const [src,raw] of Object.entries(images)) {
  const bytes = fs.readFileSync(src)
  assert(bytes.equals(Buffer.from(raw,'base64')))
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],
    src === data.expressions.src ? [1024,1536] : [624,624])
}
assert.equal(data.samples.length,16)
const list = (q,form,face) => M.search(data,q,form,face).map((s) => s.id)
assert.deepEqual(list('','', 'dots'),['M03','M14','M15','M16'])
assert.deepEqual(list('','', 'back'),['M12'])
for (const q of ['无脸','没有五官','无五官','faceless']) assert.equal(list(q).length,11)
for (const q of ['小纸人','无脸剪纸','无五官剪纸人','没有五官的剪纸人','剪纸 无脸']) assert.deepEqual(list(q),['M05'])
for (const q of ['stick figure','Stickfigure','火柴人']) assert.deepEqual(list(q),['M01'])
assert.deepEqual(list('剪影'),['M06'])
const cells = Object.keys(data.forms).map((f) => Object.keys(data.faces).map((a) => list('',f,a).length))
assert.deepEqual(cells,[[3,1,0],[4,0,0],[3,0,1],[1,3,0]])
const prompts = new Set()
for (const s of data.samples) {
  assert.deepEqual(M.pack(data,s),s)
  for (const l of ['zh','en']) {
    const {image,video} = s.prompts
    for (const v of [image[l],video[l]]) {
      prompts.add(v)
      assert(v.includes(s.identity[l]) && v.includes(s.medium[l]) && v.includes(s.rule[l]))
      assert.doesNotMatch(v,/雨桥|红伞|林夏|柚子|麦麦|豆灯|眨眼|微笑|张嘴|Yuzu|Momo|Dodo|blink|smile|undefined|null/i)
    }
    assert(image[l].includes(s.pose[l]) && image[l].includes(s.frame[l]) && !image[l].includes(s.action[l]))
    assert(video[l].includes(s.action[l]) && video[l].includes(s.camera[l]) && video[l].includes(s.perform[l]))
    for (const t of ['0–1','1–5','5–6']) assert(video[l].includes(t))
  }
  for (const edit of ['眨眼','笑一笑','张嘴','脸部特写','WINK','smiling','blink','open mouth','close-up'])
    for (const k of ['action','scene','actionEn','sceneEn']) assert.throws(()=>M.pack(data,s,{[k]:edit}))
  const r = M.pack(data,s,{action:'向左倾斜',scene:'窗边',actionEn:'Lean left'})
  assert(r.prompts.image.zh.includes('向左倾斜') && r.prompts.video.en.includes('Lean left'))
  assert(!r.prompts.video.en.includes(s.action.en) && r.prompts.image.en.includes('窗边'))
  for (const k of ['image','video']) for(const l of ['zh','en']) assert(r.prompts[k][l].includes(s.rule[l]))
}
for (const [n,a] of [[1,'变粗'],[5,'揉皱'],[6,'内部纹理'],[12,'转身'],[12,'turn around'],[15,'挥手'],[16,'抬脚']])
  assert.throws(()=>M.pack(data,data.samples[n-1],{action:a}))
for (const row of data.expressions.rows) for(const n of [1,5]) {
  const s = data.samples[n-1], v = row[s.id]
  const r = M.pack(data,s,{action:v.zh,actionEn:v.en})
  assert(r.prompts.video.en.includes(v.en) && r.prompts.image.zh.includes(v.zh))
  assert.equal(r.prompts.image.zh.includes('围巾'),n===5)
}
assert.equal(prompts.size,64)
console.log('PASS minimal, 4 × 3 filters, 17 images, 64 prompts, aliases, edits, conflicts, emotions')

'use strict'
// Regenerate bilingual prompts and the two file:// mirrors without touching
// the 48-character dataset. There is no automatic access to a model or profile.
const fs = require('node:fs')
const path = require('node:path')
const Minimal = require('../minimal.js')
const data = require('../data/minimal.json')
const root = path.resolve(__dirname, '..')
const sources = data.samples.map((s) => {
  if (!/^M\d\d$/.test(s.id) || s.src !== 'assets/minimal/' + s.id + '.png') throw Error('无效图片路径')
  return s.src
})
if (data.expressions.src !== 'assets/minimal/poses.png') throw Error('无效对照图路径')
sources.push(data.expressions.src)
if (require.main === module) {
  data.samples = data.samples.map((s) => Minimal.pack(data, s))
  const images = Object.fromEntries(sources.map((src) =>
    [src, fs.readFileSync(path.join(root, src)).toString('base64')]))
  const index = path.join(root, 'index.html')
  let html = fs.readFileSync(index, 'utf8')
  for (const [key, value] of Object.entries({data, images})) {
    const tag = '<script type="application/json" id="minimal-' + key + '">'
    const start = html.indexOf(tag)
    const end = html.indexOf('</script>', start)
    if (start < 0 || end < 0) throw Error('找不到极简数据标记')
    html = html.slice(0, start + tag.length) + '\n' +
      JSON.stringify(value, null, 2).replace(/</g, '\\u003c') + '\n    ' + html.slice(end)
  }
  fs.writeFileSync(path.join(root, 'data/minimal.json'), JSON.stringify(data, null, 2))
  fs.writeFileSync(index, html)
}
module.exports = sources

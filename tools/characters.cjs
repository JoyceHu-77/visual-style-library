'use strict'
// Build a static mirror. A server started before the character release has a frozen
// allowlist, so its client gets the same PNGs as downloads without restarting it.
const fs = require('node:fs')
const path = require('node:path')
const data = require('../data/characters.json')
const sources = [...data.samples, ...data.roles.map((r) => r.sheet), data.example].map((s) => s.src)
const root = path.resolve(__dirname, '..')
function build() {
  const html = path.join(root, 'index.html')
  const images = Object.fromEntries(sources.map((src) => {
    if (!/^assets\/characters\/[\w-]+\.png$/.test(src)) throw Error('无效图片路径')
    return [src, fs.readFileSync(path.join(root, src)).toString('base64')]
  }))
  let page = fs.readFileSync(html, 'utf8')
  for (const [key, value] of Object.entries({data, images})) {
    const tag = '<script type="application/json" id="character-' + key + '">'
    const start = page.indexOf(tag)
    const end = page.indexOf('</script>', start)
    if (start < 0 || end < 0) throw Error('找不到数据标记')
    page = page.slice(0, start + tag.length) + '\n' +
      JSON.stringify(value, null, 2).replace(/</g, '\\u003c') + '\n    ' + page.slice(end)
  }
  fs.writeFileSync(html, page)
}
if (require.main === module) build()
module.exports = sources

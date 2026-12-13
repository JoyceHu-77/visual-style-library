'use strict'
// Optional tests with an external playwright-core. All writes go to a fresh
// browser profile and the clipboard is replaced before the first page loads.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve, basename } = require('node:path')
const fs = require('node:fs')
const data = require('../data/minimal.json')
const M = require('../minimal.js')
const root = resolve(__dirname,'..')
const base = process.env.SITE || pathToFileURL(resolve(process.env.TEST_FILE || 'index.html')).href
const read = (f) => fs.readFileSync(resolve(root,f))
async function run(b,width) {
  const p = await b.newPage({viewport:{width,height:width<800?844:960},acceptDownloads:true,reducedMotion:'reduce'})
  const issues = []
  p.setDefaultTimeout(6500)
  const offline = base.startsWith('file:')
  if (offline) await p.context().setOffline(true)
  p.on('console',m=>{if (m.type()==='error') issues.push(m.text().slice(0,180))})
  p.on('pageerror',e=>issues.push(e.message.slice(0,180)))
  p.on('request',r=>{
    if (!r.url().startsWith(offline?'file:':base) && !/^(blob|data):/.test(r.url())) issues.push(r.url().slice(0,150))
  })
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{
      if (window.deny) throw Error('denied')
      window.copied = v
    }}})
  })
  const $ = (selector) => p.locator(selector)
  const btn = (k) => $('[data-do="mini-'+k+'"]').first()
  const click = (k) => btn(k).click()
  const input = (key,v) => $('[data-mini='+key+']').fill(v)
  const copy = async (k) => {
    await p.evaluate(()=>{delete window.copied})
    await click(k)
    await p.waitForFunction(()=>typeof window.copied === 'string')
    return p.evaluate(()=>window.copied)
  }
  const download = async (k,file) => {
    const [d] = await Promise.all([p.waitForEvent('download'),click(k)])
    assert.equal(d.suggestedFilename(),basename(file))
    const bytes = fs.readFileSync(await d.path())
    if (file==='M05.json') return JSON.parse(bytes)
    assert(bytes.equals(read(file)),file)
  }
  const bounds = async () => {
    const issues = await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('.mini-grid,.mini-axis,.mini-copy,.mini-art,dialog[open]')]
      .filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className))
    assert.deepEqual(issues,[])
  }
  const count = async (n) => assert.equal(await $('.mini-card').count(),n)
  const checkPhotos = async () => p.evaluate(()=>Promise.all([...document.querySelectorAll('.mini-grid img,.mini-art img')].map(async el=>{
    await el.decode()
    if(el.naturalWidth!==624 || el.naturalHeight!==624 || getComputedStyle(el).objectFit!=='contain') throw Error('Unexpected crop')
  })))
  await p.goto(base)
  assert.equal(await $('main article').count(),65)
  if(offline) assert(await p.evaluate(()=>!navigator.onLine))
  const search = $('input[type=search]')
  await search.fill('火柴人')
  await click('results')
  await $('.mini-grid').waitFor()
  await count(1)
  assert.equal(await $('.mini-card').getAttribute('data-id'),'M01')
  await click('clear')
  await $('nav a[href="#characters"]').click()
  await $('.mini-portal').waitFor()
  assert.equal(await $('.ip-card').count(),48)
  await $('.mini-portal').click()
  await $('.mini-grid').waitFor()
  await count(16)
  await checkPhotos()
  await bounds()
  assert.equal(await $('.mini-card').nth(1).getAttribute('data-id'),'M05')
  await download('data','data/minimal.json')
  for (const form of Object.keys(data.forms)) {
    await click('form:'+form)
    for (const face of Object.keys(data.faces)) {
      await click('face:'+face)
      const n=M.search(data,'',form,face).length
      await count(n)
      if(!n) assert((await $('.empty').innerText()).includes('没有匹配'))
      await bounds()
    }
  }
  await click('clear')
  await count(16)
  for (const [q,n] of [['无脸',11],['没有五官',11],['小纸人',1],['stick figure',1],['剪影',1],['点眼',4],['背影',1],['<img src=x>',0]]) {
    await search.fill(q)
    await count(n)
    assert.equal(await $('img[src=x]').count(),0)
  }
  await click('clear')
  for(const s of data.samples) {
    assert.equal(await copy('quick:'+s.id),s.prompts.image.zh)
    await download('png:'+s.id,s.src)
    await $('a.artwork[href="#characters/minimal/'+s.id+'"]').click()
    await $('.mini-detail').waitFor()
    await checkPhotos()
    await bounds()
    assert.equal(await $('.mini-editor h1').innerText(),s.name)
    for(const lang of ['zh','en']) for(const k of ['image','video'])
      assert.equal(await copy(lang+':'+k),s.prompts[k][lang])
    assert.deepEqual(JSON.parse(await copy('json')),s)
    await $('.mini-nav a').click()
    await $('.mini-grid').waitFor()
  }
  await click('form:plane')
  await click('face:blank')
  await $('a.artwork[href$="/M05"]').click()
  await $('.mini-detail').waitFor()
  await click('zoom')
  await $('#modal img').evaluate(img=>img.decode())
  await p.keyboard.press('Escape')
  await click('poses')
  await $('.mini-chart img').evaluate(img=>img.decode())
  await download('download',data.expressions.src)
  await bounds()
  await $('#modal [data-do="mini-feel:2"]').click()
  assert((await copy('en:video')).includes(data.expressions.rows[2].M05.en))
  await input('action','张嘴眨眼')
  assert(await btn('json').isDisabled() && await btn('zh:image').isDisabled())
  assert((await $('.mini-error').innerText()).includes('身体动作'))
  await click('fix')
  await input('action','双臂朝侧面摆动')
  await input('scene','纸质的花园 <b>abc</b>')
  assert((await copy('en:video')).includes('双臂朝侧面摆动'))
  await $('.mini-en summary').click()
  await input('actionEn','Wave both arms sideways')
  await input('sceneEn','A paper garden')
  const pack=JSON.parse(await copy('json'))
  assert.equal(pack.id,'M05')
  assert(pack.prompts.image.zh.includes('双臂朝侧面摆动') && pack.prompts.video.en.includes('A paper garden'))
  assert.deepEqual(await download('save','M05.json'),pack)
  await p.evaluate(()=>{window.deny=true})
  await click('zh:image')
  assert.equal(await $('#pop textarea').inputValue(),pack.prompts.image.zh)
  await p.keyboard.press('Escape')
  await p.evaluate(()=>{window.deny=false})
  await $('.mini-nav a').click()
  await $('.mini-grid').waitFor()
  await count(4)
  assert.equal(await copy('quick:M05'),pack.prompts.image.zh)
  await download('data','data/minimal.json')
  for(const [id,value] of [['M12','回头'],['M14','眨眼'],['M01','长出真实手指'],['M16','抬脚']]) {
    await p.goto(base+'#characters/minimal/'+id)
    await p.reload()
    await $('.mini-detail').waitFor()
    await input('action',value)
    assert(await btn('en:video').isDisabled())
    await click('reset')
    assert.equal(JSON.parse(await copy('json')).id,id)
  }
  assert.deepEqual(issues,[])
  console.log('PASS',width,offline?'file':'HTTP','all filters, 64 prompts, PNG + JSON, edits, 4 reloads, errors, manual copy')
  await p.close()
}
;(async()=>{
  const b = await chromium.launch({channel:'chrome',headless:true})
  try { await Promise.all([390,1440].map(w=>run(b,w))) }
  finally { await b.close() }
})().catch(e=>{console.error(e.stack.slice(0,1400));process.exitCode=1})

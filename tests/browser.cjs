// Optional acceptance suite. Uses an installed Chrome and external playwright-core.
'use strict'
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')
const C = require('../core')
const proof = process.env.PROOF
const file = pathToFileURL(resolve('index.html')).href
const site = process.env.SITE || 'http://127.0.0.1:4173/'
const failures = []
async function run(browser, url, width) {
  const mobile = width < 600,
    offline = url === file
  const p = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 960 },
    reducedMotion: mobile ? 'reduce' : 'no-preference',
    acceptDownloads: true,
  })
  p.setDefaultTimeout(5200)
  const $ = (q) => p.locator(q)
  const action = (k, scope = '') => $(scope + ' [data-do="' + k + '"]').first()
  const click = (k, scope) => action(k, scope).click()
  const field = (k) => $('[data-field="' + k + '"]')
  const select = (k, v) => field(k).selectOption(v)
  const screen = async (name) => {
    if (!proof || offline) return
    await p.waitForTimeout(250)
    await p.screenshot({ path: proof + '/' + name + '.png', style: '#toast{display:none!important}' })
  }
  const bounds = async (label) => {
    const issues = await p.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          'dialog[open],.grid,.studio,.actions,.colors,.intro,.tiles,.topline',
        ),
      ]
        .filter(
          (e) =>
            e.scrollWidth > e.clientWidth + 2 ||
            (e.matches('.intro,.tiles,.topline') && e.scrollHeight > e.clientHeight + 3),
        )
        .map(
          (e) =>
            e.className +
            ' ' +
            e.scrollWidth +
            'x' +
            e.scrollHeight +
            ' > ' +
            e.clientWidth +
            'x' +
            e.clientHeight,
        ),
    )
    if (issues.length) failures.push([width, label, issues])
  }
  const copy = async (key, scope) => {
    await click(key, scope)
    await p.waitForFunction(() => window.copied !== undefined)
    return p.evaluate(() => {
      const val = window.copied
      delete window.copied
      return val
    })
  }
  const download = async (key) => {
    const [data] = await Promise.all([p.waitForEvent('download'), click(key)])
    return JSON.parse(fs.readFileSync(await data.path(), 'utf8'))
  }
  const upload = async (key, data) => {
    const [picker] = await Promise.all([p.waitForEvent('filechooser'), click(key)])
    await picker.setFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
    await p.waitForTimeout(200)
  }
  const verify = async (r) => {
    assert.deepEqual(JSON.parse(await copy('copyjson')), r)
    for (const [key, en] of [
      ['zh', false],
      ['en', true],
    ]) {
      await click('language:' + key)
      assert.equal(await copy('prompt'), C.compose(r, en))
    }
    await click('language:zh')
  }
  p.on('pageerror', (e) => failures.push(e.stack))
  p.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text())
  })
  p.on('request', (req) => {
    if (!req.url().startsWith(offline ? 'file:' : site) && !req.url().startsWith('data:'))
      failures.push(req.url())
  })
  p.on('dialog', (d) => d.accept())
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (v) => {
          if (window.noCopy) throw new Error('denied')
          window.copied = v
        },
      },
    })
  })
  if (offline) await p.context().setOffline(true)
  await p.goto(url)
  await $('.grid').waitFor()
  assert.equal(await $('article').count(), C.D.styles.length)
  await p.evaluate(async () =>
    Promise.all(
      [...document.images].map((img) => {
        img.loading = 'eager'
        return img.decode()
      }),
    ),
  )
  await bounds('atlas')
  await screen(mobile ? 'phone' : 'atlas')
  const q = $('.search input')
  await p.keyboard.press('/')
  assert(await q.evaluate((el) => el === document.activeElement))
  await q.fill('watercolor')
  assert.equal(await $('article').count(), 1)
  await q.fill('')
  for (const g of ['A', 'I', 'V', 'U']) {
    await click('cat:' + g)
    assert.equal(await $('article').count(), C.search('', g).length)
    await bounds('filter ' + g)
  }
  await click('cat:')
  await click('fav:A01')
  await p.reload()
  assert.equal(await action('fav:A01').getAttribute('aria-pressed'), 'true')
  await click('detail:A01')
  await bounds('details')
  if (!mobile) await screen('detail')
  await p.keyboard.press('ArrowRight')
  assert.equal(await $('#modal h2').textContent(), '时尚摄影')
  await p.keyboard.press('ArrowLeft')
  assert.equal(await copy('copy:A01', '#modal'), C.brief(C.byId.A01))
  assert.equal(await copy('en:A01', '#modal'), C.brief(C.byId.A01, true))
  assert.equal(await copy('hex:#182F4C', '#modal'), '#182F4C')
  await click('goto-note')
  const unsafe = '<img src=x onerror=alert(1)>'
  await $('[name=like]').fill(unsafe)
  await $('[name=keep]').fill('版画飞沫')
  await $('[name=url]').fill('https://example.org/')
  await $('[name=time]').fill('00:15')
  await $('#local-image').setInputFiles('assets/mark.svg')
  await $('#local-image').setInputFiles('assets/triptych.png')
  await $('#reference img').waitFor()
  await click('note')
  assert(!(await copy('raw:A01')).includes(unsafe))
  await p.reload()
  await p.click('nav a[href="#mine"]')
  await click('noted:A01')
  assert.equal(await $('[name=like]').inputValue(), unsafe)
  await $('[name=keep]').fill('水纹')
  await click('note')
  await p.keyboard.press('Escape')
  const backup = await download('backup')
  assert(C.validateProfile(backup))
  assert.equal(backup.notes.A01.keep, '水纹')
  await click('noted:A01')
  await click('erase')
  await p.keyboard.press('Escape')
  assert.equal(await action('noted:A01').count(), 0)
  await upload('restore', backup)
  await click('noted:A01')
  assert.equal(await $('#reference img').count(), 1)
  await p.keyboard.press('Escape')
  await upload('restore', { ...backup, notes: { __bad__: 1 } })
  assert.equal(await action('noted:A01').count(), 1)
  await click('add:A01')
  await $('.studio').waitFor()
  await verify(C.base)
  await bounds('mix')
  if (!mobile) await screen('mix')
  const signature = () =>
    $('.live').evaluate((el) =>
      [...el.querySelectorAll('canvas')].map((c) => c.toDataURL().slice(-4096)).join(''),
    )
  for (const [k, v] of [
    ['art', 'A08'],
    ['medium', 'I07'],
    ['mood', 'electric'],
    ['frame', 'center'],
    ['ratio', '16:9'],
  ]) {
    const before = await signature(),
      text = await $('.result .prompt').textContent()
    await select(k, v)
    assert.notEqual(await $('.result .prompt').textContent(), text)
    const after = await signature()
    assert.notEqual(after, before, k)
  }
  await field('subject').fill(unsafe)
  assert((await copy('prompt')).includes(unsafe))
  assert.equal(await $('img[src=x]').count(), 0)
  await field('subject').fill('白瓷茶壶')
  assert.equal(await field('subjectEn').inputValue(), '')
  await p.click('aside summary')
  await field('subjectEn').fill('a white porcelain teapot')
  await select('video', 'V02')
  await click('target:video')
  const tea = JSON.parse(await copy('copyjson'))
  await verify(tea)
  const prompts = C.compose(tea) + C.compose(tea, true)
  assert(!/红伞|雨桥|桥|浪尖|人脸|umbrella|bridge|face |estuary/i.test(prompts))
  await click('save')
  await $('#recipeName').fill('白瓷茶壶')
  await click('confirmSave')
  await click('reset')
  await p.click('nav a[href="#mine"]')
  await click('restoreRecipe:0')
  await verify(tea)
  await click('reset')
  await click('target:video')
  await bounds('video')
  if (mobile) assert.equal(await $('.playing').count(), 0)
  else assert.equal(await $('.playing').count(), 1)
  await select('video', 'V02')
  await select('motion', 'left')
  if (mobile) await click('play')
  const transform = () =>
    $('.live canvas')
      .first()
      .evaluate((el) => getComputedStyle(el).transform)
  let a = await transform()
  await p.waitForTimeout(220)
  assert.notEqual(a, await transform())
  await click('play')
  await p.waitForTimeout(60)
  a = await transform()
  await p.waitForTimeout(180)
  assert.equal(a, await transform())
  if (!mobile) await screen('video')
  await click('reset')
  await click('target:web')
  await select('ui', 'U06')
  await select('surface', 'U04')
  const recipe = { ...C.target(C.base, 'web'), ui: 'U06', surface: 'U04' }
  assert.equal(await $('.U06.skin-U04').count(), 1)
  await verify(recipe)
  await bounds('glass')
  if (!mobile) await screen('web')
  assert.deepEqual(JSON.parse(await copy('tokens')), C.tokens(recipe))
  const exported = await download('export')
  assert.deepEqual(exported, recipe)
  await click('save')
  await $('#recipeName').fill('Bento + 玻璃')
  await click('confirmSave')
  await click('reset')
  await upload('import', exported)
  await verify(recipe)
  await upload('import', { ...exported, version: 2 })
  await verify(recipe)
  await p.reload()
  await verify(recipe)
  await click('reset')
  await p.click('nav a[href="#mine"]')
  await click('restoreRecipe:0')
  await verify(recipe)
  await click('target:app')
  await bounds('app glass')
  await click('demo')
  assert.equal(await action('demo').getAttribute('aria-pressed'), 'true')
  for (const [i, entry] of C.D.presets.entries()) {
    await click('gallery')
    if (!mobile && i === 0) {
      await screen('presets')
      await $('#modal').evaluate((el) => {
        el.scrollTop = el.scrollHeight
      })
      await screen('six')
    }
    await click('sample:' + i, '#modal')
    const size = await $('#pop .plate').boundingBox()
    assert(size.width > 235 && size.height > 175, 'sample size ' + JSON.stringify(size))
    if (mobile && i === 0) await screen('panel')
    assert.equal(await copy('presetZh:' + i, '#pop'), C.compose(entry.recipe))
    assert.equal(await copy('presetEn:' + i, '#pop'), C.compose(entry.recipe, true))
    await click('preset:' + i, '#pop')
    await verify(entry.recipe)
    await bounds('preset ' + i)
    await $('.compare button').waitFor()
    if (i >= 3) {
      const source = await $('.compare .sheet-six i').evaluate((el) => {
        const style = getComputedStyle(el)
        return [style.backgroundSize, style.backgroundPosition, style.aspectRatio]
      })
      assert.deepEqual(source, ['300% 200%', (i % 3) * 50 + '% ' + (i >= 6 ? 100 : 0) + '%', '4 / 3'])
    }
    if (i === 7 && !mobile) await screen('app')
    if (i === 4 && !mobile) {
      await click('sample:4', '.compare')
      await screen('compare')
      await p.keyboard.press('Escape')
    }
  }
  await p.evaluate(() => (window.noCopy = true))
  await click('prompt')
  assert.equal(await $('#pop textarea').inputValue(), C.compose(C.D.presets.at(-1).recipe))
  await p.keyboard.press('Escape')
  await p.evaluate(() => {
    localStorage.setItem('guanxiang.personal.v1', '?')
    localStorage.setItem('guanxiang.draft.v1', '{}')
  })
  await p.reload()
  await $('.studio').waitFor()
  await verify(C.base)
  await p.close()
  console.log('PASS', offline ? 'offline file' : 'HTTP', width)
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const url of [site, file]) await Promise.all([1440, 390].map((w) => run(b, url, w)))
    assert.deepEqual(failures, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e, failures)
  process.exitCode = 1
})

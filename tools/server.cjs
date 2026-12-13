'use strict'
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const base = path.resolve(__dirname, '..')
const port = Number(process.argv[2] || 4173)
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  png: 'image/png',
}
const allowed = new Set([
  'index.html',
  'app.js',
  'scene.js',
  'core.js',
  'view.js',
  'style.css',
  'data/library.json',
  'data/library.js',
  'data/library.schema.json',
  'data/recipe.schema.json',
  'data/profile.schema.json',
  'assets/mark.svg',
  'assets/triptych.png',
  'assets/examples.png',
  'assets/bridge.webp',
  ...require('../data/library.json')
    .styles.map((x) => x.preview.src)
    .filter(Boolean),
])
http
  .createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Cache-Control', 'no-store')
    const fail = (n) => {
      res.writeHead(n)
      res.end()
    }
    if (!['GET', 'HEAD'].includes(req.method)) return fail(405)
    if (req.headers.host !== '127.0.0.1:' + port && req.headers.host !== 'localhost:' + port)
      return fail(403)
    const raw = req.url.split('?')[0]
    const file = raw === '/' ? 'index.html' : raw.slice(1)
    if (!allowed.has(file)) return fail(404)
    const target = path.join(base, file)
    try {
      if (!target.startsWith(base + path.sep) || fs.realpathSync(target) !== target) return fail(404)
      const body = fs.readFileSync(target),
        ext = file.split('.').pop()
      res.writeHead(200, {
        'Content-Type':
          types[ext] + (ext in { html: 1, js: 1, css: 1, json: 1 } ? '; charset=utf-8' : ''),
        'Content-Length': body.length,
      })
      res.end(req.method === 'HEAD' ? undefined : body)
    } catch {
      fail(404)
    }
  })
  .on('error', (e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .listen(port, '127.0.0.1', () => {
    const url = 'http://127.0.0.1:' + port + '/'
    console.log('观象 · ' + url + '   按 Ctrl+C 停止')
    if (process.platform === 'darwin' && process.argv.includes('--open'))
      require('node:child_process').execFile('open', [url])
  })

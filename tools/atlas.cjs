#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const C = require('../core')
const [cmd, arg, ...flags] = process.argv.slice(2)
const print = (value) => console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
try {
  if (cmd === 'characters' && arg === '--json') {
    print(C.characterLibrary())
  } else if (cmd === 'characters') {
    const matches = C.characterSearch(arg)
    print(flags.includes('--json') ? matches : matches.map((s) =>
      [s.id, C.roles[s.role].name, C.designs[s.style].name, s.src].join(' · ')).join('\n'))
  } else if (cmd === 'character') {
    const x = Object.hasOwn(C.samples, arg)
      ? C.characterRecipe(arg) : JSON.parse(fs.readFileSync(arg, 'utf8'))
    const pack = C.characterPack(x)
    const kind = flags.find((k) => !k.startsWith('--')) || 'image'
    if (!Object.hasOwn(pack.prompts, kind)) throw Error('请选择 image、video 或 sheet')
    const { zh, en } = pack.prompts[kind]
    print(flags.includes('--json') ? pack : flags.includes('--zh') ? zh : flags.includes('--en') ? en : zh + '\n\n' + en)
  } else if (cmd === 'search') {
    const matches = C.search(
      arg,
      flags.find((k) => ['A', 'I', 'V', 'U'].includes(k)),
    )
    print(
      flags.includes('--json')
        ? matches
        : matches.map((s) => [s.id, s.name, s.en, s.usage].join(' · ')).join('\n'),
    )
  } else if (cmd === 'get' && Object.hasOwn(C.byId, arg)) {
    const s = C.byId[arg]
    print(flags.includes('--zh') || flags.includes('--en') ? C.brief(s, flags.includes('--en')) : s)
  } else if (cmd === 'presets') {
    print(C.D.presets.map(({ name }, i) => [i + 1, name].join(' ')).join('\n'))
  } else if (cmd === 'compose') {
    const x = /^[1-9]$/.test(arg)
      ? C.D.presets[Number(arg) - 1].recipe
      : JSON.parse(fs.readFileSync(arg, 'utf8'))
    const zh = C.compose(x),
      en = C.compose(x, true)
    print(
      flags.includes('--json')
        ? { recipe: x, zh, en, tokens: C.tokens(x) }
        : flags.includes('--en')
          ? en
          : flags.includes('--zh')
            ? zh
            : zh + '\n\n' + en,
    )
  } else {
    console.error('node tools/atlas.cjs characters [关键词] [--json]\nnode tools/atlas.cjs character 样张ID或配方文件 [image|video|sheet] [--zh|--en|--json]')
    console.error(
      'node tools/atlas.cjs search 关键词 [A|I|V|U] [--json]\nnode tools/atlas.cjs get ID [--zh|--en]\nnode tools/atlas.cjs presets\nnode tools/atlas.cjs compose 序号或配方文件 [--zh|--en|--json]',
    )
    process.exitCode = 1
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

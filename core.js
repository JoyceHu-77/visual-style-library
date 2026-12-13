/* Pure functions shared by the offline viewer and Node CLI. */
;(function (D) {
  const { styles, presets, moves, moods, frames } = D
  const byId = Object.fromEntries(styles.map((s) => [s.id, s]))
  const targets = {
    image: ['图片', 'image'],
    video: ['视频', 'video'],
    web: ['网站', 'responsive website'],
    app: ['App', 'mobile app'],
  }
  const ratios = ['16:9', '4:3', '3:2', '1:1', '3:4', '4:5', '9:16']
  const base = { ...presets[0].recipe, ratio: '4:3' }
  const layers = { art: 'A', medium: 'I', video: 'V', ui: 'U', surface: 'U' }
  const surfaces = ['U02', 'U03', 'U04', 'U05', 'U07', 'U10', 'U12', 'U14', 'U15']
  const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k)
  const plain = (x) => x && typeof x === 'object' && !Array.isArray(x)
  const exact = (x, model) =>
    plain(x) &&
    Object.keys(x).length === Object.keys(model).length &&
    Object.keys(model).every((k) => has(x, k))
  const str = (x, n) => typeof x === 'string' && x.length <= n
  function valid(x) {
    return (
      exact(x, base) &&
      x.version === 1 &&
      has(targets, x.target) &&
      ratios.includes(x.ratio) &&
      has(moods, x.mood) &&
      has(frames, x.frame) &&
      str(x.subject, 800) &&
      str(x.subjectEn, 800) &&
      Object.entries(layers).every(
        ([k, g]) => x[k] === '' || (has(byId, x[k]) && byId[x[k]].category === g),
      ) &&
      (!x.surface || (x.ui && surfaces.includes(x.surface) && x.surface !== x.ui)) &&
      (x.target === 'video' ? !!x.video && has(moves, x.motion) : x.motion === '') &&
      (!['web', 'app'].includes(x.target) || !!x.ui)
    )
  }
  function target(x, t) {
    const y = { ...x, target: t, motion: '' }
    if (t === 'video') {
      y.video ||= 'V04'
      y.motion = byId[y.video].shot.motion
    }
    if (['web', 'app'].includes(t)) {
      y.ui ||= 'U01'
      y.ratio = t === 'app' ? '9:16' : '16:9'
    } else y.ratio = t === 'video' ? '16:9' : '4:3'
    return y
  }
  function add(x, id) {
    const s = byId[id]
    if (s.category === 'V') return target({ ...x, video: id }, 'video')
    if (
      s.category === 'U' &&
      surfaces.includes(id) &&
      x.ui &&
      !surfaces.includes(x.ui) &&
      ['app', 'web'].includes(x.target)
    )
      return { ...x, surface: id }
    if (s.category === 'U')
      return target(
        { ...x, ui: id, surface: x.surface === id ? '' : x.surface },
        x.target === 'app' ? 'app' : 'web',
      )
    return { ...x, [s.category === 'A' ? 'art' : 'medium']: id }
  }
  function search(q = '', group = '') {
    const norm = (t) => t.toLowerCase().replace(/[\s–_-]/g, '')
    return styles.filter((s) => {
      const index = norm(
        [
          s.id,
          s.name,
          s.en,
          ...s.keywords,
          s.usage,
          s.mood,
          s.reference.title,
          s.features,
          s.light,
          s.composition,
          ...s.palette,
          s.shot ? moves[s.shot.motion].join('') : '',
          s.tokens?.font || '',
        ].join(' '),
      )
      return (
        (!group ||
          s.category === group ||
          (group === 'I' && ['A01', 'A03'].includes(s.id) && q.trim())) &&
        q
          .trim()
          .split(/\s+/)
          .every((w) => index.includes(norm(w)))
      )
    })
  }
  function mix(a, b, p) {
    return (
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
        .toUpperCase()
    )
  }
  function palette(x) {
    const a = byId[x.art]?.palette,
      m = byId[x.medium]?.palette,
      v = byId[x.video]?.palette
    const main = a || m || v || byId.A01.palette
    const tone = {
      quiet: '#ABC9D7',
      warm: '#FFA364',
      alone: '#DBD8CE',
      tense: '#991F26',
      soft: '#FFDDDA',
      electric: '#533AE6',
      dramatic: '#DA8035',
    }[x.mood]
    return main
      .map((hex, i) => {
        if (a && m) hex = mix(hex, m[i], 0.17)
        if (v) hex = mix(hex, v[i], 0.38)
        if (x.mood === 'alone')
          hex = mix(hex, ['#212121', '#484744', '#868682', '#CCC7BF', '#F4F1EB'][i], 0.82)
        return mix(hex, tone, [0.04, 0.11, 0.24, 0.4, 0.12][i])
      })
      .concat('#C13721')
  }
  function tokens(x) {
    const u = byId[x.ui],
      s = byId[x.surface]
    if (!u) return null
    const t = { ...u.tokens }
    if (s) for (const k of ['ink', 'paper', 'accent', 'radius']) t[k] = s.tokens[k]
    if (x.target === 'app')
      Object.assign(t, {
        h1: 28,
        h2: 20,
        body: 17,
        columns: 4,
        gap: 12,
        margin: 16,
        touch: 44,
        unit: 'pt',
        safeArea: true,
        dynamicType: true,
      })
    const surface = s || u
    return {
      ...t,
      layout: x.ui,
      surface: surface.id,
      material: surface.en,
      ...(surface.id === 'U04'
        ? { blur: 18, opacity: 0.86, border: '1px solid #FFFFFF70', opaqueFallback: t.paper }
        : {}),
    }
  }
  function uiBrief(x, en) {
    const t = tokens(x),
      u = byId[x.ui],
      s = byId[x.surface],
      l = en ? 'en' : 'zh'
    const app = x.target === 'app',
      c = u.components
    if (!app && x.target !== 'web') {
      return (
        (en ? 'Typography only, if lettering is requested: ' : '仅在需要文字时采用') +
        (en ? u.en : u.name) +
        ' · ' +
        u.blend[l] +
        (s ? ' · ' + (en ? s.en : s.name) : '')
      )
    }
    const { font, h1, h2, body, columns, gap, space, radius, ink, paper, accent } = t
    const unit = app ? 'pt' : 'px'
    const visual =
      (en ? u.en : u.name) +
      ' · ' +
      u.blend[l] +
      (s
        ? en
          ? '. Surface override: ' + s.en + ', ' + s.blend.en
          : '。材质采用' + s.name + '，' + s.light
        : en
          ? ', ' + u.positive.en.slice(u.en.length + 2)
          : '，' + u.light)
    const type = font + ' ' + [h1, h2, body].join('/') + unit
    const effects = t.blur
      ? en
        ? ' Blur 18px, panel opacity 86%, thin bright rim, solid fallback for reduced transparency.'
        : '磨砂模糊 18px，面板不透明度 86%，亮色细边，减少透明度时切实底。'
      : ''
    if (en)
      return [
        app
          ? 'Build the main mobile app screen for a ' +
            c.taskEn +
            ' at 390pt. Use a back button, ' +
            c.appEn +
            ' and a primary action above the safe area. Support Dynamic Type and wrap long labels.'
          : 'Design a responsive ' +
            c.taskEn +
            ' website with navigation, ' +
            c.webEn +
            ' and a clear primary action. Below 720px use four columns and stack panels, 32px headings and 16px margins.',
        visual + '.',
        type + ' for H1/H2/body, line height 1.6.',
        columns +
          ' columns with ' +
          gap +
          unit +
          ' gutters, ' +
          (app ? '16pt margins, ' : '') +
          space +
          unit +
          ' spacing unit, ' +
          radius +
          unit +
          ' corners.',
        'Text ' + ink + ', background ' + paper + ', accent ' + accent + '.' + effects,
        'Show pressed and success states, visible focus, 44' +
          unit +
          ' targets, body contrast ≥4.5:1, reduced motion.',
      ].join(' ')
    return [
      app
        ? '设计「' +
          c.task +
          '」手机 App 主页面。以 390pt 为基准，顶部返回，中间为' +
          c.app +
          '，主操作留出底部安全区。支持系统大字与标签换行。'
        : '设计响应式「' + c.task + '」网站首页，包含导航、' + c.web + '与主操作。' + c.responsive + '。',
      c.interaction +
        '，明确成功状态与键盘焦点' +
        (app ? '，触控区至少 44pt' : '') +
        '，正文对比度 ≥4.5:1，支持减少动效。',
      visual + '。一级/二级/正文 ' + type + '，行高 1.6。',
      columns +
        ' 栏，栏距 ' +
        gap +
        unit +
        '，' +
        (app ? '页边距 16pt，' : '') +
        '间距单位 ' +
        space +
        unit +
        '，圆角 ' +
        radius +
        unit +
        '。',
      '字色 ' + ink + '，底色 ' + paper + '，强调 ' + accent + '。' + effects,
    ].join('')
  }
  function shot(s, motion, en, custom) {
    const { seconds, change, framing } = s.shot
    const zh = custom ? '由环境展开，以主体细节收尾，' + change.split('，').at(-1) : change
    const style = custom ? s.name + '，' + s.blend.zh + '，' + framing + '，' + s.light : s.positive.zh
    return en
      ? s.en +
          ', ' +
          (custom ? s.blend.en + ', ' + s.shot.treatment : s.positive.en.slice(s.en.length + 2)) +
          '. ' +
          seconds +
          's single continuous take, ' +
          moves[motion][1] +
          ' only. Hold the final beat.'
      : style + '。' + seconds + ' 秒连续镜头，仅用' + moves[motion][0] + '。' + zh + '，尾拍停稳。'
  }
  function brief(s, en = false) {
    const l = en ? 'en' : 'zh'
    let p = s.positive[l]
    if (s.shot) p = shot(s, s.shot.motion, en, false)
    if (s.tokens)
      p =
        uiBrief({ ui: s.id, target: 'web' }, en) +
        (en ? ' App: ' + s.components.appEn + '.' : ' App 使用' + s.components.app + '。')
    return (
      p +
      (en ? '\nPalette: ' : '\n色板 ') +
      s.palette.join(' ') +
      (en ? '\nAvoid ' : '\n避免') +
      s.avoid[l] +
      (en ? '.' : '。')
    )
  }
  function compose(x, en = false) {
    if (!valid(x)) throw Error('无效配方，请检查版本、目标与选项')
    const l = en ? 'en' : 'zh',
      v = byId[x.video],
      ui = ['web', 'app'].includes(x.target)
    const subject =
      (en ? x.subjectEn : x.subject).trim() ||
      (en ? x.subject : x.subjectEn).trim() ||
      (en ? 'Your subject' : '自选主体')
    const out = []
    if (ui) {
      out.push(uiBrief(x, en))
      const product = presets.some(
        ({ recipe: r }) => r.target === x.target && (subject === r.subject || subject === r.subjectEn),
      )
      const scope = en
        ? 'Artwork only, keep interface labels legible. Reference frame '
        : '以下仅限定配图，不限制界面文案。参考画幅 '
      if (product) out.push(subject)
      out.push(
        scope +
          x.ratio +
          (product
            ? ''
            : ' · ' +
              subject.replace(
                /。上方留白，无文字和印章|，无字|Open sky, no lettering or seals|, no text|, no lettering/g,
                '',
              )),
      )
    } else {
      out.push((en ? 'Create a ' : '创作 ') + x.ratio + ' ' + targets[x.target][+en] + ' · ' + subject)
    }
    for (const s of [byId[x.art], byId[x.medium]])
      if (s) out.push((en ? s.en : s.name) + ' · ' + s.blend[l])
    out.push([moods[x.mood][en ? 2 : 1], frames[x.frame][en ? 2 : 1]].join(en ? ', ' : '，'))
    if (v)
      out.push(
        x.target === 'video'
          ? shot(v, x.motion, en, true)
          : en
            ? 'Lighting only: ' + v.en + ', ' + v.shot.lighting
            : '只取光色，' + v.name + '，' + v.light,
      )
    if (x.ui && !ui) out.push(uiBrief(x, en))
    const colors = palette(x)
    if (!/伞|umbrella/i.test(subject)) colors.pop()
    out.push((en ? 'Image palette: ' : '图像用色 ') + colors.join(' '))
    const negatives = Object.keys(layers)
      .map((k) => (x[k] === 'I03' ? (en ? 'over-retouching' : '过度修饰') : byId[x[k]]?.avoid[l]))
      .filter(Boolean)
    if (negatives.length)
      out.push((en ? 'Avoid ' : '避免') + [...new Set(negatives)].join(en ? ', ' : '、'))
    return out.map((line) => line.replace(/[.。]+$/, '') + (en ? '.' : '。')).join('\n')
  }
  const empty = () => ({ version: 1, favorites: [], notes: {}, recipes: [] })
  function validateProfile(x) {
    const okId = (id) => has(byId, id)
    return (
      exact(x, empty()) &&
      x.version === 1 &&
      Array.isArray(x.favorites) &&
      x.favorites.every(okId) &&
      new Set(x.favorites).size === x.favorites.length &&
      plain(x.notes) &&
      Object.entries(x.notes).every(
        ([id, n]) =>
          okId(id) &&
          exact(n, { like: 0, keep: 0, url: 0, time: 0, image: 0 }) &&
          str(n.like, 1500) &&
          str(n.keep, 1500) &&
          str(n.url, 1200) &&
          (!n.url || /^https?:\/\/[^\s]+$/i.test(n.url)) &&
          str(n.time, 50) &&
          str(n.image, 160000) &&
          (!n.image || /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(n.image)),
      ) &&
      Array.isArray(x.recipes) &&
      x.recipes.length <= 200 &&
      x.recipes.every(
        (y) => exact(y, { name: 0, recipe: 0 }) && str(y.name, 60) && y.name.trim() && valid(y.recipe),
      ) &&
      new Set(x.recipes.map((y) => y.name)).size === x.recipes.length
    )
  }
  const api = {
    D,
    byId,
    targets,
    ratios,
    surfaces,
    base,
    valid,
    target,
    add,
    search,
    mix,
    palette,
    tokens,
    compose,
    brief,
    empty,
    validateProfile,
  }
  if (typeof module === 'object') module.exports = api
  else globalThis.Atlas = api
})(typeof module === 'object' ? require('./data/library.json') : globalThis.Library)

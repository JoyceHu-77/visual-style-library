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
  const characters = typeof module === 'object'
    ? require('./data/characters.json')
    : JSON.parse(document.getElementById('character-data').textContent)
  const index = (rows) => Object.fromEntries(rows.map((s) => [s.id, s]))
  const roles = index(characters.roles)
  const designs = index(characters.styles)
  const samples = index(characters.samples)
  const shotDefaults = {
    role: 'custom', style: 'C01', seconds: 6,
    action: '略向一侧转动，流露好奇', actionEn: 'Turn gently to one side with curiosity',
    scene: '简洁的浅色背景，地面平整，环境安静',
    sceneEn: 'Quiet pale backdrop with an even floor',
  }
  function characterRecipe(id) {
    if (!has(samples, id) && id !== 'custom') throw Error('未知角色样张')
    const sample = samples[id], role = roles[sample?.role]
    const character = { ...shotDefaults }
    if (role) Object.assign(character, {
      style: sample.style, role: role.id, action: role.action.zh, actionEn: role.action.en,
    })
    return {
      ...base, art: '', medium: '', video: '', motion: 'lock', ui: '', surface: '',
      frame: 'center', ratio: '1:1', mood: 'quiet', target: 'image',
      subject: role?.identity.zh || '', subjectEn: role?.identity.en || '', character,
    }
  }
  // Editing a sample identity must also unlink its action, anatomy and translated text.
  function editIdentity(x, field, value) {
    if (x.character.role !== 'custom') {
      x.character = { ...shotDefaults, style: x.character.style, seconds: x.character.seconds }
      x.subject = x.subjectEn = ''
    }
    x[field] = value
    if (field === 'subject') x.subjectEn = ''
  }
  function validCharacter(x) {
    const c = x.character
    return exact(c, shotDefaults) && has(designs, c.style) &&
      (c.role === 'custom' || (has(roles, c.role) &&
        x.subject === roles[c.role].identity.zh && x.subjectEn === roles[c.role].identity.en)) &&
      [4, 6, 8, 10, 12].includes(c.seconds) &&
      ['action', 'actionEn', 'scene', 'sceneEn'].every((key) => str(c[key], 400))
  }
  function valid(x) {
    const character = plain(x) && has(x, 'character')
    return (
      (character ? exact(x, { ...base, character: 0 }) && validCharacter(x) : exact(x, base)) &&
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
      (character ? has(moves, x.motion) :
        x.target === 'video' ? !!x.video && has(moves, x.motion) : x.motion === '') &&
      (!['web', 'app'].includes(x.target) || !!x.ui)
    )
  }
  function target(x, t) {
    if (x.character) {
      if (['web', 'app'].includes(t))
        return { ...x, target: t, ui: x.ui || 'U01', ratio: t === 'app' ? '9:16' : '16:9' }
      return { ...x, target: t }
    }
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
    if (x.character) {
      if (['web', 'app'].includes(x.target))
        return uiBrief(x, en) + (en ? '\nArtwork direction only. ' : '\n以下仅限定配图。') +
          characterPrompt(x, 'image', en)
      return characterPrompt(x, x.target, en)
    }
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
  function characterSearch(q = '') {
    const norm = (v) => v.toLowerCase().replace(/[\s_-]/g, '')
    const words = q.trim().split(/\s+/).map(norm)
    return characters.samples.filter(({ id, role, style }) => {
      const r = roles[role], s = designs[style]
      const terms = norm([id, 'IP 角色 形象 character', r.name, r.en, r.kind,
        r.identity.zh, r.identity.en, ...r.keywords, s.name, s.en, ...s.keywords,
        s.usage, s.shape.zh, s.color.zh, s.material.zh].join(' '))
      return words.every((w) => terms.includes(w))
    })
  }
  function characterPrompt(x, kind, en = false) {
    if (!valid(x) || !x.character || !['image', 'video', 'sheet'].includes(kind))
      throw Error('无效角色配方或输出类型')
    const c = x.character, s = designs[c.style], r = roles[c.role]
    const l = en ? 'en' : 'zh', pick = (zh, english) => en ? english : zh
    const text = (zh, english) => pick(zh, english).trim() || pick(english, zh).trim()
    const video = kind === 'video', sheet = kind === 'sheet'
    const identity = text(x.subject, x.subjectEn)
    if (!identity) return pick('请先填写角色身份', 'Enter a character identity first')
    const lock = r?.lock[l] || pick(
      '保持以上身份、外形、固有色与标志细节，同一角色的各部位数量与连接方式不变',
      'Keep this identity, silhouette, colors, distinguishing marks, part count and connections consistent')
    const action = text(c.action, c.actionEn) || shotDefaults['action' + (en ? 'En' : '')]
    const scene = text(c.scene, c.sceneEn) || shotDefaults['scene' + (en ? 'En' : '')]
    const out = [
      sheet ? pick('绘制横版 3:2 单角色设定表', 'Draw a landscape 3:2 model sheet of one character') :
        video ? pick('创作 ' + x.ratio + ' 视频，' + c.seconds + ' 秒连续单镜头',
          'Create a ' + x.ratio + ' video in a single continuous ' + c.seconds + '-second take') :
          pick('创作 ' + x.ratio + ' 单幅角色图', 'Create a single ' + x.ratio + ' character image'),
      pick('固定身份 · ', 'Identity · ') + identity, lock,
      [pick(s.name, s.en), s.shape[l], s.color[l], s.material[l]].join(pick('，', '. ')),
    ]
    const layers = [byId[x.art], byId[x.medium]].filter(Boolean)
    if (layers.length) out.push(
      pick('辅助风格仅影响环境与表面处理，保留主体识别色和轮廓 · ',
        'Secondary influences on setting and finish only, preserve signature colors and silhouette · ') +
      layers.map((v) => pick(v.name, v.en) + ' · ' + v.blend[l]).join(' / '))
    if (sheet) {
      out.push(
        pick('纯浅底，均匀漫射光，无透视夸张。上排依次画同一角色正面、完整侧面与背面全身像，等高，共用基线，姿势中性，留足间距',
          'Plain light background, even diffusion, minimal perspective. Top row, equally spaced full front, profile and back views of the same character at equal scale on one baseline, neutral pose'),
        pick('下排画四个等大表情特写，平静、开心、惊讶、困惑。保持各视图比例和标记位置对应，不加文字、道具或其他角色',
          'Bottom row, four equal close-ups showing calm, joy, surprise and confusion. Align proportions and markings across views. No text, props or extra characters'))
    } else {
      const shot = byId[x.video]
      out.push([scene, moods[x.mood][en ? 2 : 1], frames[x.frame][en ? 2 : 1],
        x.frame === 'close' ? pick('主要识别点入镜', 'keep key identifiers in view') :
          pick('平视全身，四周留出活动空间', 'eye-level full view with room to move')].join(pick('，', ', ')))
      if (shot) out.push(pick('电影光色 · ', 'Film treatment · ') +
        pick(shot.name + '，' + shot.light, shot.en + ', ' + shot.shot.lighting))
      if (video) {
        const end = c.seconds - 1
        out.push(
          pick('全程仅用' + moves[x.motion][0], 'Camera throughout · ' + moves[x.motion][1] + ' only'),
          pick('起始 0–1 秒，稳住自然姿势，重心有支撑',
            'Start 0–1s, hold a natural balanced pose'),
          pick('中段 1–' + end + ' 秒，', 'Middle 1–' + end + 's, ') + action,
          pick('结束 ' + end + '–' + c.seconds + ' 秒，动作减速收住，保持最后姿势',
            'End ' + end + '–' + c.seconds + 's, ease to rest and hold the final pose'),
          r?.anatomy[l] || pick('动作沿自身结构展开，保持支撑点稳定',
            'Move according to the described anatomy and keep support points steady'),
          s.motion[l],
          pick('各帧保持同一身份、比例和标记，遮挡后仍一致。避免切镜、闪烁、滑步、增减肢体或局部融化',
            'Maintain identity, proportions and markings across frames and occlusions. No cuts, flicker, sliding contacts, changing limb count or melting parts'))
      } else {
        // Keep v1 recipes unchanged. Only the original action maps to the built-in still pose.
        const preset = r && (action === r.action.zh || action === r.action.en)
        out.push(preset
          ? pick('姿态与神情 · ', 'Pose and expression · ') + r.pose[l]
          : pick('只画以下动作中的一个瞬间 · ', 'Capture a single instant of this action · ') + action)
      }
      if (x.ui && ['image','video'].includes(x.target)) out.push(uiBrief(x, en))
      if (layers.length || shot) out.push(pick('环境色参考 ', 'Environment palette ') +
        palette(x).slice(0, 5).join(' '))
    }
    out.push(pick('避免', 'Avoid ') + s.avoid[l])
    return out.map((line) => line.replace(/[.。]+$/, '') + pick('。', '.')).join('\n')
  }
  function characterPack(recipe) {
    if (!valid(recipe) || !recipe.character || !(recipe.subject.trim() || recipe.subjectEn.trim()))
      throw Error('请先填写角色身份')
    const { role, style } = recipe.character
    const reference = samples[style + '-' + role]
    const prompts = Object.fromEntries(['image','video','sheet'].map((kind) => [kind, {
      zh: characterPrompt(recipe, kind), en: characterPrompt(recipe, kind, true),
    }]))
    return {
      recipe, identity: { zh: recipe.subject, en: recipe.subjectEn }, style: designs[style],
      ...(reference ? { reference: reference.src, lock: roles[role].lock, anatomy: roles[role].anatomy } : {}),
      prompts,
    }
  }
  function characterLibrary() {
    return { ...characters, samples: characters.samples.map((s) => {
      const { recipe, prompts } = characterPack(characterRecipe(s.id))
      return { ...s, recipe, prompts }
    }) }
  }
  const empty = () => ({ version: 1, favorites: [], notes: {}, recipes: [] })
  function validateProfile(x) {
    const okId = (id) => has(byId, id)
    return (
      exact(x, empty()) &&
      x.version === 1 &&
      Array.isArray(x.favorites) &&
      x.favorites.every((id) => okId(id) || has(samples, id)) &&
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
        (y) => exact(y, { name: 0, recipe: 0 }) && str(y.name, 60) && y.name.trim() && valid(y.recipe) &&
          (!y.recipe.character || y.recipe.subject.trim() || y.recipe.subjectEn.trim()),
      ) &&
      new Set(x.recipes.map((y) => y.name)).size === x.recipes.length
    )
  }
  const api = {
    characters, roles, designs, samples, characterRecipe, editIdentity, characterPrompt,
    characterPack, characterSearch, characterLibrary,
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

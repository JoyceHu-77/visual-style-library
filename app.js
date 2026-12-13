'use strict'
const { D, byId, base, targets, compose, valid, validateProfile } = Atlas
const { esc, btn: B, icon: I, swatches, visual, ui, plate } = V
const $ = (q, el = document) => el.querySelector(q)
const main = $('main'),
  modal = $('#modal'),
  pop = $('#pop'),
  search = $('input[type=search]')
const profileKey = 'guanxiang.personal.v1',
  workKey = 'guanxiang.draft.v1'
const cats = { A: '艺术流派', I: '图片插画', V: '电影视频', U: '网站与 App' }
const initial = 'A01 I03 A02 V02 I02 A03 U01 I07 A05 V01 I10 I04 V14 U06 A08 I01 A06 V05 A04 U15'.split(
  ' ',
)
const order = [...initial, ...D.styles.map((s) => s.id).filter((k) => !initial.includes(k))]
let data = Atlas.empty(),
  x = { ...base },
  route,
  category = '',
  dense = false,
  shuffle = order,
  detailId,
  lang = 'zh',
  temporary = false
let list = [],
  savedY = 0,
  tipTimer
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const fav = (id) => data.favorites.includes(id)
const heart = (id) =>
  B('fav:' + id, fav(id) ? '取消收藏' : '收藏', 'heart', 'heart', false, 'aria-pressed="' + fav(id) + '"')
const title = (zh, en) => '<h1>' + zh + '<em>' + en + '</em></h1>'
const group = (label, html) => '<section><h3>' + label + '</h3>' + html + '</section>'
const line = (label, text) => '<p class="fact"><b>' + label + '</b><span>' + esc(text) + '</span></p>'
const close = B('close', '关闭', 'close', 'circle')
const read = (key, check, def) => {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return def
    const d = JSON.parse(raw)
    if (check(d)) return d
  } catch {}
  temporary = true
  return def
}
function toast(text) {
  ;(pop.open ? pop : modal.open ? modal : document.body).append($('#toast'))
  clearTimeout(tipTimer)
  $('#toast').textContent = text
  $('#toast').classList.add('show')
  tipTimer = setTimeout(() => $('#toast').classList.remove('show'), 2700)
}
function saveProfile(next) {
  if (!validateProfile(next)) {
    toast('格式不正确，请检查网址、配方数量或图片大小')
    return false
  }
  try {
    localStorage.setItem(profileKey, JSON.stringify(next))
  } catch {
    temporary = true
    toast('存储不可用或已满，本次仅临时保留，请导出备份')
  }
  data = next
  return true
}
function show(el, content, kind = '') {
  if (el.contains($('#toast'))) document.body.append($('#toast'))
  el.className = kind
  el.innerHTML = '<div class="dialog-inner">' + content + '</div>'
  if (!el.open) el.showModal()
  el.scrollTop = 0
}
async function copy(value) {
  try {
    if (!navigator.clipboard) throw Error()
    await navigator.clipboard.writeText(value)
    toast('已复制到剪贴板')
  } catch {
    show(
      pop,
      '<div class="row"><h2>请手动复制</h2>' +
        close +
        '</div><p>浏览器未开放剪贴板。按 ⌘C 或 Ctrl+C，手机上长按选择复制。</p><textarea readonly rows="9">' +
        esc(value) +
        '</textarea>',
      'small',
    )
    $('textarea', pop).select()
  }
}
const json = (v) => JSON.stringify(v, null, 2)
function download(v, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json(v)], { type: 'application/json' }))
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 15000)
}
function card(id) {
  if (Atlas.samples[id]) return characterCard(Atlas.samples[id], 'mine')
  const s = byId[id]
  return (
    '<article data-id="' +
    id +
    '"><div class="picture"><button class="artwork" aria-label="查看' +
    s.name +
    '" data-do="detail:' +
    id +
    '">' +
    visual(s) +
    '</button>' +
    heart(id) +
    (s.shot ? B('play', '播放', 'play', 'play', false, 'aria-pressed="false"') : '') +
    '<span class="badge">' +
    { museum: '馆藏原作', ai: 'AI 样张', ui: '界面示例', motion: '动态示意' }[s.preview.mode] +
    '</span></div>' +
    '<div class="caption"><button class="name" data-do="detail:' +
    id +
    '"><b>' +
    s.name +
    '</b><small>' +
    id +
    '　' +
    s.en +
    '</small></button>' +
    '<div class="actions">' +
    B('add:' + id, '加入组合', 'plus') +
    B('copy:' + id, '复制中文提示词', 'copy') +
    '</div></div></article>'
  )
}
function catalog() {
  main.innerHTML =
    '<div class="row pagehead">' +
    title('风格图鉴', 'Style Atlas') +
    '<span class="total"></span></div><div class="row bar"><div class="tabs" aria-label="风格分类"></div>' +
    '<div class="views">' +
    B('shuffle', '换一批', 'shuffle', '', true) +
    '<span></span>' +
    B('normal', '标准网格', 'grid') +
    B('dense', '紧凑网格', 'dense') +
    '</div></div><div class="ip-match"></div><div class="grid"></div>'
  filter()
}
function filter() {
  $('.tabs').innerHTML = Object.entries({ '': '全部', ...cats })
    .map(([id, name], i) =>
      B(
        'cat:' + id,
        name,
        ['', 'art', 'image', 'film', 'ui'][i],
        category === id ? 'active' : '',
        true,
        'aria-pressed="' + (category === id) + '"',
      ),
    )
    .join('')
  const matches = Atlas.search(search.value, category)
  const related = search.value.trim() && Atlas.characterSearch(search.value).length
  $('.ip-match').innerHTML = related
    ? B('ip-results', '人物与 IP · ' + related + ' 个相关造型', 'arrow', 'sub', true) : ''
  $('.ip-match').insertAdjacentHTML('beforeend', MinimalView.match(search.value))
  list = shuffle.filter((id) => matches.includes(byId[id]))
  $('.total').textContent = '共 ' + list.length + ' 种风格'
  const grid = $('.grid')
  grid.classList.toggle('dense', dense)
  for (const [k, b] of [
    ['dense', dense],
    ['normal', !dense],
  ])
    $('[data-do="' + k + '"]').setAttribute('aria-pressed', b)
  grid.innerHTML =
    list.map(card).join('') ||
    '<div class="empty">没有匹配的风格。试试「水墨」或「黑色电影」。' + B('clear', '清空筛选') + '</div>'
}
function notes(id) {
  const n = data.notes[id] || {}
  return (
    '<form id="note"><h3>我的评价</h3><p class="dim">只存于当前浏览器，不随提示词或配方复制。</p>' +
    ['like', 'keep']
      .map(
        (k, i) =>
          '<label>' +
          ['喜欢什么', '想保留哪些细节'][i] +
          '<textarea name="' +
          k +
          '" maxlength="1500" rows="2">' +
          esc(n[k] || '') +
          '</textarea></label>',
      )
      .join('') +
    '<label>参考 URL<input type="url" name="url" placeholder="https://" maxlength="1200" value="' +
    esc(n.url || '') +
    '"></label>' +
    '<label>视频时间码<input name="time" placeholder="00:12 – 00:16" maxlength="50" value="' +
    esc(n.time || '') +
    '"></label>' +
    '<label>本地参考图 · 仅 JPG / PNG，最多 5 MB<input type="file" id="local-image" accept="image/png,image/jpeg"></label>' +
    '<div id="reference">' +
    (n.image ? '<img alt="个人参考图" src="' + n.image + '">' + B('remove-image', '移除图片') : '') +
    '</div>' +
    '<div class="buttons">' +
    B('note', '保存评价', '', 'primary') +
    B('erase', '清除评价') +
    '</div></form>'
  )
}
function detail(id) {
  detailId = id
  const s = byId[id],
    { shot, tokens, components } = s
  const orig = s.preview.mode === 'museum'
  const source = orig
    ? '博物馆公版原作 · CC0'
    : tokens
      ? '本地界面示例'
      : s.id === 'V19'
        ? '本地动态图形'
        : '预生成 AI 样张 · 非参考原作'
  show(
    modal,
    '<div class="detail"><div class="visual"><div class="picture">' +
      visual(s) +
      (shot ? B('play', '播放', 'play', 'play') : '') +
      B('large', '放大', 'zoom', 'zoom') +
      '</div><div class="row"><span class="dim">' +
      source +
      '</span><div>' +
      B('prev', '上一项', 'prev') +
      B('next', '下一项', 'next') +
      '</div></div>' +
      '<p class="ref">' +
      (orig ? '作品' : '参考') +
      '　<a href="' +
      esc(s.reference.url) +
      '" target="_blank" rel="noopener noreferrer">' +
      esc(s.reference.title) +
      ' ↗</a></p></div>' +
      '<div class="detailtext"><div class="row"><small>' +
      s.id +
      '　/　' +
      cats[s.category] +
      '</small>' +
      close +
      '</div><h2>' +
      s.name +
      '</h2><em>' +
      s.en +
      '</em>' +
      '<div class="buttons">' +
      B('add:' + id, '加入组合', 'plus', 'primary', true) +
      heart(id) +
      B('goto-note', '我的评价', 'pen', '', true) +
      '</div>' +
      line('特征', s.features) +
      line('构图', s.composition) +
      line('光感', s.light) +
      line('情绪', s.mood) +
      line('适用', s.usage) +
      line('避免', s.avoid.zh) +
      (shot
        ? group(
            '镜头脚本',
            line('运镜', D.moves[shot.motion][0] + ' · ' + shot.seconds + ' 秒') +
              line('起止', shot.change) +
              line('剪辑', shot.cut),
          )
        : '') +
      group('色板 · 点击复制', swatches(s.palette)) +
      (tokens
        ? group(
            '界面规范',
            line('字体', tokens.font + ' · ' + [tokens.h1, tokens.h2, tokens.body].join('/') + 'px') +
              line(
                '布局',
                tokens.columns + ' 栏 · 间距单位 ' + tokens.space + 'px · 圆角 ' + tokens.radius + 'px',
              ) +
              line('Web', components.web) +
              line('App', components.app) +
              line('响应', components.responsive) +
              line('操作', components.interaction + '，正文对比度 ≥4.5:1') +
              B('token:' + id, '复制设计令牌', 'copy', 'sub', true),
          )
        : '') +
      group(
        '提示词',
        '<div class="buttons">' +
          B('copy:' + id, '复制中文', 'copy', 'sub', true) +
          B('en:' + id, 'Copy EN', 'copy', 'sub', true) +
          B('raw:' + id, 'JSON') +
          '</div><details><summary>查看双语提示词</summary><p class="prompt">' +
          esc(Atlas.brief(s) + '\n\n' + Atlas.brief(s, true)) +
          '</p></details>',
      ) +
      notes(id) +
      '</div></div>',
    'details',
  )
  if (shot && !motion.matches) play($('.play', modal))
}
function mine() {
  const notes = Object.keys(data.notes)
  list = [...new Set([...data.favorites, ...notes])].filter((id) => byId[id])
  main.innerHTML =
    '<div class="row pagehead">' +
    title('我的', 'Collection') +
    '<div class="buttons">' +
    B('backup', '导出个人备份', 'down', 'sub', true) +
    B('restore', '导入备份', 'up', 'sub', true) +
    '</div></div>' +
    '<p class="dim">' +
    (temporary ? '存储异常，请及时导出备份。' : '') +
    '资料只保存在当前浏览器与地址下。双击文件、不同端口或浏览器间请使用备份迁移。备份包含收藏、配方、全部私密评价与参考图，请妥善保管。</p>' +
    group(
      '已存配方 · ' + data.recipes.length,
      '<div class="recipes">' +
        (data.recipes
          .map(
            ({ name, recipe: r }, i) =>
              '<div><b>' +
              esc(name) +
              '</b><small>' +
              targets[r.target][0] +
              ' · ' +
              esc(summary(r)) +
              '</small><div class="buttons">' +
              B('restoreRecipe:' + i, '打开', 'arrow', 'sub', true) +
              (r.character ? B('ip-restore:' + i, '编辑角色') : '') +
              B('delete:' + i, '删除') +
              '</div></div>',
          )
          .join('') ||
          '<p>在组合台命名保存后，可在这里恢复。' + B('mix', '去组合台', 'arrow', 'sub', true) + '</p>') +
        '</div>',
    ) +
    group(
      '写过评价 · ' + notes.length,
      '<div class="recipes">' +
        (notes
          .map(
            (id) =>
              '<div><b>' +
              byId[id].name +
              '</b><p>' +
              esc(
                (
                  data.notes[id].like ||
                  data.notes[id].keep ||
                  data.notes[id].url ||
                  data.notes[id].time ||
                  '本地参考图'
                ).slice(0, 100),
              ) +
              '</p>' +
              B('noted:' + id, '查看评价', 'pen', 'sub', true) +
              '</div>',
          )
          .join('') || '<p>打开任一风格详情，即可写下喜欢的地方。</p>') +
        '</div>',
    ) +
    group(
      '收藏 · ' + data.favorites.length,
      '<div class="grid">' +
        (data.favorites.map(card).join('') || '<p>点击作品右上角的心形即可收藏。</p>') +
        '</div>',
    )
}
function summary(r) {
  const c = r.character
  const prefix = c ? (Atlas.roles[c.role]?.name || '自定义角色') + ' · ' + Atlas.designs[c.style].name + ' × ' : ''
  return prefix + [r.art, r.medium, r.video, r.ui, r.surface]
    .filter(Boolean)
    .map((id) => byId[id].name)
    .concat(D.moods[r.mood][0])
    .join(' × ')
}
const select = (field, title, rows, blank = '') =>
  '<label>' +
  title +
  '<select data-field="' +
  field +
  '">' +
  (blank ? '<option value="">' + blank + '</option>' : '') +
  Object.entries(rows)
    .map(
      ([k, name]) =>
        '<option value="' + k + '" ' + (x[field] === k ? 'selected' : '') + '>' + name + '</option>',
    )
    .join('') +
  '</select></label>'
const choices = (group, filter = () => true) =>
  Object.fromEntries(D.styles.filter((s) => s.category === group && filter(s)).map((s) => [s.id, s.name]))
function studio() {
  const video = x.target === 'video',
    app = ['web', 'app'].includes(x.target)
  main.innerHTML =
    '<div class="row pagehead">' +
    title('组合台', 'Studio') +
    '<div class="buttons">' +
    B('ip-library', '人物与 IP', '', 'sub') +
    B('gallery', '预设画廊', 'grid', 'sub', true) +
    B('save', '保存配方', 'save', 'primary', true) +
    '</div></div>' +
    '<div class="studio"><aside><h3>输出目标</h3><div class="segment">' +
    Object.entries(targets)
      .map(([k, n]) =>
        B(
          'target:' + k,
          n[0],
          '',
          x.target === k ? 'active' : '',
          false,
          'aria-pressed="' + (x.target === k) + '"',
        ),
      )
      .join('') +
    '</div>' +
    '<div class="fields">' +
    select('art', '艺术流派', choices('A'), '不限定') +
    select('medium', '画面媒介', choices('I'), '不限定') +
    select('mood', '情绪光影', Object.fromEntries(Object.entries(D.moods).map(([k, m]) => [k, m[0]]))) +
    select('frame', '构图', Object.fromEntries(Object.entries(D.frames).map(([k, f]) => [k, f[0]]))) +
    select('ratio', '画幅', Object.fromEntries(Atlas.ratios.map((r) => [r, r]))) +
    select('video', video ? '视频美学' : '电影光色', choices('V'), video && !x.character ? '' : '不叠加') +
    (video
      ? select(
          'motion',
          '单一运镜',
          Object.fromEntries(Object.entries(D.moves).map(([k, m]) => [k, m[0]])),
        )
      : '') +
    select('ui', app ? '界面布局' : '图文排版', choices('U'), app ? '' : '不叠加') +
    (x.ui
      ? select(
          'surface',
          '叠加材质',
          choices('U', (s) => Atlas.surfaces.includes(s.id) && s.id !== x.ui),
          '沿用布局',
        )
      : '') +
    '</div>' +
    (x.character ? '<div class="ip-mix">' + B('ip-edit', '编辑角色、动作与镜头', 'pen', 'sub', true) +
      B('ip-detach', '退出角色模式') + '<small>改写示例身份会重置动作和场景。</small></div>' : '') +
    '<label>' + (x.character ? '固定身份' : '主体与场景') +
    '<textarea maxlength="800" data-field="subject" rows="3">' +
    esc(x.subject) +
    '</textarea></label>' +
    '<details ' +
    (!x.subject && x.subjectEn ? 'open' : '') +
    '><summary>英文主体 · 可选</summary><textarea aria-label="英文主体" maxlength="800" rows="3" data-field="subjectEn">' +
    esc(x.subjectEn) +
    '</textarea><p class="dim">修改中文主体会清空旧英文。留空时沿用中文原文。</p></details>' +
    '<div class="buttons">' +
    B('reset', '重置', 'reset', 'sub', true) +
    B('export', '导出', 'down', 'sub', true) +
    B('import', '导入', 'up', 'sub', true) +
    '</div></aside>' +
    '<div class="preview"><div class="row"><h2>' +
    summary(x) +
    '</h2>' +
    B('expand', '放大预览', 'zoom') +
    '</div><div class="stage"></div>' +
    '<div class="row footnote"><span>' +
    (x.character ? '角色参考 · 样张由 AI 预生成，组合与运镜只写入提示词，不实时渲染。' :
      '本地分层模拟 · 固定雨桥例景，主体仅写入提示词') + '</span>' +
    (video && !x.character ? B('play', '播放', 'play', 'sub', true) : '') +
    '</div>' +
    '<div class="palette"></div><div class="compare"></div></div>' +
    '<section class="result"><div class="row"><h3>生成提示词</h3><div class="segment">' +
    B('language:zh', '中文', '', lang === 'zh' ? 'active' : '') +
    B('language:en', 'EN', '', lang === 'en' ? 'active' : '') +
    '</div></div>' +
    '<div class="prompt"></div><div class="buttons">' +
    B('prompt', '复制提示词', 'copy', 'primary', true) +
    B('copyjson', '复制 JSON', 'copy', 'sub', true) +
    (x.ui ? B('tokens', '设计令牌', 'copy', 'sub', true) : '') +
    '</div></section></div>' +
    (x.character ? '' : '<div class="row presethead"><h2>同景三种画法</h2>' +
    B('gallery', '查看全部预设', 'arrow', 'sub', true) +
    '</div><div class="trip">' +
    galleryItems(0, 3) +
    '</div>')
  mount($('.stage'))
  output()
}
function mount(stage) {
  const web = ['web', 'app'].includes(x.target)
  if (x.character && !web) {
    stage.innerHTML = characterStage(x)
    return
  }
  stage.innerHTML =
    '<div class="canvasframe" style="--aspect:' +
    x.ratio.replace(':', '/') +
    ';--factor:' +
    x.ratio.split(':').reduce((a, b) => a / b) +
    '">' +
    (web ? ui(x, true) : '<div class="live"></div>') +
    '</div>'
  if (x.character) {
    const sample = activeSample(x)
    const feature = $('.feature', stage)
    feature.classList.add('ip-feature')
    feature.innerHTML = sample ? characterImage(sample) : '<b>自定义配图</b>'
    return
  }
  const el = $('.live', stage)
  if (el) Scene.draw(el, x)
  if (!web && x.ui) {
    const t = byId[x.ui].tokens
    $('.canvasframe', stage).insertAdjacentHTML(
      'beforeend',
      '<span class="typeSample ' + x.ui + '" style="--face:' + t.font + '">雨 橋　/　01</span>',
    )
  }
  if (!web && x.video === 'V19')
    $('.canvasframe', stage).insertAdjacentHTML('beforeend', '<div class="orbit"><i></i></div>')
  if (x.target === 'video' && !motion.matches) play($('[data-do=play]', stage.parentElement))
}
function output() {
  $('.result .prompt').textContent = compose(x, lang === 'en')
  $('.palette').innerHTML = swatches(
    Atlas.palette(x).slice(0, /伞|umbrella/i.test(x.subject + x.subjectEn) ? 6 : 5),
  )
  const matched = D.presets.findIndex(
    ({ recipe: r }) => r.subject === x.subject && r.subjectEn === x.subjectEn,
  )
  $('.compare').innerHTML =
    matched < 0 || x.character
      ? ''
      : '<button data-do="sample:' +
        matched +
        '">' +
        plate(matched) +
        '<span><b>' +
        D.presets[matched].name +
        '</b><br>原预设参考 · 预生成 AI 样张</span>' +
        I('zoom') +
        '</button>'
  try {
    localStorage.setItem(workKey, json(x))
  } catch {
    temporary = true
  }
}
function applyPreset(recipe) {
  if (!x.character) return recipe
  const { art, medium, mood, frame, ratio, video, motion, target } = recipe
  return { ...x, art, medium, mood, frame, ratio, video, motion: motion || x.motion,
    target: target === 'video' ? 'video' : 'image' }
}
function galleryItems(start, end) {
  return D.presets
    .slice(start, end)
    .map(({ name, recipe }, n) => {
      const i = n + start
      return (
        '<article><button data-do="sample:' +
        i +
        '" aria-label="放大' +
        name +
        '">' +
        plate(i) +
        '</button><h3>' +
        name +
        '</h3><small>' +
        summary(recipe) +
        '</small><div class="buttons">' +
        B('preset:' + i, '套用', 'arrow', 'primary', true) +
        B('presetZh:' + i, '中文', 'copy', 'sub', true) +
        B('presetEn:' + i, 'EN', 'copy', 'sub', true) +
        '</div></article>'
      )
    })
    .join('')
}
function gallery() {
  show(
    modal,
    '<div class="row"><h2>预设画廊</h2>' +
      close +
      '</div><p>预先生成的 AI 样张 · 点图可放大。' +
      (x.character ? '套用和复制均保留角色与动作，只叠加图片或视频参数。' : '套用后以固定雨桥模拟参数。') +
      '</p>' + B('ip-library', '人物与 IP 预设', 'arrow', 'sub', true) +
      '<h3>同景三种画法</h3><div class="trip">' +
      galleryItems(0, 3) +
      '</div><h3>六种创作用途</h3><div class="trip">' +
      galleryItems(3, 9) +
      '</div>',
    'gallery',
  )
}
function sample(i) {
  show(
    pop,
    '<div class="row"><h2>' +
      D.presets[i].name +
      '</h2>' +
      close +
      '</div><p>预生成 AI 样张 · ' +
      summary(D.presets[i].recipe) +
      '</p><div class="sample">' +
      plate(i) +
      '</div><div class="buttons">' +
      B('preset:' + i, x.character ? '保留角色套用' : '套用配方', '', 'primary') +
      B('presetZh:' + i, '复制中文') +
      B('presetEn:' + i, 'Copy EN') +
      B('whole:' + i, '查看整图') +
      '</div>',
    'art-pop',
  )
}
function guide() {
  const index = [
    '艺术流派',
    '插画媒介',
    '摄影光影',
    '电影视频',
    '运镜动效',
    '界面设计',
    '配色',
    '字体排版',
    '提示词',
    '个人风格',
  ]
  show(
    modal,
    '<div class="row"><h2>图鉴索引</h2>' +
      close +
      '</div><p>点作品看原图、出处与要点。卡片上的 ＋ 把选择带入组合台，复制图标取中文提示词。按 / 搜索，详情用方向键切换，Esc 关闭。</p><div class="index">' +
      index.map((s, i) => B('index:' + i, s)).join('') +
      '</div>' +
      group('人物与 IP', '<p>按角色比较十二种画法，或选一种画法并排看四个角色。点图可编辑身份、场景和镜头，下载参考，复制图片、视频或设定表提示词。用自定义角色时，填写整段身份。</p>' +
        B('ip-library', '打开角色库', 'arrow', 'sub', true)) +
      group(
        '用自己的主体创作',
        '<p>先选输出目标。流派控制色彩与造型，媒介控制表面，情绪改变光线。视频可指定一种运镜，网页与 App 可把布局和材质分开选择。模拟用于对比趋势，固定例景与界面文案不会随输入重绘。图鉴视频是静帧运动示意。</p>',
      ) +
      group(
        '离线资料',
        '<p>查看来源链接才需要联网。个人资料只保存在当前浏览器的当前文件或站点下，请在「我的」导出备份。导出配方只包含组合与主体。复制失败时可手动选择文本。</p>',
      ) +
      B('gallery', '打开预设画廊', 'arrow', 'primary', true),
    'small',
  )
}
function play(b) {
  const root = b.closest('.picture,.preview,.art-pop')
  if (!root) return
  const active = b.getAttribute('aria-pressed') !== 'true'
  root.classList.add('playing')
  root.classList.toggle('held', !active)
  const label = active ? '暂停' : '播放'
  b.setAttribute('aria-pressed', active)
  b.setAttribute('aria-label', label)
  b.title = label
  b.innerHTML = I(active ? 'pause' : 'play') + (b.classList.contains('sub') ? label : '')
}
function routeTo(name) {
  if (location.hash === '#' + name) render()
  else location.hash = name
}
function render() {
  modal.close()
  pop.close()
  const previous = route
  const [hash, sample, item] = location.hash.split('/')
  route = ['#mix', '#mine', '#characters'].includes(hash) ? hash.slice(1) : 'atlas'
  if (route === 'characters' && previous !== route) {
    search.value = characterQuery
    characterQuery = ''
  }
  if (previous === 'characters' && route !== previous) search.value = ''
  search.placeholder = route === 'characters' ? '搜索角色、画法…' : '搜索风格、关键词…'
  search.setAttribute('aria-label', route === 'characters' ? '搜索角色、画法' : '搜索风格')
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.setAttribute('aria-current', a.hash === '#' + route ? 'page' : 'false'))
  MinimalView.activate(route === 'characters' && sample === 'minimal', item)
  if (route === 'atlas') catalog()
  if (route === 'mix') studio()
  if (route === 'mine') mine()
  if (MinimalView.active) MinimalView.render()
  else if (route === 'characters') {
    characterGallery()
    if (Object.hasOwn(Atlas.samples, sample)) openCharacter(Atlas.characterRecipe(sample))
    if (sample === 'yuzu-window') characterExample()
  }
  window.scrollTo(0, route === 'atlas' ? savedY : 0)
}
function switchRecipe(r) {
  x = { ...r }
  if (!valid(x)) throw Error('无效配方')
  if (route === 'atlas') savedY = scrollY
  routeTo('mix')
}
function saveNote() {
  const form = $('#note')
  if (!form.reportValidity()) return
  const fields = Object.fromEntries(new FormData(form))
  const note = { ...fields, image: $('#reference img')?.getAttribute('src') || '' }
  if (!Object.values(note).some((v) => v.trim())) return toast('请填写评价或选择清除')
  if (saveProfile({ ...data, notes: { ...data.notes, [detailId]: note } })) {
    toast(temporary ? '仅临时保留，请导出备份' : '评价已保存')
    if (route === 'mine') mine()
  }
}
async function smallImage(file) {
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5242880) throw Error()
  const id = detailId
  const pic = await createImageBitmap(file)
  const c = document.createElement('canvas'),
    f = Math.min(1, 360 / Math.max(pic.width, pic.height))
  c.width = Math.max(1, Math.round(pic.width * f))
  c.height = Math.max(1, Math.round(pic.height * f))
  c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height)
  pic.close()
  const src = c.toDataURL('image/jpeg', 0.75)
  if (src.length > 160000 || detailId !== id || !$('#reference')) throw Error()
  $('#reference').innerHTML = '<img alt="个人参考图" src="' + src + '">' + B('remove-image', '移除图片')
}
function readFile(profile, character = false) {
  const f = document.createElement('input')
  f.type = 'file'
  f.accept = '.json'
  f.onchange = async () => {
    if (!f.files[0]) return
    try {
      if (f.files[0].size > (profile ? 7000000 : 20000)) throw Error()
      const value = JSON.parse(await f.files[0].text())
      if (profile) {
        if (!validateProfile(value)) throw Error()
        if (!confirm('备份会整体替换当前收藏、评价与已命名配方。建议先导出旧资料。确定替换？')) return
        if (saveProfile(value)) mine()
      } else {
        if (!valid(value) || (character && !value.character) ||
            (value.character && !(value.subject.trim() || value.subjectEn.trim()))) throw Error()
        if (character) openCharacter(value)
        else switchRecipe(value)
      }
      toast(temporary ? '已临时导入，请及时备份' : '导入成功')
    } catch {
      toast('导入失败，请检查文件大小、字段与版本。原数据已保留')
    }
  }
  f.click()
}
function guideLink(i) {
  modal.close()
  if (i === 6 || i === 7 || i === 4) {
    const id = ['', '', '', '', 'V01', '', 'A01', 'U01'][i]
    list = [id]
    detail(id)
    $('section', modal)?.scrollIntoView({ block: 'center' })
  } else if (i > 7) routeTo(i === 9 ? 'mine' : 'mix')
  else {
    search.value = i === 2 ? '摄影' : ''
    category = ['A', 'I', 'I', 'V', '', 'U'][i]
    savedY = 0
    routeTo('atlas')
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]')
  if (!b) return
  const [key, k] = b.dataset.do.split(':'),
    s = byId[k],
    p = D.presets[+k]
  if (key.startsWith('mini-')) return MinimalView.click(key, k)
  if (key.startsWith('ip-')) return characterAction(key, k)
  switch (key) {
    case 'close':
      b.closest('dialog').close()
      break
    case 'guide':
      guide()
      break
    case 'index':
      guideLink(+k)
      break
    case 'cat':
      category = k
      filter()
      $('.tabs [aria-pressed=true]').focus({ preventScroll: true })
      break
    case 'dense':
    case 'normal':
      dense = key === 'dense'
      filter()
      break
    case 'clear':
      category = ''
      search.value = ''
      filter()
      break
    case 'shuffle': {
      shuffle = [...order]
      for (let i = shuffle.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[shuffle[i], shuffle[j]] = [shuffle[j], shuffle[i]]
      }
      filter()
      break
    }
    case 'fav': {
      const next = fav(k) ? data.favorites.filter((v) => v !== k) : [k, ...data.favorites]
      saveProfile({ ...data, favorites: next })
      document.querySelectorAll('[data-do="fav:' + k + '"]').forEach((el) => {
        el.setAttribute('aria-pressed', fav(k))
        el.title = fav(k) ? '取消收藏' : '收藏'
        el.setAttribute('aria-label', el.title)
      })
      if (route === 'mine') mine()
      if (!temporary) toast(fav(k) ? '已收藏，可在「我的」找到' : '已取消收藏')
      break
    }
    case 'detail':
      detail(k)
      break
    case 'prev':
    case 'next':
      detail(list[(list.indexOf(detailId) + (key === 'next' ? 1 : -1) + list.length) % list.length])
      break
    case 'large': {
      const item = byId[detailId]
      show(
        pop,
        '<div class="row"><h2>' +
          item.name +
          '</h2>' +
          close +
          '</div><div class="big">' +
          visual(item) +
          '</div>' +
          (item.shot ? B('play', '播放', 'play', 'sub', true) : ''),
        'art-pop',
      )
      break
    }
    case 'noted':
      detail(k)
    // fall through
    case 'goto-note':
      $('#note textarea').focus()
      break
    case 'remove-image':
      $('#reference').innerHTML = ''
      $('#local-image').value = ''
      break
    case 'note':
      saveNote()
      break
    case 'erase':
      if (confirm('清除这条评价和本地参考图？')) {
        const notes = { ...data.notes }
        delete notes[detailId]
        saveProfile({ ...data, notes })
        if (route === 'mine') mine()
        detail(detailId)
        toast('已清除')
      }
      break
    case 'add':
      switchRecipe(Atlas.add(x, k))
      break
    case 'mix':
      routeTo('mix')
      break
    case 'copy':
    case 'en':
      copy(Atlas.brief(s, key === 'en'))
      break
    case 'raw':
      copy(json(s))
      break
    case 'token':
      copy(json(s.tokens))
      break
    case 'hex':
      copy(k)
      break
    case 'play':
      play(b)
      break
    case 'target':
      if (k !== x.target) {
        x = Atlas.target(x, k)
        studio()
        $('[data-do="target:' + k + '"]').focus({ preventScroll: true })
      }
      break
    case 'language':
      lang = k
      $('.result .segment')
        .querySelectorAll('button')
        .forEach((el) => el.classList.toggle('active', el === b))
      output()
      break
    case 'reset':
      if (x.character) {
        const { character, subject, subjectEn } = x
        switchRecipe({ ...Atlas.characterRecipe('custom'), character, subject, subjectEn })
      } else switchRecipe(base)
      break
    case 'save':
      if (x.character && !(x.subject.trim() || x.subjectEn.trim())) return toast('请先填写角色身份')
      show(
        pop,
        '<div class="row"><h2>保存配方</h2>' +
          close +
          '</div><label>配方名称<input id="recipeName" maxlength="60" value="' +
          esc(summary(x).slice(0, 60)) +
          '"></label>' +
          B('confirmSave', '确认保存', '', 'primary'),
        'small',
      )
      $('#recipeName').select()
      break
    case 'ipSave':
    case 'confirmSave': {
      const name = $('#recipeName').value.trim()
      if (!name) return toast('请填写配方名称')
      if (data.recipes.some((r) => r.name === name) && !confirm('替换同名配方？')) return
      if (
        saveProfile({
          ...data,
          recipes: [{ name, recipe: structuredClone(key === 'ipSave' ? draft : x) },
            ...data.recipes.filter((r) => r.name !== name)],
        })
      ) {
        pop.close()
        if (!temporary) toast('已保存到「我的」')
      }
      break
    }
    case 'restoreRecipe':
      switchRecipe(data.recipes[+k].recipe)
      break
    case 'delete':
      if (confirm('删除这份配方？')) {
        saveProfile({ ...data, recipes: data.recipes.filter((_, i) => i !== +k) })
        mine()
      }
      break
    case 'backup':
      download(data, 'guanxiang-personal-v1')
      break
    case 'export':
      if (x.character && !(x.subject.trim() || x.subjectEn.trim())) return toast('请先填写角色身份')
      download(x, 'guanxiang-recipe-v1')
      break
    case 'restore':
    case 'import':
      readFile(key === 'restore')
      break
    case 'tokens':
      copy(json(Atlas.tokens(x)))
      break
    case 'prompt':
      copy(compose(x, lang === 'en'))
      break
    case 'copyjson':
      copy(json(x))
      break
    case 'gallery':
      gallery()
      break
    case 'preset':
      switchRecipe(applyPreset(p.recipe))
      break
    case 'presetZh':
    case 'presetEn':
      copy(compose(applyPreset(p.recipe), key === 'presetEn'))
      break
    case 'sample':
      sample(+k)
      break
    case 'whole':
      show(
        pop,
        '<div class="row"><h2>AI 样张原图</h2>' +
          close +
          '</div><img class="whole" alt="预生成 AI 样张" src="assets/' +
          (+k < 3 ? 'triptych' : 'examples') +
          '.png">',
        'art-pop',
      )
      break
    case 'expand':
      show(
        pop,
        '<div class="row"><h2>' + (x.character ? '角色参考' : '本地模拟') + '</h2>' +
          close +
          '</div><div class="stage"></div>' +
          (x.target === 'video' && !x.character ? B('play', '播放', 'play', 'sub', true) : ''),
        'art-pop',
      )
      mount($('.stage', pop))
      break
    case 'demo': {
      const state = b.closest('.ui').classList.toggle('used')
      b.setAttribute('aria-pressed', state)
      b.dataset.before ||= b.textContent
      b.textContent = state ? (x.ui === 'U10' ? '播放 ▶' : '已完成 ✓') : b.dataset.before
      break
    }
  }
})
document.addEventListener('change', (e) => {
  const el = e.target,
    k = el.dataset.field
  if (el.id === 'local-image' && el.files[0])
    smallImage(el.files[0]).catch(() => toast('图片读取失败，请选择 5 MB 内的 JPG 或 PNG'))
  if (!k || el.tagName !== 'SELECT') return
  x[k] = el.value
  if (k === 'video' && x.target === 'video' && !x.character) x.motion = byId[x.video].shot.motion
  if (!x.ui || x.ui === x.surface) x.surface = ''
  studio()
  $('[data-field="' + k + '"]').focus({ preventScroll: true })
})
document.addEventListener('input', (e) => {
  const el = e.target
  if (el === search) {
    if (MinimalView.active) {
      MinimalView.find()
    } else if (route === 'characters') {
      characterGallery()
      window.scrollTo(0, 0)
    } else if (route !== 'atlas') {
      category = ''
      savedY = 0
      routeTo('atlas')
    } else {
      filter()
      window.scrollTo(0, 0)
    }
  } else if (el.matches('textarea[data-field]')) {
    if (x.character) {
      Atlas.editIdentity(x, el.dataset.field, el.value)
      $('[data-field=subject]').value = x.subject
      $('.preview h2').textContent = summary(x)
      mount($('.stage'))
    } else x[el.dataset.field] = el.value
    if (el.dataset.field === 'subject') x.subjectEn = $('[data-field=subjectEn]').value = ''
    output()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'recipeName')
    $('[data-do=confirmSave],[data-do=ipSave]', pop).click()
  if (e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey) return
  if (e.key === '/' && !modal.open && !pop.open) {
    e.preventDefault()
    search.focus()
  }
  if (pop.open || !modal.open) return
  if (modal.classList.contains('ip-dialog') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault()
    return characterAction(e.key === 'ArrowLeft' ? 'ip-prev' : 'ip-next')
  }
  if (!modal.classList.contains('details')) return
  if (['ArrowLeft', 'ArrowRight'].includes(e.key))
    $('[data-do="' + (e.key === 'ArrowLeft' ? 'prev' : 'next') + '"]', modal).click()
})
for (const d of [modal, pop])
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close()
  })
motion.addEventListener('change', () => {
  if (motion.matches)
    document.querySelectorAll('.playing [data-do=play][aria-pressed=true]').forEach(play)
})
// Character gallery and recipe editor. Keep the user's studio and character drafts separate.
const castKey = 'guanxiang.character.v1'
const { characters, designs, roles, samples } = Atlas
const designOptions = Object.fromEntries(characters.styles.map((s) => [s.id, s.id + ' · ' + s.name]))
let lastDraft = read(castKey, (r) => valid(r) && r.character, null)
let draft = null
let roleFilter = '', designFilter = '', characterQuery = '', embeddedImages
let previewKind = 'image', previewLang = 'zh'
const activeSample = (r) => samples[r.character.style + '-' + r.character.role]
function source(src, download = false) {
  // A file: link can navigate instead of downloading. Use the byte-identical mirror.
  if (location.protocol === 'file:' && !download) return src
  embeddedImages ??= { ...JSON.parse($('#character-images').textContent || '{}'),
    ...JSON.parse($('#minimal-images').textContent || '{}') }
  return embeddedImages[src] ? 'data:image/png;base64,' + embeddedImages[src] : src
}
function png(src) {
  const a = document.createElement('a')
  a.href = source(src, true)
  a.download = src.split('/').at(-1)
  a.click()
}
function characterImage(s) {
  return '<img src="' + source(s.src) + '" alt="' + roles[s.role].name + ' · ' +
    designs[s.style].name + '，AI 预生成单图">'
}
function characterStage(recipe) {
  const sample = activeSample(recipe)
  return sample ? '<div class="ip-stage">' + characterImage(sample) + '</div>' :
    '<div class="ip-placeholder"><b>自定义角色 · ' + designs[recipe.character.style].name +
    '</b><p>' + esc(recipe.subject || recipe.subjectEn || '请填写身份') +
    '</p><small>自定义身份仅写入提示词。请在生成工具中另附自己的参考图。</small></div>'
}
function characterCard(s, mode) {
  const role = roles[s.role], style = designs[s.style]
  const name = mode === 'role' ? style.name : role.name
  const caption = mode === 'role' ? style.id + '　' + style.en :
    mode === 'mine' ? style.name : role.kind + '　' + role.en
  return `<article class="ip-card" data-id="${s.id}"><div class="picture">
    <button class="artwork" aria-label="查看${role.name} · ${style.name}" data-do="ip-open:${s.id}">${characterImage(s)}</button>
    ${heart(s.id)}</div><div class="caption">
    <button class="name" data-do="ip-open:${s.id}"><b>${name}</b><small>${caption}</small></button>
    <div class="actions">${B('ip-quick:' + s.id, '复制中文图片提示词', 'copy')}${B('ip-png:' + s.id, '下载单图 PNG', 'down')}</div>
    </div></article>`
}
const ipSelect = (key, current, rows) =>
  '<select data-ip="' + key + '"' + (key === 'filter' ? ' aria-label="筛选画法"' :
    key === 'style' ? ' aria-label="角色画法"' : '') + '>' +
  Object.entries(rows).map(([v, label]) =>
    '<option value="' + v + '" ' + (String(current) === v ? 'selected' : '') + '>' + label + '</option>'
  ).join('') + '</select>'
function sheetLink(id) {
  const role = roles[id]
  return role?.sheet ? B('ip-sheet:' + id, role.name + '设定表 · ' + designs[role.sheet.style].name, 'image', 'ip-sheet', true) : ''
}
function characterGallery() {
  const rows = Atlas.characterSearch(search.value).filter((s) =>
    (!roleFilter || roleFilter === s.role) && (!designFilter || designFilter === s.style))
  const tabs = [['', '全部'], ...characters.roles.map((r) => [r.id, r.kind])]
  const buttons = tabs.map(([id, name]) =>
    B('ip-role:' + id, name, '', roleFilter === id ? 'active' : '', false, 'aria-pressed="' + (roleFilter === id) + '"')).join('')
  const grid = (items) => '<div class="grid ip-grid">' +
    items.map((s) => characterCard(s, roleFilter ? 'role' : 'all')).join('') + '</div>'
  const blocks = roleFilter ? grid(rows) : characters.styles.map((s) => {
    const group = rows.filter((item) => item.style === s.id)
    if (!group.length) return ''
    return `<div class="ip-series"><div class="ip-line">
      <small>${s.id}</small><h2>${s.name}</h2><em>${s.en}</em><span>${s.usage}</span>
      </div>${grid(group)}</div>`
  }).join('')
  const r = roles[roleFilter]
  main.innerHTML = `<div class="ip-top pagehead row">${title('人物与 IP', 'Character Atlas')}
    <div class="buttons"><span class="ip-resume">${lastDraft ? B('ip-resume', '继续编辑', 'pen', 'sub', true) : ''}</span>
    ${B('ip-example', '首帧案例', 'film', 'sub', true)}
    ${B('ip-import', '导入配方', 'up', 'sub', true)}${B('ip-custom', '自定义角色', 'plus', 'primary', true)}</div></div>
    ${MinimalView.portal(search.value)}
    <div class="row ip-bar"><div class="tabs" aria-label="按角色查看">${buttons}</div>
    <div class="ip-controls"><small><span class="ip-hint">点图编辑 · 复制图片、视频、设定表提示词　 /　</span>AI 预生成 · ${rows.length} 张</small>
      ${ipSelect('filter', designFilter, {'':'全部画法 · 12', ...designOptions})}
    </div></div>
    ${r ? `<div class="ip-bio"><div><h2>${r.name} <em>${r.en}</em></h2><p>${r.lock.zh}。</p></div>${sheetLink(roleFilter)}</div>` : ''}
    ${rows.length ? blocks : '<div class="empty">没有匹配的造型。' + B('ip-clear', '清空筛选') + '</div>'}
    <p class="ip-tip dim">点图可编辑角色，复制中英文图片、视频和设定表提示词。卡片上的复制按钮直接取中文图片提示词。</p>
    ${B('ip-data', '下载角色库 JSON', 'down', 'sub', true)}`
}
function saveDraft() {
  lastDraft = structuredClone(draft)
  try {
    localStorage.setItem(castKey, json(draft))
  } catch {
    temporary = true
    toast('角色草稿仅本次保留，请导出配方')
  }
  const resume = $('.ip-resume')
  if (resume && !resume.children.length) resume.innerHTML = B('ip-resume', '继续编辑', 'pen', 'sub', true)
}
function characterSheet(id) {
  const r = roles[id], sheet = r.sheet
  show(pop, `<div class="row"><h2>${r.name} · ${designs[sheet.style].name}</h2>${close}</div>
    <p>AI 预生成设定表 · 正面、侧面、背面与四种表情。用于确认身份与比例。做图生视频时，首帧请另选目标画法的单图。</p>
    <img class="whole" src="${source(sheet.src)}" alt="${r.name}三视图和表情">
    <div class="buttons">${B('ip-table:' + id, '下载设定表 PNG', 'down', 'primary', true)}</div>`, 'art-pop')
}
function characterExample() {
  const { name, src, video } = characters.example
  show(pop, `<div class="row"><h2>${name}</h2>${close}</div>
    <div class="ip-case"><img src="${source(src)}" alt="书店窗边的柚子与银杏叶">
    <div><small>AI 预生成首帧　/　动漫赛璐璐　/　9:16</small>
      <h3>用首帧做视频</h3>
      <p>将这张竖图放入生成工具的首帧输入，选择 6 秒、竖屏，附上视频提示词。</p>
      <div class="buttons">${B('ip-window', '下载首帧', 'down', 'primary', true)}
      ${B('ip-case:video', '视频中文', 'copy', 'sub', true)}${B('ip-case:videoEn', '视频 EN', 'copy', 'sub', true)}</div>
      <p class="ip-quote">${esc(video.zh)}</p>
      <h3>用设定表换场景</h3>
      <p>把多视图设定表作为角色外形参考，复制图片提示词，改写场景。生成单幅画面后再用作视频首帧。</p>
      <div class="buttons">${B('ip-table:yuzu', '下载设定表', 'down', 'sub', true)}
      ${B('ip-case:image', '图片中文', 'copy', 'sub', true)}${B('ip-case:imageEn', '图片 EN', 'copy', 'sub', true)}</div>
    </div></div>`, 'ip-case-dialog')
}
function designInfo(s) {
  return line('造型', s.shape.zh) + line('配色', s.color.zh) + line('质感', s.material.zh) +
    line('适用', s.usage) + line('动效', s.motion.zh) + line('避免', s.avoid.zh)
}
function updateCharacterPreview() {
  const sample = activeSample(draft), c = draft.character, r = roles[c.role], s = designs[c.style]
  $('.ip-heading', modal).textContent = (r?.name || '自定义角色') + ' · ' + s.name
  $('.ip-figure', modal).innerHTML = sample ?
    `<div class="picture"><button class="artwork" data-do="ip-zoom" aria-label="放大单图">${characterImage(sample)}</button>
      ${heart(sample.id)}${B('ip-zoom', '放大单图', 'zoom', 'zoom')}</div>
      <div class="row"><small>AI 预生成 · ${sample.id}</small>${B('ip-png:' + sample.id, '下载单图', 'down', 'sub', true)}</div>
      <div class="ip-links">${sheetLink(r.id)}
        ${sample.id === characters.example.sample ? B('ip-example','书店首帧案例','film','ip-sheet',true) : ''}
      </div>` :
    `<div class="ip-examples">${characters.samples.filter((item) => item.style === c.style).map(characterImage).join('')}</div>
      <p class="dim">AI 预生成画法示例。自定义身份只使用你的描述，示例角色不会进入提示词。</p>`
  $('.ip-facts', modal).innerHTML = designInfo(s) + (r ? line('体态', r.anatomy.zh) : '')
  updateCharacterText()
}
function updateCharacterText() {
  $('.ip-output', modal).textContent = Atlas.characterPrompt(draft, previewKind, previewLang === 'en')
  $('.ip-preview summary', modal).textContent = '查看提示词 · ' +
    ({image:'图片', video:'视频', sheet:'设定表'})[previewKind] + (previewLang === 'en' ? ' EN' : ' 中文')
}
function openCharacter(recipe) {
  draft = structuredClone(recipe)
  const c = draft.character
  previewKind = draft.target === 'video' ? 'video' : 'image'
  previewLang = 'zh'
  const area = (label, key, value, rows, hint = '') => `<label>${label}<textarea data-ip="${key}"
    rows="${rows}" placeholder="${hint}" maxlength="${key.startsWith('subject') ? 800 : 400}">${esc(value)}</textarea></label>`
  const option = (key, name, rows) => '<label>' + name + ipSelect(key, draft[key] ?? c[key], rows) + '</label>'
  const labels = (rows) => Object.fromEntries(Object.entries(rows).map(([k,v]) => [k, v[0]]))
  const copies = [['image','图片'],['video','视频'],['sheet','设定表']].map(([id,label]) =>
    '<div role="group" aria-label="' + label + '提示词"><b>' + label + '</b>' +
      B('ip-copy:' + id, '中文', 'copy', 'sub', true) +
      B('ip-en:' + id, 'EN', 'copy', 'sub', true) + '</div>').join('')
  show(modal, `<div class="row ip-head"><h2 class="ip-heading"></h2>${close}</div>
    <div class="ip-detail"><div class="ip-left"><div class="ip-figure"></div>
      <p class="dim">支持参考图时，选目标画法的单图作首帧，用设定表核对身份。每次只传同一角色，逐次检查细节。</p></div>
    <div class="ip-editor"><div class="ip-stylebar">${B('ip-prev', '上一画法', 'prev')}
      ${ipSelect('style', c.style, designOptions)}${B('ip-next', '下一画法', 'next')}</div>
    <div class="row ip-tool"><h3>复制提示词</h3>${B('ip-json', '复制 JSON', 'copy', 'sub', true)}</div>
    <div class="ip-copy">${copies}</div>
    <details class="ip-preview"><summary></summary><div class="buttons">
      ${B('ip-kind:image','图片')}${B('ip-kind:video','视频')}${B('ip-kind:sheet','设定表')}${B('ip-lang','中文 / EN')}</div>
      <p class="ip-output prompt"></p></details>
    <div class="buttons ip-buttons">${B('ip-mix', '带入组合台', 'mix', 'primary', true)}
      ${B('ip-save','保存配方','save','sub',true)}${B('ip-export','导出','down','sub',true)}</div>
    ${route !== 'mix' && ['image','video'].includes(x.target) && json(x) !== json(base)
        ? B('ip-layer', '沿用现有' + targets[x.target][0] + '组合的风格和镜头', 'arrow', 'ip-sheet', true) : ''}
    ${area('固定身份 · 换画法和镜头时保留', 'subject', draft.subject, 3, '姓名、物种与体态、面貌、颜色、衣着、标记和不变项')}
    <p class="dim">改写示例身份会切换到自定义，并重置动作和场景。修改中文会清空对应英文，未填译文时沿用原文。</p>
    <details class="ip-shot" ${c.role === 'custom' ? 'open' : ''}><summary>编辑动作、场景与镜头</summary>
    ${area('动作与表情','action',c.action,2)}
    <p class="dim">默认图片沿用样张姿态，视频使用完整动作。自填动作时，图片只取其中一个瞬间。</p>
    ${area('场景与氛围','scene',c.scene,2)}
    <div class="fields">${option('mood','情绪光影',labels(D.moods))}${option('frame','构图',labels(D.frames))}
      ${option('ratio','图片 / 视频画幅',Object.fromEntries(Atlas.ratios.map((q)=>[q,q])))}
      ${option('seconds','视频时长',{4:'4 秒',6:'6 秒',8:'8 秒',10:'10 秒',12:'12 秒'})}
      ${option('motion','视频 · 单一运镜',labels(D.moves))}
      ${option('target','带入组合台', {image:'图片',video:'视频',
        ...(['web','app'].includes(draft.target) ? { [draft.target]:targets[draft.target][0] } : {})})}</div>
      <p class="dim">设定表使用固定横幅、标准姿势与四种表情。</p></details>
    <details><summary>英文身份与镜头 · 可选</summary>${area('Identity','subjectEn',draft.subjectEn,4)}
      ${area('Action','actionEn',c.actionEn,2)}${area('Setting','sceneEn',c.sceneEn,2)}</details>
    <div class="ip-facts"></div></div></div>`, 'ip-dialog')
  updateCharacterPreview()
  if (recipe.character.role === 'custom' && (recipe.subject.trim() || recipe.subjectEn.trim())) saveDraft()
}
function changeDesign(value) {
  draft.character.style = value
  $('[data-ip=style]', modal).value = value
  updateCharacterPreview()
  saveDraft()
}
function characterAction(key, k) {
  if (key === 'ip-example') return characterExample()
  if (key === 'ip-window') return png(characters.example.src)
  if (key === 'ip-case') return copy(characters.example[k.replace('En', '')][k.endsWith('En') ? 'en' : 'zh'])
  if (key === 'ip-data') return download(Atlas.characterLibrary(), 'characters')
  if (key === 'ip-detach') {
    const { character, ...other } = x
    return switchRecipe(Atlas.target(other, other.target))
  }
  if (key === 'ip-library' || key === 'ip-results') {
    roleFilter = designFilter = ''
    characterQuery = key === 'ip-results' ? search.value : ''
    return routeTo('characters')
  }
  if (key === 'ip-role' || key === 'ip-clear') {
    roleFilter = k || ''
    designFilter = ''
    search.value = ''
    characterGallery()
    return
  }
  if (key === 'ip-custom') {
    const r = Atlas.characterRecipe('custom')
    r.character.style = designFilter || draft?.character.style || 'C01'
    openCharacter(r)
    $('[data-ip=subject]', modal).focus()
    return
  }
  if (key === 'ip-open') return openCharacter(Atlas.characterRecipe(k))
  if (key === 'ip-quick') return copy(Atlas.characterPrompt(Atlas.characterRecipe(k), 'image'))
  if (key === 'ip-png') return png(samples[k].src)
  if (key === 'ip-sheet') return characterSheet(k)
  if (key === 'ip-table') return png(roles[k].sheet.src)
  if (key === 'ip-import') return readFile(false, true)
  if (key === 'ip-restore') return openCharacter(data.recipes[+k].recipe)
  if (key === 'ip-resume') return openCharacter(lastDraft)
  if (key === 'ip-edit') return openCharacter(x)
  if (key === 'ip-zoom') {
    const s = activeSample(draft)
    return show(pop, '<div class="row"><h2>' + roles[s.role].name + ' · ' + designs[s.style].name +
      '</h2>' + close + '</div><div class="big">' + characterImage(s) + '</div>' +
      B('ip-png:' + s.id, '下载单图 PNG', 'down', 'sub', true), 'art-pop')
  }
  if (key === 'ip-next' || key === 'ip-prev') {
    const ids = Object.keys(designs)
    return changeDesign(ids[(ids.indexOf(draft.character.style) + ids.length + (key === 'ip-next' ? 1 : -1)) % ids.length])
  }
  if (key === 'ip-kind' || key === 'ip-lang') {
    if (key === 'ip-kind') previewKind = k
    else previewLang = previewLang === 'zh' ? 'en' : 'zh'
    return updateCharacterText()
  }
  if (!(draft.subject.trim() || draft.subjectEn.trim())) {
    $('[data-ip=subject]', modal).focus()
    return toast('请先填写角色身份')
  }
  if (key === 'ip-copy' || key === 'ip-en') {
    previewKind = k
    previewLang = key === 'ip-en' ? 'en' : 'zh'
    updateCharacterText()
    return copy($('.ip-output', modal).textContent)
  }
  if (key === 'ip-json') return copy(json(Atlas.characterPack(draft)))
  if (key === 'ip-export') return download(draft, 'guanxiang-' + draft.character.style + '-' + draft.character.role)
  if (key === 'ip-mix') return switchRecipe(structuredClone(draft))
  if (key === 'ip-layer') {
    const { character, subject, subjectEn } = structuredClone(draft)
    return switchRecipe({ ...x, character, subject, subjectEn, motion: x.motion || draft.motion })
  }
  if (key === 'ip-save') {
    show(pop, '<div class="row"><h2>保存角色配方</h2>' + close +
      '</div><label>配方名称<input id="recipeName" maxlength="60" value="' +
      esc(summary(draft).slice(0,60)) + '"></label>' + B('ipSave', '确认保存', '', 'primary'), 'small')
    $('#recipeName').select()
  }
}
document.addEventListener('change', (e) => {
  const { ip } = e.target.dataset, value = e.target.value
  if (!ip || e.target.tagName !== 'SELECT') return
  if (ip === 'filter') {
    designFilter = value
    if (value) roleFilter = ''
    characterGallery()
    return
  }
  if (ip === 'style') return changeDesign(value)
  if (ip === 'seconds') draft.character.seconds = Number(value)
  else draft[ip] = value
  updateCharacterText()
  saveDraft()
})
document.addEventListener('input', (e) => {
  const key = e.target.dataset.ip
  if (!key || e.target.tagName !== 'TEXTAREA') return
  const c = draft.character
  if (key === 'subject' || key === 'subjectEn') {
    Atlas.editIdentity(draft, key, e.target.value)
    if (c !== draft.character) {
      for (const field of ['action', 'actionEn', 'scene', 'sceneEn'])
        $('[data-ip=' + field + ']', modal).value = draft.character[field]
      updateCharacterPreview()
    }
    if (key === 'subjectEn') $('[data-ip=subject]', modal).value = draft.subject
  } else draft.character[key] = e.target.value
  if (!key.endsWith('En')) {
    const owner = key === 'subject' ? draft : draft.character
    owner[key + 'En'] = $('[data-ip=' + key + 'En]', modal).value = ''
  }
  updateCharacterText()
  saveDraft()
})

window.addEventListener('hashchange', render)
$('.search').insertAdjacentHTML('afterbegin', I('search'))
$('[data-do=guide]').innerHTML = I('help')
data = read(profileKey, validateProfile, data)
x = read(workKey, valid, x)
if (temporary) toast('本地数据不可读，已使用默认视图')
render()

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
    '</div></div><div class="grid"></div>'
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
  list = [...new Set([...data.favorites, ...notes])]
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
              summary(r) +
              '</small><div class="buttons">' +
              B('restoreRecipe:' + i, '打开', 'arrow', 'sub', true) +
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
  return [r.art, r.medium, r.video, r.ui, r.surface]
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
    select('video', video ? '视频美学' : '电影光色', choices('V'), video ? '' : '不叠加') +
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
    '</div><label>主体与场景<textarea maxlength="800" data-field="subject" rows="3">' +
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
    '<div class="row footnote"><span>本地分层模拟 · 固定雨桥例景，主体仅写入提示词</span>' +
    (video ? B('play', '播放', 'play', 'sub', true) : '') +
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
    '<div class="row presethead"><h2>同景三种画法</h2>' +
    B('gallery', '查看全部预设', 'arrow', 'sub', true) +
    '</div><div class="trip">' +
    galleryItems(0, 3) +
    '</div>'
  mount($('.stage'))
  output()
}
function mount(stage) {
  const web = ['web', 'app'].includes(x.target)
  stage.innerHTML =
    '<div class="canvasframe" style="--aspect:' +
    x.ratio.replace(':', '/') +
    ';--factor:' +
    x.ratio.split(':').reduce((a, b) => a / b) +
    '">' +
    (web ? ui(x, true) : '<div class="live"></div>') +
    '</div>'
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
    matched < 0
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
      '</div><p>预先生成的 AI 样张 · 点图可放大，套用后以固定雨桥模拟参数。</p><h3>同景三种画法</h3><div class="trip">' +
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
      B('preset:' + i, '套用配方', '', 'primary') +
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
  route = ['#mix', '#mine'].includes(location.hash) ? location.hash.slice(1) : 'atlas'
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.setAttribute('aria-current', a.hash === '#' + route ? 'page' : 'false'))
  if (route === 'atlas') catalog()
  if (route === 'mix') studio()
  if (route === 'mine') mine()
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
function readFile(profile) {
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
        if (!valid(value)) throw Error()
        switchRecipe(value)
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
      switchRecipe(base)
      break
    case 'save':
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
    case 'confirmSave': {
      const name = $('#recipeName').value.trim()
      if (!name) return toast('请填写配方名称')
      if (data.recipes.some((r) => r.name === name) && !confirm('替换同名配方？')) return
      if (
        saveProfile({
          ...data,
          recipes: [{ name, recipe: { ...x } }, ...data.recipes.filter((r) => r.name !== name)],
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
      switchRecipe(p.recipe)
      break
    case 'presetZh':
    case 'presetEn':
      copy(compose(p.recipe, key === 'presetEn'))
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
        '<div class="row"><h2>本地模拟</h2>' +
          close +
          '</div><div class="stage"></div>' +
          (x.target === 'video' ? B('play', '播放', 'play', 'sub', true) : ''),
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
  if (k === 'video' && x.target === 'video') x.motion = byId[x.video].shot.motion
  if (!x.ui || x.ui === x.surface) x.surface = ''
  studio()
  $('[data-field="' + k + '"]').focus({ preventScroll: true })
})
document.addEventListener('input', (e) => {
  const el = e.target
  if (el === search) {
    if (route !== 'atlas') {
      category = ''
      savedY = 0
      routeTo('atlas')
    } else {
      filter()
      window.scrollTo(0, 0)
    }
  } else if (el.matches('textarea[data-field]')) {
    x[el.dataset.field] = el.value
    if (el.dataset.field === 'subject') x.subjectEn = $('[data-field=subjectEn]').value = ''
    output()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'recipeName') $('[data-do=confirmSave]').click()
  if (e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey) return
  if (e.key === '/' && !modal.open && !pop.open) {
    e.preventDefault()
    search.focus()
  }
  if (pop.open || !modal.open || !modal.classList.contains('details')) return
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
window.addEventListener('hashchange', render)
$('.search').insertAdjacentHTML('afterbegin', I('search'))
$('[data-do=guide]').innerHTML = I('help')
data = read(profileKey, validateProfile, data)
x = read(workKey, valid, x)
if (temporary) toast('本地数据不可读，已使用默认视图')
render()

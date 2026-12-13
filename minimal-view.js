'use strict'
// Hash routes contain only public IDs. Local edits never enter the profile,
// character recipe, studio, URLs or the shared library download.
const MinimalView = (() => {
  const data = JSON.parse(document.getElementById('minimal-data').textContent)
  const index = new Map(data.samples.map((s) => [s.id, s]))
  const edits = new Map()
  const url = '#characters/minimal'
  let active = false, current, form = '', face = '', incoming = ''
  let view = 'image', lang = 'zh', pack
  const picture = (s) => `<img src="${source(s.src)}" alt="${s.name} · AI 预生成样图">`
  const label = (s) => data.forms[s.form].name + ' · ' + data.faces[s.face].name
  function filtered() {
    const list = Minimal.search(data, search.value, form, face)
    // Start each row with one example per family for side-by-side comparison.
    if (form || face || search.value) return list
    const groups = Object.keys(data.forms).map((key) => list.filter((s) => s.form === key))
    return groups[0].flatMap((_, i) => groups.map((group) => group[i]))
  }
  function match(q) {
    const count = q.trim() && Minimal.search(data, q).length
    return count ? B('mini-results', '极简与符号 · ' + count + ' 个相关形象', 'arrow', 'sub', true) : ''
  }
  function portal(q) {
    const count = q.trim() && Minimal.search(data, q).length
    if (q.trim() && !count) return ''
    return `<a class="mini-portal" href="${url}" data-do="mini-enter">
      <span class="mini-pair">${picture(index.get('M05'))}${picture(index.get('M01'))}</span>
      <span><strong>极简与符号</strong><small>${count ? count + ' 个相关形象' : '无五官剪纸人、火柴人等 16 种形象'}</small></span>
      <span>按造型和面部筛选</span>${I('arrow')}</a>`
  }
  function activate(next, id) {
    if (next && !active) {
      search.value = incoming
      incoming = form = face = ''
    }
    if (!next && active) search.value = ''
    active = next
    current = active && index.get(id?.toUpperCase())
    if (active) {
      search.placeholder = '搜无脸、火柴人、剪影…'
      search.setAttribute('aria-label', '搜索极简与符号')
    }
  }
  function tabs(key, title, choices, selected) {
    const rows = [['', { name:'全部' }], ...Object.entries(choices)]
    return `<div class="mini-axis" role="group" aria-label="${title}"><b>${title}</b><div class="tabs">${
      rows.map(([v, { name }]) => B('mini-' + key + ':' + v, name, '', selected === v ? 'active' : '',
        false, 'aria-pressed="' + (selected === v) + '"')).join('')}</div></div>`
  }
  function card(s) {
    return `<article class="mini-card" data-id="${s.id}">
      <div class="picture"><a class="artwork" href="${url}/${s.id}">${picture(s)}</a></div>
      <div class="caption"><a class="name" href="${url}/${s.id}"><b>${s.name}</b><small>${label(s)}</small></a>
      <div class="actions">${B('mini-quick:'+s.id, '复制中文图片提示词', 'copy')}${B('mini-png:'+s.id, '下载单图 PNG', 'down')}</div></div>
      <p>${s.use}</p></article>`
  }
  function gallery() {
    const rows = filtered()
    main.innerHTML = `<div class="row mini-nav"><a href="#characters">${I('prev')}人物与 IP</a>
      ${B('mini-data', '下载全部 JSON', 'down', 'sub', true)}</div>
      <div class="mini-head">${title('极简与符号', 'Minimal Figures')}
      <p>按造型和面部细节交叉筛选。只看到背影时，单独归入「背向遮挡」。</p></div>
      <div class="mini-controls">
        ${tabs('form','造型',data.forms,form)}${tabs('face','面部',data.faces,face)}
      </div>
      <div class="row mini-total"><small aria-live="polite">共 ${rows.length} 种 · AI 预生成样图</small>
      ${form || face || search.value ? B('mini-clear', '清空筛选', 'reset', '', true) : '<small>点图改动作，复制图片或视频提示词</small>'}</div>
      <div class="grid mini-grid">${rows.map(card).join('') ||
        '<div class="empty">没有匹配的形象，试试其他组合。' + B('mini-clear', '清空筛选') + '</div>'}</div>`
  }
  function input(key, name, original) {
    return `<label>${name}<textarea rows="1" maxlength="200" data-mini="${key}"
      placeholder="${esc(original)}">${esc(edits.get(current.id)?.[key] || '')}</textarea></label>`
  }
  function render() {
    if (!current) return gallery()
    const s = current
    const example = ['M01','M05'].includes(s.id)
    view = 'image'
    lang = 'zh'
    main.innerHTML = `<div class="row mini-nav"><a href="${url}">${I('prev')}返回重选</a>
      <div class="buttons">${B('mini-prev', '上一种', 'prev')}${B('mini-next', '下一种', 'next')}</div></div>
      <div class="mini-detail">
        <div class="mini-art">
          <button data-do="mini-zoom" aria-label="放大单图">${picture(s)}</button>
          <div class="row"><small>AI 预生成样图 · 仅作参考</small>${B('mini-png:'+s.id,'下载单图','down','sub',true)}</div>
          ${example ? B('mini-poses','无五官怎么表达情绪','image','mini-link',true) : ''}
        </div>
        <div class="mini-editor">
          <small>${s.id}　/　${label(s)}</small>
          <h1>${s.name}</h1>
          <p>${s.identity.zh}。</p>
          <p class="mini-rule">${s.rule.zh}</p>
          ${line('材质',s.medium.zh)}${line('表演',s.perform.zh)}${line('适合',s.use)}
          <div class="mini-fields">
            <div class="row"><b>换个情境</b>${B('mini-reset','恢复示例','reset','',true)}</div>
            ${example ? '<div class="buttons mini-emotions">' + data.expressions.rows.map((r,i) => B('mini-feel:'+i,r.name)).join('') + '</div>' : ''}
            ${input('action','动作 · 图片只取一个瞬间',s.action.zh)}
            ${input('scene','场景',s.scene.zh)}
            <details class="mini-en"><summary>另填英文动作与场景</summary>
              ${input('actionEn','Action',s.action.en)}${input('sceneEn','Setting',s.scene.en)}</details>
            <small class="mini-help">留空沿用示例。自填内容原样带入双语提示词，不自动翻译。修改仅在本页会话内保留。</small>
            <div class="mini-error" role="alert"></div>
          </div>
          <div class="ip-copy mini-copy">
            ${[['image','图片'],['video','视频']].map(([k,t]) =>
              `<div><b>${t}</b>${B('mini-zh:'+k,'复制中文','copy','sub',true)}${B('mini-en:'+k,'Copy EN','copy','sub',true)}</div>`).join('')}
            <div><b>单例</b>${B('mini-json','复制双语 JSON','copy','sub',true)}${B('mini-save','下载 JSON','down','sub',true)}</div>
          </div>
          <div class="mini-preview">
            <div class="row"><b>提示词预览</b><div class="buttons">
            ${B('mini-kind','切换为视频') }${B('mini-lang','EN')}</div></div>
            <pre></pre>
          </div>
        </div>
      </div>`
    update()
  }
  function update() {
    const fields = edits.get(current.id) || {}
    const issues = []
    for (const el of main.querySelectorAll('[data-mini]')) {
      const msg = Minimal.conflict(current, el.value)
      if (msg) issues.push(msg)
      el.setAttribute('aria-invalid', Boolean(msg))
    }
    pack = issues.length ? null : Minimal.pack(data, current, fields)
    for (const button of main.querySelectorAll('.mini-copy button')) button.disabled = !pack
    const error = $('.mini-error')
    error.innerHTML = issues.length ? esc(issues[0]) + ' ' + B('mini-fix','改用示例') : ''
    $('.mini-preview pre').textContent = pack ? pack.prompts[view][lang] : '请先修改与角色设定冲突的内容。'
    $('[data-do=mini-kind]').textContent = view === 'image' ? '看视频' : '看图片'
    $('[data-do=mini-lang]').textContent = lang === 'zh' ? 'EN' : '中文'
    $('.mini-preview b').textContent = (view === 'image' ? '图片' : '视频') + '提示词'
    for (const el of main.querySelectorAll('.mini-preview button')) {
      el.title = el.textContent
      el.setAttribute('aria-label',el.textContent)
    }
  }
  function change(fields) {
    edits.set(current.id, fields)
    for (const input of main.querySelectorAll('[data-mini]')) input.value = fields[input.dataset.mini] || ''
    update()
  }
  document.addEventListener('input', (e) => {
    const key = e.target.dataset.mini
    if (!current || !key) return
    const fields = edits.get(current.id) || {}
    fields[key] = e.target.value
    if (!key.endsWith('En')) {
      fields[key+'En'] = ''
      $('[data-mini='+key+'En]').value = ''
    }
    edits.set(current.id,fields)
    update()
  })
  function click(key, k) {
    if (key === 'mini-enter' || key === 'mini-results') {
      incoming = search.value
      if (key === 'mini-results') routeTo('characters/minimal')
      return
    }
    if (key === 'mini-data') return download(data, 'minimal')
    if (key === 'mini-png') return png(index.get(k).src)
    if (key === 'mini-quick') {
      const sample = index.get(k)
      if (!edits.has(k)) return copy(sample.prompts.image.zh)
      if (Object.values(edits.get(k)).some((v) => Minimal.conflict(sample, v)))
        return routeTo('characters/minimal/' + k)
      return copy(Minimal.pack(data, sample, edits.get(k)).prompts.image.zh)
    }
    if (!current) {
      if (key === 'mini-form') form = k
      if (key === 'mini-face') face = k
      if (key === 'mini-clear') form = face = search.value = ''
      gallery()
      $('[data-do="' + key + (k === undefined ? '' : ':' + k) + '"]')?.focus({preventScroll:true})
      return
    }
    if (key === 'mini-next' || key === 'mini-prev') {
      const found = filtered()
      const list = found.includes(current) && found.length > 1 ? found : data.samples
      const idx = (list.indexOf(current) + (key === 'mini-next' ? 1 : -1) + list.length) % list.length
      return routeTo('characters/minimal/' + list[idx].id)
    }
    if (key === 'mini-zoom') return show(modal, `<div class="row"><h2>${current.name}</h2>${close}</div>
      <div class="big">${picture(current)}</div><div class="buttons">${B('mini-png:'+current.id, '下载单图', 'down','primary',true)}</div>`, 'art-pop')
    if (key === 'mini-poses') return show(modal, `<div class="row"><h2>无五官怎么表达情绪</h2>${close}</div>
      <p>${data.expressions.guide}</p>
      <div class="mini-chart"><img src="${source(data.expressions.src)}" alt="火柴人和剪纸人的期待、失落、欢呼">
      <div>${data.expressions.rows.map((r,i) => `<div><p>${r[current.id].zh}</p>${B('mini-feel:'+i, '用「'+r.name+'」','','sub')}</div>`).join('')}</div></div>
      <div class="buttons">${B('mini-download','下载姿态对照图','down','primary',true)}</div>`,'art-pop mini-pop')
    if (key === 'mini-download') return png(data.expressions.src)
    if (key === 'mini-feel') {
      const {zh, en} = data.expressions.rows[k][current.id]
      if (modal.open) modal.close()
      change({...edits.get(current.id),action:zh,actionEn:en})
      return toast('已应用中英文动作')
    }
    if (key === 'mini-reset') return change({})
    if (key === 'mini-fix') {
      const fields = edits.get(current.id)
      for (const name of ['action','scene']) {
        if ([name,name+'En'].some((n) => fields[n] && Minimal.conflict(current, fields[n]))) {
          fields[name] = fields[name+'En'] = ''
        }
      }
      return change(fields)
    }
    if (key === 'mini-kind') view = view === 'image' ? 'video' : 'image'
    if (key === 'mini-lang') lang = lang === 'zh' ? 'en' : 'zh'
    if (key === 'mini-zh' || key === 'mini-en') {
      view = k
      lang = key.slice(-2)
      if (pack) copy(pack.prompts[view][lang])
    }
    if (key === 'mini-json' && pack) return copy(json(pack))
    if (key === 'mini-save' && pack) return download(pack, current.id)
    update()
  }
  function find() {
    if (current) return routeTo('characters/minimal')
    gallery()
    window.scrollTo(0,0)
  }
  return { get active() { return active }, render, activate, portal, match, click, find }
})()

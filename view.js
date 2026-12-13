const V = (() => {
  const paths = {
    search: 'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
    copy: 'M9 8h10q2 0 2 2v10q0 2-2 2H9q-2 0-2-2V10q0-2 2-2M16 5V4q0-2-2-2H5q-2 0-2 2v11q0 2 2 2',
    heart: 'M12 21 3.8 13C-2 6.6 6.2-.9 12 5.7 17.8-.9 26 6.6 20.2 13Z',
    plus: 'M12 4v16M4 12h16',
    close: 'M5 5l14 14M19 5 5 19',
    mix: 'M3 9l9-5 9 5-9 5zM3 13l9 5 9-5M3 17l9 5 9-5',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    dense:
      'M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4z',
    art: 'M4 15Q8 15 9 19Q8 23 2 21Z M7 14 18 3Q22 1 21 5L10 18Z',
    image: 'M3 4h18v16H3zM3 16l6-6 6 6 3-3 3 3M16 9h.1',
    film: 'M2 4h20v16H2ZM6 4v16M18 4v16M2 9h4M2 14h4M18 9h4M18 14h4M6 12h12',
    ui: 'M2 4h20v14H2zM7 22h10M12 18v4M2 8h20',
    shuffle: 'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-4M14 9q2-3 5-3h2m-3-3 3 3-3 3',
    help: 'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
    zoom: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
    play: 'M6 3l14 9-14 9Z',
    pause: 'M7 4v16M17 4v16',
    down: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    up: 'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
    reset: 'M4 6v6h6M4 12a8 8 0 1 1 2 5',
    save: 'M6 3h12v18l-6-4-6 4Z',
    prev: 'M14 5l-7 7 7 7',
    next: 'M10 5l7 7-7 7',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    check: 'M4 12l5 5 11-11',
    pen: 'M3 21l1-5L17 3l4 4L8 20Z',
  }
  const icon = (k) =>
    '<svg aria-hidden="true" class="i i-' + k + '" viewBox="0 0 24 24"><path d="' + paths[k] + '"/></svg>'
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    )
  const btn = (doIt, label, symbol = '', cls = '', show = false, attrs = '') =>
    '<button type="button" data-do="' +
    doIt +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '" class="' +
    cls +
    '" ' +
    attrs +
    '>' +
    (symbol ? icon(symbol) : '') +
    (!symbol || show ? label : '') +
    '</button>'
  const swatches = (colors) =>
    '<div class="colors">' +
    colors
      .map(
        (c) =>
          '<button style="--color:' +
          c +
          '" data-do="hex:' +
          c +
          '" title="复制 ' +
          c +
          '"><i></i>' +
          c +
          '</button>',
      )
      .join('') +
    '</div>'
  const img = (id) =>
    '<img loading="lazy" src="' + Atlas.byId[id].preview.src + '" alt="' + Atlas.byId[id].name + '">'
  const labels = [
    ['FORM.', '瑞士海报展', '01 — 12', '查看展览'],
    ['Still.', '山中来信', 'Essay Nº 12', '开始阅读'],
    ['LOUD!', '夏日音乐节', '08.24 / LIVE', '预订门票'],
    ['Cirrus', '云间漫游', '02:14 / 05:20', '继续播放'],
    ['Stereo', '模拟调频', 'FM   98.5', '调节音量'],
    ['Studio', '创作空间', '12 个项目', '查看全部'],
    ['Notes', '今日清单', '完成 4 / 6', '新建笔记'],
    ['The Edit', '沿海之夏', 'VOL. 03', '阅读全文'],
    ['Console', '访问概览', '24,816', '查看详情'],
    ['PULSE', '深夜频率', '03:12 / 04:40', '暂停'],
    ['DAY 07', '种下今天', '♥ ♥ ♡', '完成打卡'],
    ['Teams', '项目进展', '3 位成员', '新建项目'],
    ['BAU', '形式与功能', '1919—33', '参观展厅'],
    ['Focus', '专注时间', '25 : 00', '开始计时'],
    ['ÉTOILE', '海岸酒店', 'SINCE 1925', '预订客房'],
  ]
  function ui(x, interactive = false) {
    const id = x.ui,
      s = x.surface || id,
      t = Atlas.tokens(x),
      phone = x.ratio ? x.ratio.split(':').reduce((a, b) => a / b) < 0.92 : x.target === 'app'
    let [title, sub, info, cta] = labels[+id.slice(1) - 1]
    const article = x.art || x.medium || x.video
    const still = id === 'U01' && s === 'U02'
    if (still) [title, sub, info, cta] = ['Still.', '山水之间', 'READING / 01', '开始阅读']
    const widgets = {
      U01: '<b class="poster">Aa</b><em>Typografie</em>',
      U02: img('A03'),
      U03: img('I05'),
      U04: img('V04'),
      U05: '<div class="dial"></div>',
      U06: img('I08'),
      U07: img('I13'),
      U08: img('I03'),
      U09:
        '<div class="bars">' +
        [2, 6, 7, 5, 8, 4, 6, 9, 7, 9, 10].map((v) => '<i style="height:' + v * 10 + '%"></i>').join('') +
        '</div>',
      U10:
        '<svg class="waves" viewBox="0 0 400 140">' +
        Array.from(
          { length: 28 },
          (_, j) =>
            '<path stroke="' +
            Atlas.mix('#00FFFF', '#FF1F99', j / 28) +
            '" d="M0 74 Q40 ' +
            (16 + j * 4) +
            ' 85 72 T190 64 C255 ' +
            (-77 + j * 6) +
            ' 270 ' +
            (229 - j * 7) +
            ' 344 64 S376 86 400 66"/>',
        ).join('') +
        '</svg>',
      U11: img('I07'),
      U12: img('I13'),
      U13: '<b class="geo"></b>',
      U14: '<div class="dial">25</div>',
      U15: '<b class="fan">✦</b>',
    }
    const picture = interactive && article ? '<div class="live"></div>' : ''
    const content = picture || widgets[id]
    const html =
      '<div class="ui ' +
      id +
      ' skin-' +
      s +
      (phone ? ' phone' : '') +
      '" style="--ink:' +
      t.ink +
      ';--bg:' +
      t.paper +
      ';--accent:' +
      t.accent +
      ';--radius:' +
      t.radius +
      'px;--type:' +
      t.font +
      '">' +
      '<div class="topline"><strong>' +
      title +
      '</strong><small>' +
      (phone ? '●　•••' : '首页　　　发现') +
      '</small></div>' +
      '<div class="ui-body"><div class="feature">' +
      content +
      (picture && id === 'U10' ? widgets[id] : '') +
      '</div>' +
      '<div class="intro"><small>' +
      info +
      '</small><strong>' +
      (still ? title : sub) +
      '</strong>' +
      (id === 'U11' ? '<div class="steps">■ ■ ■ ■ □ □ □</div>' : '') +
      (interactive ? '<button data-do="demo">' + cta + '　→</button>' : '<span>' + cta + '　→</span>') +
      '</div>' +
      (id === 'U06'
        ? '<div class="tiles"><b>08<br><small>本周新增</small></b><b>64%<br><small>已完成</small></b></div>'
        : '') +
      '</div></div>'
    return '<div class="mock">' + html + '</div>'
  }
  function visual(s) {
    if (s.tokens) return ui({ ui: s.id })
    if (s.id === 'V19') return '<div class="kinetic"><i></i><b>ORBIT</b><em></em></div>'
    if (s.shot)
      return (
        '<div class="film" data-video="' +
        s.id +
        '" data-move="' +
        s.shot.motion +
        '" style="--duration:' +
        s.shot.seconds +
        's">' +
        img(s.id) +
        '<i></i></div>'
      )
    return img(s.id)
  }
  // Clip the exact source cell first. The outside frame may crop this cell further.
  const plate = (i) => {
    const sheet = i >= 3
    const size = sheet ? '300% 200%' : '300% 100%'
    const position = (i % 3) * 50 + '% ' + (i >= 6 ? '100%' : '0%')
    const asset = sheet ? 'examples' : 'triptych'
    return (
      '<span class="plate ' +
      (sheet ? 'sheet-six' : '') +
      '"><i style="background:url(assets/' +
      asset +
      '.png) ' +
      position +
      '/' +
      size +
      ' no-repeat"></i></span>'
    )
  }
  return { esc, btn, icon, swatches, visual, ui, plate }
})()

// Seeded, layered river study. Repaint only on selection changes.
const Scene = (() => {
  const { mix, palette } = Atlas
  function draw(host, x) {
    const [rw, rh] = x.ratio.split(':').map(Number),
      w = 1100,
      h = Math.round((w * rh) / rw)
    const a = x.art,
      m = x.medium,
      video = x.video
    let seed = 634
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let [ink, blue, haze, sand, white, red] = palette(x)
    let light = '#FFF3D3'
    const inkWash = a === 'A03' || m === 'I06',
      paint = ['A02', 'A05'].includes(a) || ['I04', 'I14'].includes(m)
    const hard = a === 'A08' || a === 'A17' || m === 'I08',
      mono = m === 'I09' || m === 'I12' || video === 'V01'
    if (mono) {
      ink = '#181919'
      blue = '#454741'
      haze = '#95968F'
      sand = '#CCCAC2'
      white = '#EFEFE2'
      light = white
    }
    const night =
      ['electric', 'tense', 'dramatic'].includes(x.mood) || ['V02', 'V09', 'V14'].includes(video)
    if (night) {
      white = mix(white, ink, 0.46)
      haze = mix(haze, ink, 0.45)
      light = x.mood === 'electric' ? '#6FFBFF' : '#FFB77D'
    }
    if (x.mood === 'warm') {
      white = '#FDE6AC'
      sand = '#F4AD78'
      haze = mix(haze, '#BC8CA3', 0.55)
    }
    if (inkWash) {
      white = '#F5F0E6'
      haze = mix(haze, white, 0.38)
    }
    const split = x.frame === 'space' ? 0.64 : x.frame === 'center' ? 0.44 : 0.49
    const river = h * split,
      scale = Math.min(1, h / 770),
      cx = x.frame === 'center' ? 550 : 733
    const cy = river + h * 0.13
    let c
    const sheet = () => {
      const e = document.createElement('canvas')
      e.width = w
      e.height = h
      host.append(e)
      c = e.getContext('2d', { willReadFrequently: true })
      c.lineJoin = 'round'
      return e
    }
    const gradient = (y, y1, ...colors) => {
      const g = c.createLinearGradient(0, y, 0, y1)
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
      return g
    }
    function shape(points, color, stroke, width = 1) {
      c.beginPath()
      for (const [xx, yy] of points) c.lineTo(xx, yy)
      if (color) {
        c.closePath()
        c.fillStyle = color
        c.fill()
      }
      if (stroke) {
        c.strokeStyle = stroke
        c.lineWidth = width
        c.stroke()
      }
    }
    const oval = (x, y, r, t, col, rot = 0) => {
      c.beginPath()
      c.ellipse(x, y, r, t, rot, 0, Math.PI * 2)
      c.fillStyle = col
      c.fill()
    }
    const cut = (on) => {
      const size = on ? (m === 'I02' ? 8 : m === 'I11' ? 19 : m === 'I10' ? 4 : 0) : 0
      c.shadowColor = '#140F0A68'
      c.shadowOffsetY = size * 0.64
      c.shadowOffsetX = size * 0.28
      c.shadowBlur = size
    }
    function grain() {
      const pixels = c.getImageData(0, 0, w, h),
        buf = pixels.data
      const power =
        m === 'I13' ? 1 : m === 'I05' || m === 'I10' || video === 'V05' ? 48 : m === 'I03' ? 11 : 29
      for (let i = 0; i < buf.length; i += 4)
        if (buf[i + 3]) {
          const f = (rand() - 0.5) * power
          buf[i] += f
          buf[i + 1] += f
          buf[i + 2] += f
        }
      c.putImageData(pixels, 0, 0)
    }
    function strokeTexture() {
      const step = m === 'I14' ? 4 : a === 'A05' ? 6 : 8
      const pixels = c.getImageData(0, 0, w, h).data
      for (let j = 0; j < h; j += step)
        for (let i = 0; i < w; i += step) {
          const k = (j * w + i) * 4
          if (pixels[k + 3] === 0) continue
          const d = rand() * 52 - 26
          const col = 'rgba(' + [0, 1, 2].map((t) => pixels[k + t] + d).join(',') + ',.67)'
          const ang = a === 'A05' ? Math.sin(i * 0.02 + j * 0.02) * 1.3 : j > river ? 0.05 : rand() - 0.65
          oval(
            i + rand() * step,
            j + rand() * step,
            step * (1 + rand()),
            step * (0.27 + rand() * 0.32),
            col,
            ang,
          )
        }
    }
    function cloudTree(tx, ty, sz, col) {
      c.save()
      c.translate(tx, ty)
      c.scale(sz, sz)
      shape(
        [
          [-3, 0],
          [-2, -34],
          [9, -69],
          [3, -96],
          [12, -70],
          [3, -34],
          [3, 0],
        ],
        col,
      )
      for (let i = 0; i < 7; i++) {
        const dx = (rand() * 35 * (i % 2 ? -1 : 1) * (8 - i)) / 6 + 5,
          dy = -38 - i * 10
        shape(
          [
            [5, dy + 20],
            [dx, dy + 5],
            [dx + 7, dy],
          ],
          null,
          col,
          2.3,
        )
        for (let j = 0; j < 9; j++)
          oval(dx + (rand() - 0.5) * 29, dy + rand() * 6, 8 + rand() * 8, 4 + rand() * 4, col)
      }
      c.restore()
    }
    function village() {
      for (let j = 0; j < 13; j++) {
        const tx = rand() * 480 - 15,
          ty = river - 20 - rand() * 30,
          sz = 0.45 + rand() * 0.54
        c.save()
        c.translate(tx, ty)
        c.scale(sz, sz)
        shape(
          [
            [-53, 5],
            [-53, -23],
            [45, -23],
            [45, 5],
          ],
          mix(white, sand, rand()),
          blue,
        )
        for (let i = -45; i < 41; i += 16)
          shape(
            [
              [i, 2],
              [i, -21],
            ],
            null,
            blue,
            2,
          )
        shape(
          [
            [-69, -21],
            [-44, -29],
            [-25, -50],
            [28, -50],
            [49, -29],
            [68, -20],
          ],
          ink,
        )
        shape(
          [
            [-59, -23],
            [-24, -49],
            [27, -49],
            [36, -25],
          ],
          blue,
        )
        c.restore()
      }
    }
    const sky = sheet()
    c.fillStyle = gradient(
      0,
      river,
      night ? ink : a === 'A01' ? blue : haze,
      white,
      x.mood === 'warm' ? sand : white,
    )
    c.fillRect(0, 0, w, h)
    const sunX = x.frame === 'center' ? 550 : 293,
      sunY = river * 0.41
    if (!inkWash) {
      const halo = c.createRadialGradient(sunX, sunY, 20, sunX, sunY, 330)
      halo.addColorStop(0, light + 'D3')
      halo.addColorStop(1, light + '00')
      c.fillStyle = halo
      c.fillRect(0, 0, w, river)
      cut(true)
      oval(sunX, sunY, 73, 73, a === 'A16' || a === 'A17' ? red : light)
      cut(false)
      if (a === 'A15') {
        c.fillStyle = ink
        c.fillRect(sunX - 41, sunY + 91, 82, 137)
        c.fillStyle = sand
        c.fillRect(sunX - 36, sunY + 96, 72, 129)
      }
    }
    for (let n = 0; n < 5; n++) {
      const freq = hard ? 95 : 6,
        pts = []
      let rise = 0
      for (let i = -15; i <= w + freq; i += freq) {
        rise = rise * 0.87 + (rand() - 0.5) * (inkWash ? 16 : 10)
        const y =
          river -
          scale *
            ((5 - n) * 45 + Math.sin(i * 0.013 + n * 3) * 21 + Math.cos(i * 0.006 + n * 2) * 38 + rise)
        pts.push([i, y])
      }
      const col = mix(white, blue, (inkWash ? 0.08 : 0.27) + n * 0.115)
      cut(true)
      shape([...pts, [w, river + 60], [0, river + 60]], col, a === 'A04' ? ink : null)
      cut(false)
      if (inkWash || a === 'A13' || m === 'I01') {
        c.globalAlpha = 0.09
        for (const [i, j] of pts)
          for (let k = 0; k < 7; k++)
            oval(i + rand() * 32, j + rand() * 60, rand() * 18, rand() * 32, inkWash ? blue : white, 0.55)
        c.globalAlpha = 1
      }
      if (hard)
        for (let j = 1; j < pts.length; j++)
          shape([pts[j - 1], pts[j], [pts[j][0] + 195, river]], mix(col, ink, rand() * 0.41))
      if (n === 2 || inkWash) {
        c.fillStyle = gradient(river - 170, river, white + '00', white + 'CF')
        c.fillRect(0, river - 170, w, 170)
      }
    }
    for (let i = 0; i < 65; i++)
      cloudTree(rand() * w, river, rand() * 0.7 + 0.15, i % 2 ? blue : mix(haze, blue, 0.45))
    for (let i = 0; i < 12; i++) cloudTree(rand() * 490, river - 30, 0.6 + rand() * 0.85, blue)
    village()
    cloudTree(100, river - 13, 1.85, ink)
    cloudTree(435, river - 18, 1.25, ink)
    shape(
      [
        [0, river - 49],
        [226, river - 25],
        [436, river - 38],
        [629, river - 9],
        [w, river - 36],
        [w, river + 5],
        [0, river + 8],
      ],
      blue,
    )
    c.fillStyle = gradient(river, h, inkWash ? white : haze, inkWash ? white : blue)
    c.fillRect(0, river, w, h - river)
    const reflection = document.createElement('canvas')
    reflection.width = w
    reflection.height = h
    reflection.getContext('2d').drawImage(sky, 0, 0)
    c.globalAlpha = 0.28
    for (let y = 0; y < h - river; y += 3)
      c.drawImage(reflection, 0, Math.max(0, river - y * 0.8), w, 3, rand() * 28 - 14, river + y, w, 4)
    c.globalAlpha = 1
    for (let i = 0; i < 1300; i++) {
      const xx = rand() * w,
        yy = river + rand() * (h - river)
      const bright = Math.abs(xx - sunX) < rand() * 135
      c.globalAlpha = bright ? 0.56 : rand() * 0.34
      const len = 6 + rand() * (m === 'I02' ? 130 : 68)
      shape(
        [
          [xx, yy],
          [xx + len * 0.52, yy - 1],
          [xx + len, yy + rand() * 2],
          [xx + len * 0.42, yy + rand() * 6],
        ],
        bright ? light : i % 2 ? white : ink,
      )
    }
    c.globalAlpha = 1
    if (paint) strokeTexture()
    grain()
    sheet()
    const top = (i) => cy + (hard ? Math.abs(i - cx) * 0.24 : Math.pow((i - cx) / 720, 2) * 210 * scale)
    const deck = mix(blue, ink, 0.77),
      rail = inkWash ? ink : mix(ink, '#874124', 0.35)
    for (let i = -50; i < 1180; i += 148) {
      const t = top(i)
      const foot = t + scale * (155 + rand() * 72)
      cut(true)
      shape(
        [
          [i - 10, t],
          [i + 9, t],
          [i + 13, foot],
          [i - 8, foot],
        ],
        deck,
      )
      cut(false)
      shape(
        [
          [i + 5, t + 84],
          [i + 123, top(i + 123) + 28],
        ],
        null,
        ink,
        9,
      )
      shape(
        [
          [i - 11, t],
          [i - 8, foot],
        ],
        null,
        sand,
        3,
      )
      for (let j = 0; j < 34; j++) {
        const yy = foot + j * 4,
          off = rand() * 28 - 15
        c.globalAlpha = rand() * 0.32
        shape(
          [
            [i + off - 13, yy],
            [i + off + 14, yy],
          ],
          null,
          ink,
          4,
        )
      }
      c.globalAlpha = 1
    }
    function span(y, thick, color, offset = 0) {
      let p = []
      for (let i = -80; i <= w + 80; i += 8) p.push([i, top(i) + y + offset])
      shape(p, null, color, thick)
    }
    for (let i = -30; i < w + 30; i += 79)
      shape(
        [
          [i, top(i) - 60],
          [i + 2, top(i) + 6],
        ],
        null,
        deck,
        6,
      )
    span(-52, 7, deck)
    span(-33, 4, deck)
    cut(true)
    span(18, 39, deck)
    cut(false)
    span(-1, 19, sand)
    span(5, 6, rail)
    for (let i = -10; i <= w + 20; i += 16)
      shape(
        [
          [i, top(i) - 10],
          [i + 9, top(i) + 7],
        ],
        null,
        rail,
        1,
      )
    span(24, 2, haze)
    span(37, 7, ink)
    // One figure, with a lacquered umbrella.
    c.save()
    c.translate(cx, cy)
    c.scale(scale, scale)
    shape(
      [
        [-9, -40],
        [-4, -19],
        [-20, -3],
        [-13, 0],
        [0, -8],
        [6, -35],
        [18, -3],
        [28, 0],
        [21, -9],
        [14, -46],
      ],
      ink,
    )
    cut(true)
    oval(3, -108, 14, 17, ink)
    shape(
      [
        [-8, -95],
        [-21, -69],
        [-15, -63],
        [-31, -26],
        [12, -21],
        [21, -30],
        [12, -55],
        [30, -66],
        [25, -78],
        [14, -92],
      ],
      ink,
    )
    cut(false)
    shape(
      [
        [-14, -77],
        [-4, -87],
        [-12, -48],
        [-23, -32],
      ],
      blue,
    )
    shape(
      [
        [27, -57],
        [5, -134],
      ],
      null,
      ink,
      3,
    )
    c.rotate(-0.23)
    c.translate(29, -108)
    c.fillStyle = gradient(-42, 4, '#F15026', '#BF2718', '#7A1816')
    c.beginPath()
    c.moveTo(-78, 3)
    c.quadraticCurveTo(-54, -37, 0, -38)
    c.quadraticCurveTo(55, -36, 77, 3)
    c.closePath()
    c.fill()
    for (let j = -7; j <= 7; j++)
      shape(
        [
          [0, -38],
          [j * 6, -24],
          [j * 10, 3],
        ],
        null,
        '#64190A98',
        1.3,
      )
    shape(
      [
        [-78, 3],
        [77, 3],
      ],
      null,
      '#8A251A',
      3,
    )
    c.restore()
    for (let i = -19; i <= w + 42; i += 79) {
      const t = top(i)
      shape(
        [
          [i, t + 29],
          [i, t - 48],
        ],
        null,
        rail,
        9,
      )
      shape(
        [
          [i - 4, t + 4],
          [i - 4, t - 48],
        ],
        null,
        sand,
        2,
      )
      oval(i, t - 48, 6, 3, sand)
    }
    span(-40, 8, rail)
    span(-44, 2, sand)
    span(-23, 4, rail)
    if (paint) strokeTexture()
    grain()
    sheet()
    // Near bank and etched rain.
    for (let i = 0; i < 100; i++) {
      const xx = i < 56 ? rand() * 255 - 38 : w + 60 - rand() * 180
      const len = (h / 6) * rand() + 23,
        dir = rand() - 0.63
      const col = i % 3 ? ink : sand
      const y = h + rand() * 46
      shape(
        [
          [xx, y],
          [xx + dir * len * 0.4 + 8, y - len * 0.65],
          [xx + dir * len, y - len],
          [xx + dir * len * 0.4, y - len * 0.65],
        ],
        col,
      )
      if (i % 3 === 1) oval(xx + dir * len, y - len, 3, 18, col, dir)
    }
    if (m === 'I05' || a === 'A16') {
      for (let i = 0; i < w; i += 9) for (let j = 0; j < h; j += 9) oval(i, j, 2, 2, ink + '60')
    }
    if (m === 'I09' || m === 'I12')
      for (let i = 0; i < w + h; i += 5)
        shape(
          [
            [i, 0],
            [i - h, h],
          ],
          null,
          ink + '55',
          m === 'I12' ? 2 : 1,
        )
    if (m === 'I10')
      for (let j = 0; j < 3; j++) {
        const p = []
        for (let i = 0; i < w; i += 12)
          p.push([i, j * river * 0.78 + 0.2 * river - i * 0.13 + rand() * 7])
        shape(p, null, white, 4)
      }
    if (!paint && !['I13', 'I05'].includes(m))
      for (let j = 0; j < 255; j++) {
        const xx = rand() * w,
          yy = rand() * h
        shape(
          [
            [xx, yy],
            [xx - 18, yy + 64],
          ],
          null,
          '#FFFFFF46',
          rand() * 1.4,
        )
      }
    if (['A09', 'A11', 'A10'].includes(a)) {
      c.strokeStyle = sand
      c.lineWidth = 3
      c.strokeRect(25, 25, w - 50, h - 50)
      for (const i of [42, w - 42])
        for (const j of [42, h - 42])
          for (let k = 0; k < 8; k++) oval(i, j, 23, 3, sand, (k * Math.PI) / 8)
    }
    if (m === 'I07')
      for (const el of host.children) {
        const temp = document.createElement('canvas')
        temp.width = 180
        temp.height = Math.round((h * 180) / w)
        temp.getContext('2d').drawImage(el, 0, 0, temp.width, temp.height)
        el.width = temp.width
        el.height = temp.height
        el.getContext('2d').drawImage(temp, 0, 0)
        el.style.imageRendering = 'pixelated'
      }
    host.classList.add('river')
    host.dataset.frame = x.frame
    host.dataset.move = x.motion
    host.dataset.video = x.video
    host.style.setProperty('--duration', (Atlas.byId[x.video]?.shot?.seconds || 6) + 's')
  }
  return { draw }
})()

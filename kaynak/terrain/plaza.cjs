// Royal Square. Shapes are drawn once on the offline terrain, underneath all actors.
module.exports = function plaza(c) {
  const T = 2 * Math.PI
  c.save()
  c.translate(8000, 5200)
  c.scale(1, 0.585)
  const point = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]
  function stroke(c0, w) {
    c.lineWidth = w
    c.strokeStyle = c0
    c.stroke()
  }
  function ring(r, col, w) {
    c.beginPath()
    c.arc(0, 0, r, 0, T)
    stroke(col, w)
  }
  function face(p, col, edge, w = 2) {
    c.beginPath()
    c.moveTo(...p[0])
    p.slice(1).forEach((q) => c.lineTo(...q))
    c.closePath()
    c.fillStyle = col
    c.fill()
    if (edge) stroke(edge, w)
  }
  // Staggered flagstones and thin parallel edge inlays leading to the four exits.
  for (let j = 0; j < 4; j++) {
    c.rotate(T / 4)
    const end = [0, 1130, 800, 1130][j]
    if (!end) continue
    for (let k = 0; k < 6; k++) {
      for (let x = 602 + (k % 2) * 23; x < end; x += 49) {
        let y = -114 + k * 38
        c.fillStyle = (k + Math.floor(x / 49)) % 2 ? '#c8ac893d' : '#b8a78736'
        c.fillRect(x + 2, y + 2, 46, 35)
        c.strokeStyle = '#301f1659'
        c.lineWidth = 1.45
        c.strokeRect(x + 1, y + 1, 48, 37)
      }
    }
    for (let side of [-1, 1]) {
      const y = side * 119
      c.fillStyle = '#312116b3'
      c.fillRect(611, y - 9, end - 611, 18)
      c.fillStyle = '#d1b284a9'
      c.fillRect(611, y - 6, end - 611, 12)
      for (let x = 626; x < end; x += 29) {
        c.fillStyle = '#24191080'
        c.fillRect(x, y - 7, 2, 14)
      }
    }
  }
  for (let [r, col, w] of [
    [606, '#2e1d13b8', 87],
    [606, '#baa08099', 79],
    [580, '#4c3622cd', 19],
    [580, '#bd905aab', 4],
    [561, '#5c3923', 5],
    [552, '#ccb286b3', 4],
    [623, '#28211dad', 29],
    [623, '#98754b91', 18],
    [643, '#ddbd7fba', 5],
    [650, '#302018cc', 4],
    [198, '#ccb48bbb', 18],
    [204, '#241307bc', 4],
    [185, '#30241aaa', 5],
  ])
    ring(r, col, w)
  for (let j = 0; j < 96; j++) {
    let a = (T * j) / 96
    c.beginPath()
    c.moveTo(...point(561, a))
    c.lineTo(...point(607, a))
    stroke('#34281bb0', 2)
    face(
      [point(610, a), point(624, a + 0.025), point(637, a), point(624, a - 0.025)],
      j % 3 ? '#5d472ed4' : '#e9bd7aaf',
      '#27190ebc',
    )
  }
  for (let d of [0, 1]) {
    c.beginPath()
    for (let j = 0; j <= 768; j++) {
      const a = (j * T) / 768
      c.lineTo(...point(599 + (d ? -1 : 1) * 8 * Math.sin(a * 48), a))
    }
    stroke('#d6b472bf', 3)
  }
  for (let j = 0; j < 8; j++) {
    let a = (T * j) / 8,
      r = j % 2 ? 395 : 503
    for (let s of [-1, 1]) {
      face(
        [point(209, a), point(207, a + s * 0.36), point(r, a)],
        s > 0 ? '#d3b17d9e' : '#513c2fb5',
        '#342519cf',
        4,
      )
      face(
        [point(227, a + s * 0.06), point(220, a + s * 0.24), point(r - 51, a + s * 0.012)],
        s > 0 ? '#8f735394' : '#bea3827e',
      )
    }
    let b = a + T / 16
    face(
      [point(308, b), point(351, b - 0.045), point(389, b), point(351, b + 0.045)],
      '#bd925895',
      '#4b382690',
    )
  }
  c.restore()
}

export type MovieId = 'grinch' | 'buddy' | 'kevin' | 'jack'
type Context = CanvasRenderingContext2D

const themes = {
  grinch: {
    label: 'GRINCH MODE', title: ['Festive?', 'Barely.'],
    caption: ['My heart’s in the right place.', 'It’s at home in pajamas.'],
    background: '#176448', edge: '#063327', accent: '#ba2141', ink: '#146040',
  },
  buddy: {
    label: 'BUDDY THE ELF', title: ['Sugar', 'Rush!'],
    caption: ['My blood type is', 'maple syrup.'],
    background: '#b51e43', edge: '#670d2b', accent: '#087049', ink: '#ac2040',
  },
  kevin: {
    label: 'KEVIN McCALLISTER', title: ['In', 'Charge!'],
    caption: ['I ordered a family-size pizza.', 'The family’s in Paris.'],
    background: '#265677', edge: '#0e2245', accent: '#c32b3b', ink: '#193f66',
  },
  jack: {
    label: 'JACK SKELLINGTON', title: ['Frightfully', 'Festive'],
    caption: ['The stockings are hung.', 'They’re still kicking.'],
    background: '#70437d', edge: '#261633', accent: '#ab273f', ink: '#62346d',
  },
}

const cream = '#fff6df'
const gold = '#ffd462'
const brown = '#622938'

function path(c: Context, d: string, fill: string, stroke = '', weight = 4) {
  const p = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke(p)
  }
}

function dot(c: Context, x: number, y: number, r: number, fill: string, stroke = '', weight = 4) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke()
  }
}

function sparkle(c: Context, x: number, y: number, r: number, color = gold) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  path(c, 'M0 -1.4 Q.1 -.1 1 0 Q.1 .1 0 1.4 Q-.1 .1 -1 0 Q-.1 -.1 0 -1.4', color)
  c.restore()
}

function bauble(c: Context) {
  c.rotate(.24)
  dot(c, 0, -72, 13, 'transparent', gold, 6)
  path(c, 'M-20 -47 L-16 -65 L16 -65 L20 -47 Z', '#e89e25', '#812d24')
  path(c, 'M-10 -61 H12', '', '#ffe061', 5)
  dot(c, 0, 12, 64, '#b21339', brown, 5)
  dot(c, -5, 5, 56, '#ee3246')
  path(c, 'M-45 -10 Q-39 -26 -24 -30', '', '#ff9381', 9)
  path(c, 'M0 45 C-62 2 -19 -23 0 1 C19 -23 62 2 0 45 Z', cream, '#97203b', 3)
  sparkle(c, 36, -22, 13)
}

function syrup(c: Context) {
  c.save()
  c.rotate(.32)
  path(c, 'M30 66 L30 -40 C30 -90 89 -90 89 -42', '', brown, 31)
  path(c, 'M30 66 L30 -40 C30 -90 89 -90 89 -42', '', cream, 23)
  c.setLineDash([17, 18])
  c.lineCap = 'butt'
  path(c, 'M30 66 L30 -40 C30 -90 89 -90 89 -42', '', '#eb2946', 23)
  c.restore()
  c.save()
  c.rotate(-.17)
  path(c, 'M-33 -47 L-5 -47 Q-6 -30 14 -17 Q36 -1 30 61 Q28 75 -20 75 Q-68 75 -70 61 Q-76 -1 -54 -17 Q-34 -30 -33 -47 Z',
    '#a64b28', brown, 5)
  path(c, 'M-40 -44 L-40 -64 L2 -64 L2 -44 Z', gold, brown, 5)
  path(c, 'M-59 4 Q-56 -11 -40 -17', '', '#f78436', 7)
  path(c, 'M-69 11 Q-20 2 29 11 L29 51 Q-20 61 -69 51 Z', cream, brown, 3)
  path(c, 'M-20 50 L-20 41 L-34 41 L-32 36 L-42 26 L-34 26 L-34 19 L-25 25 L-20 12 L-14 25 L-6 19 L-6 26 L2 26 L-8 36 L-6 41 L-18 41 L-18 50 Z', '#e43441')
  c.restore()
}

function pizza(c: Context) {
  c.rotate(.25)
  path(c, 'M-72 -47 Q-2 -99 77 -47 L5 74 Q0 81 -4 74 Z', '#eb9438', brown, 6)
  path(c, 'M-68 -47 Q-2 -95 71 -47 L34 16 L33 34 Q27 44 22 34 L3 67 Q-4 80 -10 68 L-10 44 L-23 24 Q-32 37 -36 22 L-36 4 Z', gold, '#a44121', 4)
  for (const [x, y] of [[-26, -28], [20, -26], [-4, 13]]) {
    dot(c, x, y, 14, '#dc2a34', '#9a271d', 3)
    dot(c, x - 5, y - 5, 3.5, '#ff7858')
  }
  path(c, 'M-70 -44 Q0 -89 70 -44', '', brown, 30)
  path(c, 'M-70 -44 Q0 -89 70 -44', '', '#e89743', 21)
  path(c, 'M-57 -53 Q-24 -70 4 -69', '', '#ffcd73', 6)
  path(c, 'M-35 1 L-22 -7 M22 8 L33 0', '', '#238b4e', 6)
}

function pumpkin(c: Context) {
  path(c, 'M-70 20 Q-78 -38 -28 -34 Q-1 -49 28 -34 Q78 -38 70 20 Q62 80 24 71 Q0 81 -24 71 Q-62 80 -70 20 Z', '#f78525', brown, 5)
  path(c, 'M-25 -33 Q-55 11 -25 68 M25 -33 Q55 11 25 68', '', '#d75b1a', 5)
  path(c, 'M-51 8 L-36 -14 L-18 12 Z M51 8 L36 -14 L18 12 Z M-48 24 Q-35 31 -19 32 L-18 42 L-6 42 L-5 32 Q29 33 48 24 Q37 47 15 50 L14 41 L4 42 L3 51 Q-32 52 -48 24 Z', '#451e35')
  c.rotate(-.17)
  path(c, 'M-51 -34 Q-30 -113 26 -75 Q56 -74 68 -38 L41 -45 L50 -28 Z', '#ef3149', brown, 5)
  path(c, 'M-54 -22 Q0 -35 50 -18 Q69 -20 59 -40 Q2 -62 -59 -43 Q-74 -29 -54 -22 Z', cream, brown, 5)
  dot(c, 67, -33, 17, cream, brown, 5)
}

function marquee(c: Context, id: MovieId) {
  const theme = themes[id]
  const gradient = c.createRadialGradient(948, 416, 70, 940, 430, 1010)
  gradient.addColorStop(0, theme.background)
  gradient.addColorStop(1, theme.edge)
  c.fillStyle = gradient
  c.fillRect(0, 0, 1600, 900)
  // Repeatable pinpricks of snow keep the type and photograph clear.
  for (let n = 0; n < 210; n++) {
    const x = (n * 379) % 1571 + 14
    const y = (n * n * 151) % 867 + 16
    if (x < 978 || x > 1510 || y < 130 || y > 755) dot(c, x, y, 1 + n % 3, '#fff8dc60')
  }
  for (const inset of [20, 76]) {
    c.beginPath()
    c.roundRect(inset, inset, 1600 - 2 * inset, 900 - 2 * inset, inset === 20 ? 58 : 16)
    c.lineWidth = 3
    c.strokeStyle = '#ffde8a99'
    c.stroke()
  }
  function bulb(x: number, y: number) {
    c.save()
    c.shadowBlur = 21
    c.shadowColor = '#ffae2a'
    dot(c, x, y, 9.5, '#fff9c4', '#efa641', 2)
    c.restore()
    dot(c, x - 2, y - 3, 4.5, 'white')
  }
  for (let i = 0; i < 27; i++) {
    bulb(72 + i * 56, 48)
    bulb(72 + i * 56, 852)
  }
  for (let i = 0; i < 14; i++) {
    bulb(48, 92.5 + i * 55)
    bulb(1552, 92.5 + i * 55)
  }
}

function snapshot(c: Context, photo: HTMLCanvasElement, id: MovieId) {
  c.save()
  c.translate(545, 452)
  c.rotate(-.055)
  c.save()
  c.shadowColor = '#150f1b70'
  c.shadowOffsetY = 16
  c.shadowBlur = 26
  c.fillStyle = '#fffdf4'
  c.fillRect(-421, -285, 842, 570)
  c.restore()
  c.imageSmoothingQuality = 'high'
  c.drawImage(photo, -400, -264, 800, 450)
  c.fillStyle = themes[id].ink
  c.font = 'italic 700 56px "Lobster Two", cursive'
  c.fillText('Season’s greetings!', 0, 231)
  for (const side of [-1, 1]) {
    sparkle(c, side * 249, 237, 15, '#e1902d')
    sparkle(c, side * 273, 223, 8, '#e1902d')
  }
  // Candy-striped paper tape sits entirely on the margin.
  c.translate(-24, -298)
  c.rotate(.07)
  c.fillStyle = '#fff4cfe8'
  c.fillRect(-103, -22, 206, 44)
  c.beginPath()
  c.rect(-103, -22, 206, 44)
  c.clip()
  c.strokeStyle = '#e9384ed4'
  c.lineWidth = 15
  c.beginPath()
  for (let x = -152; x < 123; x += 40) {
    c.moveTo(x, -27)
    c.lineTo(x + 43, 27)
  }
  c.stroke()
  c.restore()
}

function lettering(c: Context, id: MovieId) {
  const theme = themes[id]
  c.save()
  c.translate(1245, 220)
  for (const side of [-1, 1]) {
    sparkle(c, side * 144, 6, 19)
    sparkle(c, side * 177, -30, 10, cream)
    dot(c, side * 140, -46, 4, cream)
    dot(c, side * 172, 37, 5, gold)
  }
  const prop = { grinch: bauble, buddy: syrup, kevin: pizza, jack: pumpkin }
  c.save()
  prop[id](c)
  c.restore()

  // Folded ribbon for the character label.
  c.translate(0, 135)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    path(c, 'M155 -15 L230 -15 L210 12 L230 39 L155 39 Z', theme.accent)
    path(c, 'M156 39 L188 19 L156 10 Z', '#360a23aa')
    c.restore()
  }
  c.fillStyle = theme.accent
  c.fillRect(-188, -35, 376, 58)
  path(c, 'M-185 -32 H185 M-185 20 H185', '', '#fff0c288', 2)
  c.fillStyle = cream
  c.font = '1000 27px Nunito, sans-serif'
  c.letterSpacing = '1.8px'
  c.fillText(theme.label, 0, -5, 354)
  c.letterSpacing = '0px'

  c.save()
  c.translate(0, 149)
  c.rotate(-.055)
  const lines = [
    { text: theme.title[0], y: -44, font: 'italic 700 103px "Lobster Two", cursive', ink: cream },
    { text: theme.title[1], y: 67, font: '400 113px "Fredoka One", sans-serif', ink: gold },
  ]
  for (const { text, y, font, ink } of lines) {
    c.font = font
    c.fillStyle = '#180d2e88'
    c.fillText(text, 0, y + 8, 438)
    c.fillStyle = ink
    c.fillText(text, 0, y, 438)
  }
  c.restore()

  c.font = '800 33px Nunito, sans-serif'
  c.fillStyle = cream
  c.fillText(theme.caption[0], 0, 321, 448)
  c.fillText(theme.caption[1], 0, 365, 448)
  path(c, 'M-128 411 H-28 M28 411 H128', '', '#ffe191ae', 2)
  sparkle(c, 0, 411, 13)
  c.restore()
}

/** Render the current 16:9 shot into a static 1600 × 900 holiday card. */
export function drawCard(c: Context, photo: HTMLCanvasElement, id: MovieId): void {
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineCap = c.lineJoin = 'round'
  marquee(c, id)
  snapshot(c, photo, id)
  lettering(c, id)
  c.restore()
}

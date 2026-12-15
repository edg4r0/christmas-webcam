// All artwork uses a 100-unit canvas, with its origin at the center.
type Context = CanvasRenderingContext2D
type Paint = string | CanvasGradient
const ink = '#512522'
const cream = '#fffaf0'
const shade = '#d9dfe3'
const red = '#ed293e'
const wine = '#931631'
const green = '#078454'
const fir = '#004834'
const yellow = '#ffca36'
const ochre = '#a84f19'
const paths = new Map<string, Path2D>()

function shape(c: Context, d: string, fill: Paint, stroke = '', line = 2) {
  let p = paths.get(d)
  if (!p) {
    p = new Path2D(d)
    paths.set(d, p)
  }
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.lineWidth = line
    c.strokeStyle = stroke
    c.stroke(p)
  }
}

function oval(c: Context, x: number, y: number, rx: number, ry: number, fill: Paint, stroke = '', line = 2) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineWidth = line
    c.strokeStyle = stroke
    c.stroke()
  }
}

export function place(c: Context, x: number, y: number, sx: number, sy: number, draw: () => void) {
  c.save()
  c.translate(x, y)
  c.scale(sx, sy)
  draw()
  c.restore()
}

function pair(c: Context, draw: () => void) {
  draw()
  place(c, 0, 0, -1, 1, draw)
}

function gradient(c: Context, y0: number, y1: number, top: string, bottom: string) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  return g
}

function sparkle(c: Context, x: number, y: number, size: number) {
  place(c, x, y, size, size, () => {
    shape(c, 'M0 -1.25 Q.12 -.13 1 0 Q.12 .13 0 1.25 Q-.12 .13 -1 0 Q-.12 -.13 0 -1.25', '#fffdeb')
  })
}

function eye(c: Context, x: number, y: number, color = '#381e20') {
  oval(c, x, y, 3.15, 4.3, color)
  oval(c, x - .7, y - 1.6, 1.15, 1.15, 'white')
}

function blush(c: Context, x: number, y: number) {
  oval(c, x, y, 6.1, 4, '#ff7969')
  oval(c, x - 1.5, y - 1, 1.3, .9, '#ffb395')
}

export function holly(c: Context) {
  pair(c, () => {
    shape(c, 'M0 0 Q2 -6 0 -9 Q4 -8 6 -13 Q10 -12 15 -16 Q14 -11 17 -8 Q13 -6 15 -3 Q9 -4 7 1 Z', '#0fa362', fir, 1.6)
    shape(c, 'M2 -1 Q6 -6 11 -10', '', fir, 1.5)
  })
  pair(c, () => oval(c, 3.7, -2.8, 3.9, 3.9, red, wine, 1.4))
  oval(c, 0, 2.3, 4.4, 4.4, red, wine, 1.4)
  oval(c, -1, 1, 1.5, 1.3, '#ffa79b')
}

export function santaHat(c: Context) {
  shape(c, 'M-31 -10 C-35 -21 -38 -24 -43 -24 Q-37 -31 -28 -35 C-18 -45 -1 -49 9 -45 Q31 -40 35 -13 Z',
    gradient(c, -46, -14, '#ff4749', '#dc1334'), '#881929', 2.2)
  shape(c, 'M-41 -24 Q-29 -30 -25 -29 L-18 -37 Q-24 -22 -19 -18 L-33 -15 Q-34 -23 -41 -24 M8 -44 Q29 -36 24 -18 L34 -16 Q29 -41 8 -44', '#ba1532')
  shape(c, 'M-12 -38 Q-4 -43 5 -41 M11 -39 L14 -38', '', '#ff8681', 2.5)
  shape(c, 'M-34 -18 Q-31 -24 -23 -22 Q-20 -26 -12 -24 Q-7 -27 0 -25 Q6 -27 12 -24 Q20 -25 24 -22 Q32 -22 34 -18 Q40 -16 37 -11 Q40 -7 35 -4 Q32 -1 26 -4 Q20 -3 16 -6 Q10 -5 7 -7 Q1 -5 -4 -7 Q-10 -5 -16 -6 Q-20 -3 -26 -4 Q-32 -1 -36 -4 Q-40 -8 -37 -12 Q-39 -16 -34 -18 Z',
    cream, ink, 2.1)
  shape(c, 'M-36 -9 Q-33 -6 -27 -8 Q-23 -7 -17 -10 Q-12 -9 -6 -11 Q0 -10 6 -11 Q11 -9 16 -10 Q21 -7 26 -8 Q33 -6 36 -10 Q38 -7 34 -5 Q30 -3 26 -5 Q20 -4 16 -7 Q12 -6 7 -8 Q2 -6 -4 -8 Q-11 -6 -16 -7 Q-20 -4 -26 -5 Q-35 -2 -36 -9', shade)
  shape(c, 'M-46 -26 Q-47 -32 -41 -33 Q-38 -37 -33 -34 Q-27 -35 -26 -30 Q-21 -27 -24 -22 Q-24 -17 -30 -17 Q-33 -13 -38 -16 Q-43 -14 -45 -19 Q-50 -21 -46 -26 Z', cream, ink)
  shape(c, 'M-45 -23 Q-41 -20 -36 -21 Q-27 -21 -26 -29 Q-23 -26 -25 -23 Q-25 -18 -30 -18 Q-34 -15 -38 -17 Q-44 -16 -45 -23', shade)
}

export function beard(c: Context) {
  shape(c, 'M-33 0 Q-27 -3 -25 6 Q-23 15 -10 14 L12 14 Q23 15 25 6 Q27 -3 33 0 Q40 3 37 11 Q42 19 36 24 Q38 32 30 34 Q28 42 20 41 Q14 47 7 45 Q0 50 -7 45 Q-14 47 -20 41 Q-28 42 -30 34 Q-38 32 -36 24 Q-42 19 -37 11 Q-40 3 -33 0 Z',
    gradient(c, 5, 41, '#f6f6f2', '#fffef6'), ink, 2.1)
  pair(c, () => {
    shape(c, 'M32 6 Q38 12 31 19 Q33 26 25 29 Q24 36 17 36 Q11 42 5 40 Q3 42 0 42 L0 46 Q4 46 7 44 Q14 46 20 40 Q28 41 29 33 Q37 31 35 24 Q41 19 36 11 Q37 6 32 6', shade)
  })
  shape(c, 'M-29 14 Q-23 29 0 24 Q23 29 29 14 L0 14 Z', '#c9d3d9')
}

export function whiskers(c: Context) {
  pair(c, () => {
    shape(c, 'M0 10 C15 5 17 22 29 13 C28 25 6 28 0 18 Z', cream, ink, 1.8)
  })
}

export function santa(c: Context) {
  oval(c, 0, 2, 33, 29, gradient(c, -7, 17, '#ffc194', '#ffac7b'), ink)
  beard(c)
  pair(c, () => {
    blush(c, 21, 10)
    eye(c, 13.2, 5)
    shape(c, 'M8 -1 Q12 -7 18 -3', '', '#fffef6', 3.5)
  })
  oval(c, 0, 21, 7, 7.5, '#5c2230', ink, 1.5)
  oval(c, 0, 25, 4.3, 2.6, '#f97380')
  whiskers(c)
  oval(c, 0, 12, 8, 5.5, '#ff8a65', '#742f27', 1.8)
  oval(c, -2, 10.4, 2.8, 1.4, '#ffc7a5')
  santaHat(c)
}

export function antler(c: Context) {
  shape(c, 'M12 -12 C17 -17 23 -19 22 -31 Q22 -37 18 -42 C16 -47 23 -49 26 -45 Q30 -40 30 -33 Q34 -36 35 -41 C36 -46 43 -45 43 -40 Q42 -29 30 -24 L29 -20 Q36 -20 41 -24 C47 -28 51 -21 45 -17 Q36 -11 25 -13 Q22 -8 19 -7 Z', gradient(c, -47, -14, '#b86036', '#88442c'), ink, 2.2)
  shape(c, 'M21 -44 Q24 -42 25 -37 M38 -37 L39 -40 M39 -20 L43 -22', '', '#e7945c', 2)
}

export function deerEar(c: Context) {
  shape(c, 'M17 -5 Q29 -13 46 -8 Q46 12 26 14 Z', '#bd6533', ink, 2.3)
  shape(c, 'M24 0 Q32 -7 42 -5 Q38 8 29 9 Z', '#ffad84')
}

export function rudolphNose(c: Context, time: number) {
  oval(c, 0, 0, 11.8, 9.8, gradient(c, -10, 8, '#ff5358', '#d4082e'), '#701726', 2.2)
  oval(c, -3.3, -3.3, 4.2, 2.6, '#ff9c94')
  sparkle(c, -4.7, -3.6, 2.8 + 1.5 * Math.sin(time * 4))
}

export function reindeer(c: Context) {
  pair(c, () => {
    antler(c)
    deerEar(c)
  })
  shape(c, 'M-33 20 Q-34 16 -30 8 Q-29 -13 -9 -17 L-13 -21 Q-4 -22 2 -18 Q6 -22 12 -22 L9 -17 Q29 -13 30 8 Q34 16 33 20 Q33 44 0 47 Q-33 44 -33 20 Z',
    gradient(c, -18, 28, '#e3984a', '#bf6231'), ink, 2.2)
  pair(c, () => {
    oval(c, 22, 18, 5.5, 3.5, '#fa7560')
    eye(c, 14, 10)
    shape(c, 'M11 2 Q15 -1 18 2', '', '#783514', 2.1)
  })
  oval(c, 0, 30, 23, 15.5, '#ffe1ae')
  shape(c, 'M-7 35 Q0 42 7 35', '', ink, 2.4)
  place(c, 0, 23, 1, 1, () => rudolphNose(c, 0))
}

export function elfEar(c: Context) {
  shape(c, 'M24 12 C34 10 38 11 46 3 Q51 0 47 15 Q44 34 25 33 Q20 27 24 12 Z', '#ffb479', ink, 2.2)
  shape(c, 'M29 19 Q37 19 44 11 Q41 28 30 28', '#ed7556', '#b94f37', 1.5)
}

function bell(c: Context) {
  oval(c, 0, 0, 9.2, 9.2, gradient(c, -7, 6, '#ffe885', '#ffa70a'), '#814017', 2)
  shape(c, 'M0 3 L0 9', '', '#894123', 2)
  oval(c, 0, 3, 2.5, 2.5, '#894123')
  oval(c, -3, -3, 2, 2, cream)
}

export function elfHat(c: Context, time: number) {
  shape(c, 'M-33 0 C-31 -41 -3 -51 14 -46 Q32 -42 38 -30 Q30 -32 21 -22 Q30 -16 32 -1 Z',
    gradient(c, -45, -7, '#1ab964', '#008656'), fir, 2.4)
  shape(c, 'M18 -43 Q10 -32 22 -20 L14 -25 Q14 -21 19 -16 Q9 -21 9 -32 Q9 -41 18 -43 M-28 -12 Q0 -27 27 -12 L28 -5 L-30 -4', '#006645')
  shape(c, 'M-20 -27 Q-13 -39 1 -41', '', '#78dc7b', 3)
  shape(c, 'M-35 -7 Q0 -23 35 -7 Q37 -7 36 5 L26 12 L13 2 L0 10 L-13 2 L-26 12 L-36 5 Q-37 -7 -35 -7 Z', red, '#86152b', 2.2)
  shape(c, 'M-31 -5 Q-3 -17 30 -5', '', '#ff6b64', 2.4)
  for (const x of [-26, 0, 26]) oval(c, x, x === 0 ? 9 : 11, 3.5, 3.5, yellow, ochre, 1.5)
  place(c, 37 + 1.3 * Math.sin(time * 3.2), -28, 1, 1, () => bell(c))
}

export function elf(c: Context) {
  pair(c, () => elfEar(c))
  oval(c, 0, 19, 30.4, 28.2, gradient(c, 10, 27, '#ffa76d', '#ffca8e'), ink, 2.2)
  shape(c, 'M-31 17 Q-37 6 -28 0 L27 0 Q36 8 30 17 Q27 15 25 12 L23 16 Q16 13 13 7 Q9 13 5 14 L4 10 Q-2 16 -10 16 Q-9 13 -10 10 Q-15 15 -19 15 L-23 10 Q-25 14 -31 17 Z', '#a54821', ink)
  pair(c, () => {
    eye(c, 12, 24)
    blush(c, 20, 30)
    oval(c, 4, 29, .95, .95, '#ad5726')
    oval(c, 7, 28, .95, .95, '#ad5726')
  })
  shape(c, 'M-6 33 Q0 35 6 33 Q5 41 0 41 Q-5 41 -6 33 Z', '#65242d', ink, 1.4)
  oval(c, 0, 38.7, 3.3, 1.7, '#f37777')
  elfHat(c, 0)
}

const coal = '#252d37'

export function topHat(c: Context) {
  shape(c, 'M-22 -10 L-26 -40 C-26 -50 26 -50 26 -40 L22 -10 Z', gradient(c, -45, -14, '#374453', '#16222d'), '#151622', 2.2)
  shape(c, 'M-21 -38 Q-17 -40 -12 -40 L-11 -26 L-20 -25 Z', '#50606e')
  shape(c, 'M-24 -25 Q0 -30 24 -25 L23 -11 L-23 -12 Z', red, wine)
  shape(c, 'M-19 -23 Q-14 -24 -10 -24 L-10 -15 L-18 -15 Z', '#ff6666')
  shape(c, 'M-37 -11 C-36 -19 36 -19 37 -11 L37 -6 Q37 -2 32 -3 Q0 -10 -32 -3 Q-37 -2 -37 -6 Z',
    coal, '#151622', 2)
  shape(c, 'M-31 -10 Q-20 -13 -4 -13', '', '#50606e', 2.2)
  place(c, 21, -15, .88, .88, () => {
    c.rotate(.44)
    holly(c)
  })
}

export function carrot(c: Context) {
  shape(c, 'M0 -5 Q9 -5 25 -1.5 Q29 0 25 1.5 Q9 5 0 5 C-7 5 -7 -5 0 -5 Z', gradient(c, -4, 3, '#ffc049', '#fe7319'), '#af4312', 1.6)
  shape(c, 'M2 -4 L2 -1 M6 4 L6 1 M11 -3 L11 -1', '', '#cd4f0f', 1.3)
}

export function smile(c: Context) {
  for (let i = -3; i <= 3; i++) {
    oval(c, i * 5, 4 - .75 * i * i, 1.95, 1.95, coal)
  }
}

export function snowman(c: Context) {
  shape(c, 'M-21 32 L21 32 Q27 37 24 43 Q0 52 -24 43 Q-27 37 -21 32 Z', red, wine)
  shape(c, 'M-15 35 L-10 36 L-15 44 L-20 43 Z M-3 37 L2 38 L-3 46 L-8 46 Z M10 36 L15 36 L10 45 L5 46 Z M21 35 L23 38 L21 43 L16 44 Z', cream)
  oval(c, 0, 11, 32, 29.7, gradient(c, 5, 38, '#fffef9', '#e4eff3'), '#273b48', 2.2)
  pair(c, () => {
    eye(c, 13, 7, coal)
    blush(c, 22, 16)
  })
  place(c, -2, 15, .94, .94, () => carrot(c))
  place(c, 0, 24, .88, .88, () => smile(c))
  topHat(c)
}

const cookie = '#dc792e'
const biscuit = '#7c321c'

export function bow(c: Context) {
  pair(c, () => {
    shape(c, 'M0 0 Q17 -10 17 -4 Q20 2 17 7 Q16 12 0 3 Z', red, wine, 1.8)
    shape(c, 'M0 1 L12 -2 L8 1 L13 5 Z', wine)
  })
  oval(c, 0, 1, 4.5, 4.9, '#ff4c49', wine, 1.8)
}

export function cookieFace(c: Context) {
  oval(c, 0, 0, 26.5, 24.8, gradient(c, -25, 20, '#eca149', cookie), biscuit, 2.2)
  shape(c, 'M-20 -9 Q-18 -18 -11 -15 Q-5 -12 -2 -17 Q0 -21 3 -17 Q8 -11 11 -15 Q17 -18 20 -9', '', cream, 3)
  pair(c, () => {
    eye(c, 10, -2)
    oval(c, 16, 4, 4.4, 3.5, '#fa584c')
  })
  shape(c, 'M-9 7 Q0 18 9 7', '', cream, 3.2)
}

export function gingerbread(c: Context) {
  shape(c, 'M-13 -1 C-39 -5 -47 4 -41 14 Q-38 21 -18 17 L-28 33 C-34 47 -14 53 -7 43 L0 33 L7 43 C14 53 34 47 28 33 L18 17 Q38 21 41 14 C47 4 39 -5 13 -1 Z', gradient(c, 0, 41, '#ce6929', '#df863f'), biscuit, 2.2)
  pair(c, () => {
    shape(c, 'M-31 1 Q-34 5 -30 7 Q-26 9 -30 12 Q-33 14 -31 17 M-24 29 Q-18 27 -18 32 Q-18 35 -15 34 Q-10 32 -9 39', '', cream, 3.3)
  })
  for(const y of [15,25]) {
    oval(c, 0, y, 3.7, 3.6, green, fir, 1.4)
    oval(c, -1, y - .8, 1.1, 1.1, '#98e9bb')
  }
  place(c, 0, -22, 1, 1, () => cookieFace(c))
  place(c, 0, 4, .85, .85, () => bow(c))
}

function star(c: Context) {
  shape(c, 'M0 -9 L3 -3 L10 -2 L5 3 L6 10 L0 6 L-6 10 L-5 3 L-10 -2 L-3 -3 Z', yellow, ochre, 1.8)
  shape(c, 'M-5 -1 L-1 -1 L0 -5', '', '#fffba4', 1.8)
}

function tree(c: Context, time: number) {
  // Counter-wound inner shape leaves an opening for each eye.
  shape(c, 'M0 -24 L17 -7 L12 -7 L21 4 L16 4 L23 15 Q24 18 21 18 L-21 18 Q-24 18 -23 15 L-16 4 L-21 4 L-12 -7 L-17 -7 Z M-13 9 C-9 13 9 13 13 9 Q14 6 4 -6 Q0 -10 -4 -6 Q-14 6 -13 9 Z', gradient(c, -22, 16, '#1bb760', green), fir, 2)
  shape(c, 'M-17 14 Q0 17 17 14 M-12 -9 Q-5 -10 2 -17', '', yellow, 2.4)
  for (const x of [-1, 1]) {
    oval(c, x * 12, 0, 2.9, 2.9, red, wine, 1)
    oval(c, x * 18, 12, 3, 3, red, wine, 1)
  }
  place(c, 0, -25, 1, 1, () => star(c))
  sparkle(c, -2, -26, 2 + Math.sin(4 * time))
}

export function glasses(c: Context, time: number, lenses = false) {
  shape(c, 'M-14 1 Q0 -12 14 1 L15 8 Q0 -4 -15 8 Z', red, wine, 1.8)
  pair(c, () => {
    if (lenses) {
      oval(c, 22, 4, 15, 12, '#304354')
      shape(c, 'M22 -5 L10 9 M27 -2 L16 11', '', '#5f7b88', 3)
    }
    place(c, 22, 0, .97, 1, () => tree(c, time))
  })
}

export function party(c: Context) {
  place(c, 0, 10, 1, 1, () => glasses(c, 0, true))
  place(c, 0, -20, .5, .5, () => star(c))
  place(c, -39, -9, .55, .55, () => star(c))
  place(c, 39, -9, .55, .55, () => star(c))
  place(c, 0, 36, .5, .5, () => star(c))
}

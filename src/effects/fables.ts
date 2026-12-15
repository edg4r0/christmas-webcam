import type { Face, Point } from '../vision'
import { place } from './art'

type Context = CanvasRenderingContext2D
type Paint = string | CanvasGradient
type Fable = 'scrooge' | 'nutcracker' | 'frost'

const soot = '#211b2c'
const gold = '#ffcb37'
const bronze = '#a44e13'
const ice = '#175593'
const white = '#f8feff'
const outlines = new Map<string, Path2D>()

function path(c: Context, d: string, fill: Paint, line = '', weight = 2) {
  let p = outlines.get(d)
  if (!p) {
    p = new Path2D(d)
    outlines.set(d, p)
  }
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (line) {
    c.lineWidth = weight
    c.strokeStyle = line
    c.stroke(p)
  }
}

function spot(c: Context, x: number, y: number, radius: number, fill: Paint, line = '', weight = 1.6) {
  c.beginPath()
  c.arc(x, y, radius, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (line) {
    c.strokeStyle = line
    c.lineWidth = weight
    c.stroke()
  }
}

function sweep(c: Context, top: number, bottom: number, light: string, dark: string) {
  const g = c.createLinearGradient(0, top, 0, bottom)
  g.addColorStop(0, light)
  g.addColorStop(1, dark)
  return g
}

function pair(c: Context, draw: () => void) {
  draw()
  place(c, 0, 0, -1, 1, draw)
}

function shine(c: Context, x: number, y: number, size: number, color = white) {
  place(c, x, y, size, size, () => {
    path(c, 'M0 -1.3 Q.2 -.2 1 0 Q.2 .2 0 1.3 Q-.2 .2 -1 0 Q-.2 -.2 0 -1.3', color)
  })
}

function eye(c: Context, x: number, y: number, color: string) {
  place(c, x, y, 1, 1.28, () => {
    spot(c, 0, 0, 3.5, color)
    spot(c, -.8, -1.1, 1.2, white)
  })
}

// Ebenezer's hat has a green silk ribbon and a little brass buckle.
function stovepipe(c: Context) {
  path(c, 'M-24 -4 L-27 -41 C-27 -50 27 -50 27 -41 L24 -4 Z',
    sweep(c, -46, -10, '#425160', '#272035'), soot, 2.4)
  path(c, 'M-21 -39 Q-18 -41 -12 -41 L-11 -21 L-19 -22 Z', '#657784')
  path(c, 'M18 -42 Q25 -36 16 -17 L23 -17 L24 -40 Z', '#252137')
  path(c, 'M-25 -21 Q0 -25 25 -21 L24 -8 L-24 -8 Z', '#008c5c', '#003f3a')
  path(c, 'M-20 -18 L-10 -19 L-10 -12 L-19 -11 Z', '#20bf81')
  path(c, 'M8 -22 L20 -21 L19 -11 L7 -12 Z', '#06483e', gold, 3)
  path(c, 'M-38 -10 Q0 -16 38 -10 C44 -9 43 0 37 1 Q0 -5 -37 1 C-43 0 -44 -9 -38 -10 Z',
    '#303145', soot, 2.2)
  path(c, 'M-34 -7 Q-20 -9 -10 -9', '', '#687888', 2.4)
}

function whisker(c: Context) {
  path(c, 'M23 -10 Q41 -11 34 2 Q42 9 35 15 Q39 22 29 26 L26 21 L22 23 Q26 12 23 5 Z',
    sweep(c, -7, 22, '#f9fcff', '#b8c6d4'), '#3c3641', 2)
  path(c, 'M32 -2 Q33 4 28 6 M32 9 Q34 14 29 16', '', '#8998aa', 1.8)
}

function brow(c: Context) {
  path(c, 'M2 -4 Q13 -15 24 -12 Q21 -7 16 -7 L20 -5 Q14 -6 8 -2 Q3 1 2 -4 Z', white, '#44303a', 1.6)
}

function monocle(c: Context, time: number) {
  // Chain swings gently below the rim. The translucent lens keeps the eye visible.
  c.save()
  c.translate(9, 6)
  c.rotate(-.21 + Math.sin(time * 2.8) * .1)
  path(c, 'M0 0 Q13 13 4 27', '', bronze, 2.9)
  c.setLineDash([1.6, 2.2])
  path(c, 'M0 0 Q13 13 4 27', '', gold, 2)
  c.restore()
  spot(c, 0, 0, 10.7, '#85e6ff42', bronze, 4.6)
  spot(c, 0, 0, 10.7, 'transparent', gold, 2.4)
  path(c, 'M-7 2 Q-8 -5 -2 -7', '', '#ffffffbd', 1.8)
  shine(c, 7, -8, 2.6 + Math.sin(time * 3), '#fff8b1')
}

function frown(c: Context) {
  path(c, 'M-9 3 Q0 -5 9 3', '', '#742d29', 2.8)
}

export function scrooge(c: Context) {
  spot(c, 0, 16, 30, sweep(c, 5, 37, '#ffbf89', '#f4a972'), '#542729', 2.2)
  pair(c, () => {
    place(c, 0, 5, 1, 1, () => whisker(c))
    eye(c, 12.5, 14, soot)
    place(c, 0, 12, 1, 1, () => brow(c))
  })
  place(c, 13, 15, .87, .87, () => monocle(c, 0))
  path(c, 'M-2 13 Q-11 25 -2 26 Q3 27 5 23', '#ff866b', '#8c3e31', 1.8)
  place(c, 0, 33, 1, 1, () => frown(c))
  stovepipe(c)
}

function shako(c: Context) {
  path(c, 'M-30 -4 L-32 -39 Q-32 -47 -1 -47 Q31 -47 32 -39 L30 -4 Z',
    sweep(c, -44, -8, '#ff4144', '#ae1032'), '#771327', 2.2)
  path(c, 'M-30 -38 Q-1 -45 30 -38 M-29 -15 Q0 -4 29 -15', '', gold, 3.2)
  path(c, 'M-23 -32 L-21 -21', '', '#ff8980', 3.6)
  path(c, 'M-32 -9 Q0 -14 32 -9 L32 -1 Q0 9 -32 -1 Z', '#2e2a3b', soot, 2.2)
  path(c, 'M-30 -10 Q0 -14 30 -10', '', gold, 3.2)
  path(c, 'M0 -39 L4 -31 L14 -30 L7 -23 L9 -14 L0 -19 L-9 -14 L-7 -23 L-14 -30 L-4 -31 Z', gold, bronze)
  path(c, 'M-7 -28 L-2 -29 L0 -34', '', '#fff5a5', 2)
  pair(c, () => spot(c, 26, -6, 3, '#ffe465', bronze, 1.5))
}

function handlebar(c: Context) {
  pair(c, () => {
    path(c, 'M0 -3 C11 -9 18 11 25 -4 Q31 10 15 9 Q6 9 0 4 Z', '#302233', '#1b1521', 2.2)
    path(c, 'M4 -2 Q7 -2 13 2', '', '#685769', 1.7)
  })
}

function jaw(c: Context) {
  path(c, 'M-13 -6 L13 -6 L13 12 Q0 16 -13 12 Z', '#ffc48c', '#753f2d', 1.7)
  path(c, 'M-12 -6 L12 -6 L12 7 L-12 7 Z', '#fff7df', '#4a2624', 2)
  path(c, 'M-11 1 L11 1 M-6 -5 L-6 7 M0 -5 L0 7 M6 -5 L6 7', '', '#54282d', 1.3)
}

export function nutcracker(c: Context) {
  pair(c, () => {
    spot(c, 30, 11, 8.5, white, '#504151')
    spot(c, 30, 23, 9, '#e2e9ef', '#504151')
  })
  path(c, 'M-28 -5 L28 -5 L28 33 Q27 42 0 44 Q-27 42 -28 33 Z',
    sweep(c, 0, 38, '#ffce93', '#f8a66c'), '#6f3530', 2)
  pair(c, () => {
    eye(c, 13, 11.5, soot)
    spot(c, 21, 18, 4.6, '#f45c50')
    path(c, 'M8 7 Q14 2 18 6', '', soot, 2.4)
  })
  place(c, 0, 33, 1, 1, () => jaw(c))
  place(c, 0, 21, 1, 1, () => handlebar(c))
  path(c, 'M-3 11 L3 11 L4 21 Q0 24 -4 21 Z', '#ff986a', '#7a382c', 1.6)
  shako(c)
}

function flake(c: Context, size: number) {
  c.save()
  c.scale(size, size)
  for (const color of [ice, white]) {
    for (let i = 0; i < 6; i++) {
      path(c, 'M0 0 L0 -10 M-3 -8 L0 -5 L3 -8', '', color, color === ice ? 3.8 : 1.9)
      c.rotate(Math.PI / 3)
    }
  }
  c.restore()
}

function icicles(c: Context, time: number) {
  path(c, 'M-28 12 L-42 -16 L-29 -10 L-36 -34 L-17 -19 L-17 -39 L-9 -29 L0 -48 L10 -25 L23 -40 L19 -19 L39 -31 L32 -11 L43 -16 L28 13 L23 -1 L14 4 L11 -6 L0 5 L-4 -3 L-19 7 L-21 -1 Z',
    sweep(c, -37, 9, '#ddffff', '#52cbf7'), ice, 2.2)
  path(c, 'M-37 -11 L-21 -4 L-27 6 Z M-32 -29 L-14 -14 L-21 -6 Z M-15 -33 L-8 -23 L-12 -13 Z M0 -43 L0 -12 L-8 -25 Z M20 -34 L17 -17 L10 -20 Z M35 -26 L28 -9 L19 -14 Z M38 -12 L29 7 L25 -4 Z', '#289cdb')
  path(c, 'M-30 -12 L-17 -7 L-9 -17 L0 -9 L12 -17 L18 -9 L30 -13 L25 -4 L15 0 L12 -9 L0 1 L-3 -7 L-18 2 L-19 -5 L-25 0 Z', '#efffff')
  shine(c, 2, -23, 5 + Math.sin(3.5 * time))
  shine(c, -40, -29, 5 + Math.sin(2 * time), '#3899e0')
  shine(c, 38, -37, 6 + Math.sin(4 * time), '#3899e0')
}

export function frost(c: Context) {
  spot(c, 0, 14, 32, sweep(c, 0, 38, '#a2e8ff', '#deffff'), ice, 2.2)
  pair(c, () => {
    eye(c, 12, 15, '#133963')
    path(c, 'M8 9 Q13 4 17 7', '', ice, 2)
    spot(c, 21, 25, 7, '#72d0f6')
    place(c, 21, 25, 1, 1, () => flake(c, .54))
  })
  path(c, 'M-8 28 Q0 36 9 26 Q6 39 0 38 Q-6 38 -8 28 Z', '#2772bf', ice, 1.7)
  icicles(c, 0)
}

const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** Unmirrored landmarks in canvas pixels. */
export function drawFable(c: Context, id: Fable, face: Face, timeSeconds: number) {
  const { leftEye, rightEye, leftTemple, rightTemple, forehead, chin, nose, mouth } = face
  const eyes = mid(leftEye, rightEye)
  const temples = mid(leftTemple, rightTemple)
  const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)
  const scale = Math.max(distance(leftTemple, rightTemple), distance(forehead, chin) * .68) / 64
  if (!scale) return
  const crown = mid(eyes, forehead)
  const capOffset = ((temples.x - crown.x) * Math.cos(angle) + (temples.y - crown.y) * Math.sin(angle)) / scale

  function anchor(point: Point, draw: () => void) {
    c.save()
    c.lineJoin = c.lineCap = 'round'
    c.translate(point.x, point.y)
    c.rotate(angle)
    c.scale(scale, scale)
    draw()
    c.restore()
  }

  if (id === 'scrooge') {
    anchor(temples, () => pair(c, () => place(c, 4, 0, 1, 1, () => whisker(c))))
    anchor(crown, () => place(c, capOffset, 0, 1.12, 1.1, () => stovepipe(c)))
    anchor(eyes, () => pair(c, () => brow(c)))
    anchor(rightEye, () => monocle(c, timeSeconds))
    anchor(mouth, () => frown(c))
  } else if (id === 'nutcracker') {
    anchor(crown, () => place(c, capOffset, -1, 1.2, 1.06, () => shako(c)))
    anchor(mouth, () => place(c, 0, 3, 1.05, 1.08, () => jaw(c)))
    anchor(mid(nose, mouth), () => handlebar(c))
  } else {
    anchor(crown, () => place(c, capOffset, -3, 1.14, 1.08, () => icicles(c, timeSeconds)))
    for (const [eye, temple, side] of [[leftEye, leftTemple, -1], [rightEye, rightTemple, 1]] as const) {
      anchor(mid(eye, temple), () => {
        place(c, 0, 12, 1, 1, () => flake(c, .73))
        shine(c, 7 * side, 5, 2 + Math.sin(3 * timeSeconds))
        shine(c, -6 * side, 20, 2 + Math.cos(4 * timeSeconds))
      })
    }
  }
}

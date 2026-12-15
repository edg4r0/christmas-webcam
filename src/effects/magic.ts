import type { Face, Point } from '../vision'
import { place } from './art'

type Context = CanvasRenderingContext2D
type Paint = string | CanvasGradient
type Look = 'yeti' | 'tinker' | 'fairy'
const plum = '#422064'
const velvet = '#79204a'
const cocoa = '#612923'
const gold = '#ffca37'
const cream = '#fffbe6'
const paths = new Map<string, Path2D>()

function path(c: Context, d: string, fill: Paint, stroke = '', width = 2) {
  let form = paths.get(d)
  if (!form) {
    form = new Path2D(d)
    paths.set(d, form)
  }
  if (fill) { c.fillStyle = fill; c.fill(form) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(form) }
}

function oval(c: Context, x: number, y: number, rx: number, ry: number, fill: Paint, stroke = '', line = 2) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke() }
}

function shade(c: Context, y0: number, y1: number, a: string, b: string) {
  const paint = c.createLinearGradient(0, y0, 0, y1)
  paint.addColorStop(0, a)
  paint.addColorStop(1, b)
  return paint
}

function pair(c: Context, draw: () => void) {
  draw()
  place(c, 0, 0, -1, 1, draw)
}

function glint(c: Context, x: number, y: number, size: number, tint = cream) {
  place(c, x, y, size, size, () => {
    path(c, 'M0 -1.35 Q.1 -.12 1 0 Q.1 .12 0 1.35 Q-.1 .12 -1 0 Q-.1 -.12 0 -1.35', tint)
  })
}

function eyes(c: Context, gap: number, y: number) {
  for (const x of [-gap, gap]) {
    oval(c, x, y, 3.2, 4.4, '#331634')
    oval(c, x - .8, y - 1.6, 1.1, 1.1, 'white')
  }
}

// A disgruntled snow beast, with striped ice horns and knitted earmuffs.
function shag(c: Context, time: number) {
  path(c, 'M-39 8 C-42 -48 42 -48 39 8', '', plum, 7)
  path(c, 'M-39 8 C-42 -48 42 -48 39 8', '', '#ff596a', 3)
  pair(c, () => {
    path(c, 'M15 -18 C17 -33 31 -26 34 -46 Q47 -28 30 -10 Z', '#84e5f6', plum, 2.2)
    path(c, 'M33 -40 Q36 -36 39 -36 L39 -31 Q33 -32 30 -36 Z M25 -31 Q28 -26 38 -25 L36 -20 Q24 -22 21 -28 Z', '#2374c9')
    path(c, 'M35 -42 Q37 -39 37 -37', '', 'white', 1.6)
  })
  path(c, 'M-34 12 Q-42 -12 -25 -24 Q-18 -29 -9 -28 L-14 -35 Q-6 -36 1 -30 Q7 -38 17 -37 L11 -29 Q41 -24 34 12 L24 -2 Q20 -10 8 -9 L11 -3 Q5 -3 0 -7 Q-8 -3 -13 -4 L-10 -10 Q-24 -9 -27 1 Z',
    shade(c, -34, 2, '#c989ff', '#7848c7'), plum, 2.3)
  path(c, 'M-21 -19 Q-15 -24 -7 -23 L-3 -21 M5 -24 L9 -27', '', '#ecc2ff', 3)
  for (const side of [-1, 1]) {
    place(c, side * 36, 5 + Math.sin(time * 3 + side), side, 1, () => {
      oval(c, 0, 0, 11.5, 16, '#ff6481', velvet, 2.2)
      oval(c, 2.2, 0, 7.2, 12.3, '#d92752', velvet, 1.5)
      path(c, 'M2 -7 V7 M-2 -3 L6 3 M-2 3 L6 -3', '', cream, 1.8)
    })
  }
}

function scowl(c: Context) {
  path(c, 'M-9 -2 Q-8 2 -4 3 L9 -2 L5 -2 L8 -6 Q3 -3 -5 -2 L-10 -5 Z', '#6928a7', plum, 1.9)
}

function snout(c: Context) {
  path(c, 'M-7 -1 C-10 -8 10 -8 7 -1 L3 4 Q0 7 -3 4 Z', '#452170', '#291034', 1.6)
  oval(c, -2, -3, 2.6, 1.4, '#b7a5ff')
}

function fangs(c: Context) {
  pair(c, () => path(c, 'M6 2 Q8 -2 12 -8 Q14 -10 14 2 Q12 7 6 2', cream, plum, 1.7))
  path(c, 'M-15 4 Q0 -6 15 4', '', plum, 2.2)
}

export function yeti(c: Context) {
  path(c, 'M-34 -5 L34 -5 L39 19 L34 18 L40 29 L33 28 Q32 35 24 39 L26 34 Q18 44 0 48 Q-18 44 -26 34 L-24 39 Q-32 35 -33 28 L-40 29 L-34 18 L-39 19 Z',
    '#894fca', plum, 2.2)
  oval(c, 0, 12, 29, 26, '#e3cafc')
  shag(c, 0)
  eyes(c, 12, 11)
  pair(c, () => {
    place(c, 12, 4, 1, 1, () => scowl(c))
    oval(c, 20, 18, 5, 3, '#ff8fc5')
  })
  place(c, 0, 17, 1, 1, () => snout(c))
  place(c, 0, 27, 1, 1, () => fangs(c))
}

// The spring-mounted bulb sways from its attachment point on the work cap.
function gear(c: Context, angle: number) {
  c.save()
  c.rotate(angle)
  for (let i = 0; i < 8; i++) {
    path(c, 'M-2 -5 L-2 -9 L2 -9 L2 -5', gold, cocoa, 1.2)
    c.rotate(Math.PI / 4)
  }
  oval(c, 0, 0, 6.8, 6.8, gold, cocoa, 1.2)
  oval(c, 0, 0, 3, 3, '#31645a', cocoa, 1.3)
  c.restore()
}

function workCap(c: Context, time: number) {
  path(c, 'M-30 6 Q-39 -8 -24 -16 L22 -15 Q38 -7 30 10 L24 5 L21 9 Q14 5 12 1 Q6 6 -2 7 L-1 2 Q-8 7 -17 6 L-16 1 Q-26 10 -30 6 Z', '#e65b22', cocoa, 2.1)
  place(c, 21, -21, .87, .87, () => {
    c.rotate(.55 + .14 * Math.sin(3.7 * time))
    path(c, 'M0 1 L5 -3 L-4 -6 L4 -9 L-3 -12 L1 -15', '', cocoa, 2.4)
    path(c, 'M-4 -15 L-4 -18 C-16 -28 -5 -36 1 -35 C12 -34 13 -24 5 -18 L5 -15 Z', '#ffe559', cocoa, 1.9)
    path(c, 'M-4 -14 H5 M-1 -15 L-3 -23 L1 -21 L4 -23 L2 -15', '', '#9f4823', 1.5)
    path(c, 'M-5 -26 Q-6 -30 -1 -31', '', 'white', 2)
    glint(c, 1, -27, 3.4 + 1.5 * Math.sin(5 * time))
  })
  path(c, 'M-31 -5 Q-33 -34 -6 -36 Q25 -38 32 -7 Z', shade(c, -35, -9, '#14d2c9', '#077878'), '#074d51', 2.1)
  path(c, 'M-21 -21 Q-16 -29 -9 -29 M-4 -30 H-2', '', '#8ff8dc', 2.7)
  path(c, 'M-34 -10 Q-3 -23 33 -10 L34 0 Q3 -10 -34 0 Z', '#a54c25', cocoa, 2.1)
  path(c, 'M-29 -7 Q-5 -16 29 -7', '', '#f59841', 2)
  place(c, -17, -11, 1.14, 1.14, () => gear(c, time * .55))
  place(c, -5, -18, .64, .64, () => gear(c, -time))
  for (const x of [9, 24]) oval(c, x, x === 9 ? -10 : -7, 2, 2, gold, cocoa, 1)
}

function elfEar(c: Context) {
  path(c, 'M24 13 Q35 14 46 2 Q51 1 45 18 Q41 31 25 31 Z', '#fdb57d', cocoa, 2.1)
  path(c, 'M30 20 L42 12 Q40 24 30 25', '#ed754e', '#c35837', 1.6)
  oval(c, 36, 29, 3.2, 3.5, gold, cocoa, 1.5)
}

function goggles(c: Context, time: number) {
  path(c, 'M-3 0 Q0 -4 3 0 M-25 -1 L-30 -3 M25 -1 L30 -3', '', cocoa, 5)
  pair(c, () => {
    // Wind the inner rim backwards so the lens remains transparent.
    path(c, 'M2 0 A12 12 0 1 1 26 0 A12 12 0 1 1 2 0 Z M5 0 A9 9 0 1 0 23 0 A9 9 0 1 0 5 0 Z',
      shade(c, -13, 11, '#fff28d', '#eb7b13'), cocoa, 1.7)
    oval(c, 14, 0, 9, 9, '#1eb2bd44')
    path(c, 'M8 -2 Q9 -6 14 -6 M22 7 L20 8', '', '#ffffffcb', 1.8)
    glint(c, 8, -8, 2.3 + Math.sin(time * 4))
  })
}

export function tinker(c: Context) {
  pair(c, () => elfEar(c))
  oval(c, 0, 17, 30, 29, '#ffc28a', cocoa, 2.2)
  workCap(c, 0)
  eyes(c, 14, 18)
  pair(c, () => {
    oval(c, 20, 31, 4.7, 2.6, '#ff8166')
    oval(c, 6, 28, 1, 1, '#a24e21')
    oval(c, 9, 29, 1, 1, '#a24e21')
  })
  place(c, 0, 18, 1, 1, () => goggles(c, 0))
  path(c, 'M-7 33 Q1 35 9 30 Q8 39 1 39 Q-4 39 -7 33 Z', '#973035', cocoa, 1.7)
  oval(c, 0, 36.5, 3, 1.5, '#ff8982')
}

// The fairy's cut stones and feathered wings frame the wearer's own eyes.
function gem(c: Context) {
  path(c, 'M0 -16 L10 -4 L6 8 L0 15 L-6 8 L-10 -4 Z', '#e141c7', plum)
  path(c, 'M0 -14 L-8 -4 L0 -2 L4 -5 Z M-8 -4 L-5 7 L0 -2 Z', '#ffb4ed')
  path(c, 'M0 -2 L8 -4 L5 7 L0 13 Z', '#8827a9')
  path(c, 'M0 10 L-3 4 L0 -1 L3 4 Z', '#ff79cd')
}

function tiara(c: Context, time: number) {
  pair(c, () => {
    path(c, 'M0 -20 Q11 -11 20 -29 Q22 -11 32 -17 L28 1 Q14 -6 0 -1', shade(c, -24, 0, '#ffe971', '#f88b23'), '#a34a1c', 2.1)
    oval(c, 20, -29, 3.5, 3.5, '#ff98e8', plum, 1.5)
    path(c, 'M0 -10 Q9 -17 18 -19 Q14 -9 9 -9', '#ab4dca', plum, 1.5)
    oval(c, 21, -10, 3.1, 3.1, '#6ff3f9', plum, 1.5)
  })
  path(c, 'M-29 -6 Q-18 -11 0 -5 Q18 -11 29 -6 L27 2 Q17 -3 0 4 Q-17 -3 -27 2 Z', '#ffd64f', '#9d4a21')
  place(c, 0, -13, 1.1, 1.25, () => gem(c))
  glint(c, -4, -19, 3.8 + 1.3 * Math.sin(4 * time))
  pair(c, () => {
    for (const x of [12, 19, 25]) oval(c, x, x === 19 ? -4 : -3, 1.8, 1.8, cream)
  })
}

function wing(c: Context) {
  path(c, 'M0 0 Q6 -15 24 -16 Q24 -5 15 -1 Q21 -2 24 -1 Q22 7 11 7 Q16 8 17 13 Q8 15 0 7 Z',
    shade(c, -14, 11, '#ffb0f1', '#a866ee'), plum, 1.8)
  path(c, 'M4 2 Q9 -7 18 -11 Q15 -4 4 2 M5 4 Q12 0 18 1 Q14 5 5 4 M5 6 L12 10 Q8 11 5 6', '#fff1ae')
  oval(c, 2, 3, 3.1, 3.1, '#83f6ff', plum, 1.5)
}

function stars(c: Context, time: number) {
  for (const [x, y, phase] of [[39, -14, 0], [-38, -6, 2], [-28, 25, 4], [29, 23, 1]]) {
    const size = .85 + .18 * Math.sin(time * 3 + phase)
    place(c, x, y + 1.3 * Math.cos(time * 2 + phase), size, size, () => {
      path(c, 'M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9 Z', gold, '#aa4e24', 1.3)
      glint(c, 0, 0, 3)
    })
  }
}

export function fairy(c: Context) {
  path(c, 'M-33 0 Q-31 -28 0 -24 Q32 -27 33 0 Q41 15 33 20 Q42 33 28 39 Q17 47 8 38 H-8 Q-18 47 -29 39 Q-41 34 -33 19 Q-41 13 -33 0', '#873382', plum, 2.1)
  oval(c, 0, 16, 26, 29, '#ffca9e', plum, 2.1)
  path(c, 'M-30 13 Q-19 10 -11 -1 Q-9 5 -13 8 Q-4 8 5 -2 Q13 8 29 11 L27 -12 Q0 -31 -26 -14 Z', '#bc56b7', plum, 2)
  pair(c, () => {
    place(c, 20, 11, 1.1, 1, () => wing(c))
    oval(c, 15, 28, 5, 3, '#ff7a88')
    path(c, 'M9 16 Q13 17 16 13', '', plum, 1.9)
  })
  eyes(c, 11, 19)
  path(c, 'M-6 31 Q0 38 6 31', '', plum, 2.2)
  place(c, 0, -11, 1, 1, () => tiara(c, 0))
  place(c, 0, -4, 1, 1, () => stars(c, 0))
}

export function drawMagic(c: Context, id: Look, face: Face, timeSeconds: number) {
  const { leftEye, rightEye, leftTemple, rightTemple, forehead, nose, mouth, chin } = face
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
  const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)
  const scale = Math.max(distance(leftTemple, rightTemple), .68 * distance(forehead, chin)) / 64
  if (!scale) return
  const eyes = midpoint(leftEye, rightEye)
  const temples = midpoint(leftTemple, rightTemple)
  const eyeScale = Math.max(.55, distance(leftEye, rightEye) / (28 * scale))
  const crown = midpoint(forehead, eyes)
  // Adjust hats for head turns without pulling them down toward the eyes.
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const offset = (temples.x - crown.x) * dx + (temples.y - crown.y) * dy
  crown.x += offset * dx * .8
  crown.y += offset * dy * .8

  function anchor(p: Point, draw: () => void) {
    c.save()
    c.translate(p.x, p.y)
    c.rotate(angle)
    c.scale(scale, scale)
    c.lineJoin = c.lineCap = 'round'
    draw()
    c.restore()
  }

  switch (id) {
    case 'yeti':
      anchor(crown, () => place(c, 0, 4, 1.07, 1.16, () => shag(c, timeSeconds)))
      for (const [eye, side] of [[leftEye, -1], [rightEye, 1]] as const) {
        anchor(eye, () => place(c, 0, -8, side * eyeScale, 1, () => scowl(c)))
      }
      anchor(nose, () => snout(c))
      anchor(mouth, () => fangs(c))
      break
    case 'tinker':
      anchor(temples, () => pair(c, () => place(c, 5, -16, 1, 1, () => elfEar(c))))
      anchor(crown, () => place(c, 0, -1, 1.08, 1, () => workCap(c, timeSeconds)))
      anchor(eyes, () => place(c, 0, 0, eyeScale, 1, () => goggles(c, timeSeconds)))
      break
    case 'fairy':
      anchor(crown, () => place(c, 0, 0, 1.03, 1.08, () => tiara(c, timeSeconds)))
      anchor(eyes, () => {
        pair(c, () => place(c, 14 * eyeScale + 7, -4, 1.18, 1, () => wing(c)))
        stars(c, timeSeconds)
      })
      break
  }
}

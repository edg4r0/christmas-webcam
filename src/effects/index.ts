import { winterIcons,winterFace,winterLook } from './winter'
import { maskIcons, drawMask, isMask } from './masks'
import type { Face, Point, Expression } from '../vision'
import { drawFable, scrooge, nutcracker, frost } from './fables'
import { drawMagic, yeti, tinker, fairy } from './magic'
import * as art from './art'

const icons = {
  ...maskIcons, ...winterIcons,
  santa: art.santa,
  reindeer: art.reindeer,
  elf: art.elf,
  snowman: art.snowman,
  gingerbread: art.gingerbread,
  party: art.party,
  scrooge, nutcracker, frost, yeti, tinker, fairy,
}

export type CostumeId = keyof typeof icons

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Draw a transparent tile illustration around the current origin. */
export function drawIcon(c: CanvasRenderingContext2D, id: CostumeId, size: number) {
  c.save()
  c.scale(size / 100, size / 100)
  c.lineCap = c.lineJoin = 'round'
  icons[id](c)
  c.restore()
}

/** Face points are in canvas pixels, prior to mirroring. */
export function drawCostume(c: CanvasRenderingContext2D, id: CostumeId, face: Face, timeSeconds: number, expression: Expression | null = null, lift = 0, maskFit = 0) {
  if (isMask(id)) return drawMask(c,id,face,expression,maskFit)

  const { leftEye, rightEye, leftTemple, rightTemple, forehead, chin, nose, mouth } = face
  const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)
  const eyes = midpoint(leftEye, rightEye)
  const temples = midpoint(leftTemple, rightTemple)
  const height = distance(forehead, chin)
  // Keep round artwork from collapsing when the person's head turns in profile.
  const width = Math.max(distance(leftTemple, rightTemple), height * .68)
  const scale = width / 64
  if (!scale || !height) return

  // In a three-quarter view the nose and lips shift to the side. Headwear
  // should stay centered on the skull while smaller features follow the face.
  function centered(point: Point, weight = .72): Point {
    const x = Math.cos(angle), y = Math.sin(angle)
    const delta = (temples.x - point.x) * x + (temples.y - point.y) * y
    return { x: point.x + weight * x * delta, y: point.y + weight * y * delta }
  }
  // Landmark 10 estimates the hairline. Follow the forehead-to-chin axis
  // for pitch and roll rather than shifting features in screen space.
  const crown = centered({
    x: forehead.x + (forehead.x-chin.x)*(.045+lift),
    y: forehead.y + (forehead.y-chin.y)*(.045+lift),
  })

  function anchor(point: Point, draw: () => void) {
    c.save()
    c.lineCap = c.lineJoin = 'round'
    c.translate(point.x, point.y)
    c.rotate(angle)
    c.scale(scale, scale)
    draw()
    c.restore()
  }

  if(id in winterIcons){
    const pet=winterFace(id)
    anchor(pet?midpoint(forehead,chin):crown,()=>{
      if(pet)c.scale(1+maskFit,(1+maskFit)*height/(64*scale))
      winterLook(c,id,expression?(expression.blinkL+expression.blinkR)/2:0,expression?.jaw??0)
    })
    return
  }
  switch (id) {
    case 'yeti': case 'tinker': case 'fairy':
      return drawMagic(c, id, face, timeSeconds, crown)
    case 'scrooge': case 'nutcracker': case 'frost':
      return drawFable(c, id, face, timeSeconds, crown)
    case 'santa':
      anchor(crown, () => art.place(c, 0, 10, 1.09, 1.16, () => art.santaHat(c)))
      anchor(centered(mouth, .5), () => art.place(c, 0, -17, 1, 1.12+Math.max(0,expression?.smile??0)*.85, () => art.beard(c)))
      anchor(midpoint(nose, mouth), () => art.place(c, 0, -10, .91, .87, () => art.whiskers(c)))
      break
    case 'reindeer':
      anchor(crown, () => {
        for (const side of [-1, 1]) {
          art.place(c, side * 2, 14, side, 1, () => art.antler(c))
          art.place(c, side * 6, 12, side, 1, () => art.deerEar(c))
        }
      })
      anchor(nose, () => art.place(c, 0, 0, .84, .84, () => art.rudolphNose(c, timeSeconds)))
      break
    case 'elf':
      anchor(temples, () => {
        for (const side of [-1, 1]) {
          art.place(c, side * 5, -17, side, 1, () => art.elfEar(c))
        }
      })
      anchor(crown, () => art.place(c, 0, -5, 1.13, 1, () => art.elfHat(c, timeSeconds)))
      break
    case 'snowman':
      anchor(crown, () => art.place(c, 0, 5+Math.max(0,expression?.smile??0)*9, 1.15, 1.08, () => art.topHat(c)))
      anchor(nose, () => art.carrot(c))
      anchor(mouth, () => art.place(c, 0, 4, 1, 1, () => art.smile(c)))
      break
    case 'gingerbread':
      anchor(centered(midpoint(forehead, chin)), () => {
        const size = Math.max(width / 46, height / 44) / scale * (1+maskFit)
        art.place(c, 0, 0, size, size, () => {
          art.cookieFace(c)
          art.place(c, 0, -13, .67, .57, () => art.santaHat(c))
        })
      })
      anchor(chin, () => art.place(c, 0, 6, 1.4, 1.4, () => art.bow(c)))
      break
    case 'party':
      anchor(eyes, () => {
        const fit = Math.max(.52, distance(leftEye, rightEye) / (44 * scale))
        art.place(c, 0, -1, fit, .7, () => art.glasses(c, timeSeconds))
      })
      break
  }
}

import type { Face } from '../vision'

export type Guest = {
  name: string
  image: HTMLCanvasElement
  position: 'mask' | 'hat' | 'side'
  size: number
  lift: number
}

/** The editor and the webcam use the same proportions relative to a tracked face. */
export function drawGuest(c: CanvasRenderingContext2D, guest: Guest, face: Face) {
  const { leftEye, rightEye, forehead, chin, leftTemple, rightTemple } = face
  const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)
  const h = Math.hypot(chin.x - forehead.x, chin.y - forehead.y)
  const w = Math.max(h * .68, Math.hypot(rightTemple.x - leftTemple.x, rightTemple.y - leftTemple.y))
  const { image, position, size, lift } = guest
  const fit = Math.min(1.65 * w / image.width, 1.4 * h / image.height)
  const scale = size / 100 * fit
  const width = image.width * scale, height = image.height * scale
  const x = (forehead.x + chin.x) / 2, y = (forehead.y + chin.y) / 2
  c.save()
  if (position === 'side') {
    // Keep the cameo on a consistent side and inside the picture when possible.
    c.translate(Math.max(width/2, x - w * .55 - width/2), y + h * .22)
  } else {
    c.translate(x, y)
    c.rotate(angle)
    if (position === 'hat') c.translate(0, -.32 * h - height / 2)
  }
  c.drawImage(image, -width/2, -height/2 - lift/100 * h, width, height)
  c.restore()
}

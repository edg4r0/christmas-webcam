export type Point = { x: number, y: number }
export type Gesture = 'palm' | 'peace' | 'thumb' | 'fist' | 'point' | 'rock'

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Input is in image pixels. Relative lengths avoid depending on handedness,
// distance to the camera, or whether the fingers are pointing straight up.
export function classify(hand: Point[]): Gesture | null {
  if (hand.length !== 21) return null
  const wrist = hand[0]
  const palm = Math.max(distance(hand[5], hand[17]), distance(wrist, hand[9]))
  if (!palm) return null

  let fingers = 0
  for (const tip of [8, 12, 16, 20]) {
    const base = hand[tip - 3], joint = hand[tip - 2], end = hand[tip]
    const straight = distance(base, end) > 0.87 * (distance(base, joint) + distance(joint, end))
    const reach = distance(wrist, end) - distance(wrist, joint)
    fingers <<= 1
    if (straight && reach > 0.12 * palm) fingers |= 1
    else if (reach > 0.05 * palm) return null // Ambiguous, partly curled.
  }
  switch (fingers) {
    // Require spread fingertips to avoid switching effects on folded arms.
    case 0b1111: return distance(hand[8], hand[20]) > 1.06 * palm ? 'palm' : null
    case 0b1100: return 'peace'
    case 0b1000: return 'point'
    case 0b1001: return 'rock'
    case 0: {
      const tip = hand[4]
      const above = Math.min(hand[5].y, hand[6].y, hand[9].y) - tip.y
      if (hand[2].y - tip.y > 0.36 * palm && above > 0.22 * palm) return 'thumb'
      if (distance(tip, hand[5]) < 0.72 * palm) return 'fist'
    }
  }
  return null
}

const HOLD_MS = 400
const RELEASE_MS = 150

/** A short gap in tracking is tolerated. Held signs only fire once. */
export class GestureHold {
  private current: Gesture | null = null
  private started = 0
  private previous = 0
  private lost: number | null = null
  private fired = false

  reset() {
    this.current = null
    this.lost = null
    this.fired = false
  }

  update(sign: Gesture | null, now: number) {
    // A suspended tab is not evidence that the pose was held.
    if (now - this.previous > 1500) this.reset()
    this.previous = now
    if (!sign) this.lost ??= now
    if (this.lost !== null && now - this.lost >= RELEASE_MS) this.reset()
    if (sign) {
      this.lost = null
      if (sign !== this.current) {
        this.current = sign
        this.started = now
        this.fired = false
      }
    }
    const progress = this.current ? Math.min(1, (now - this.started) / HOLD_MS) : 0
    const trigger = progress === 1 && !this.fired ? sign : null
    if (trigger) this.fired = true
    return { gesture: this.current, progress, trigger }
  }
}

import { Chaos } from './chaos'
import { drawGuest, type Guest } from './effects/guest'
import { drawCostume, type CostumeId } from './effects'
import type { Face, Tracking } from './vision'

const width = 1280
const height = 720

function layer() {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}

function cover(ctx: CanvasRenderingContext2D, image: HTMLImageElement | HTMLVideoElement) {
  const w = image instanceof HTMLVideoElement ? image.videoWidth : image.naturalWidth
  const h = image instanceof HTMLVideoElement ? image.videoHeight : image.naturalHeight
  if (!w || !h) return
  const scale = Math.max(width / w, height / h)
  ctx.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale)
}

function toPixels(face: Face): Face {
  const projected = { ...face }
  for (const key of Object.keys(projected) as (keyof Face)[]) {
    projected[key] = { x: face[key].x * width, y: face[key].y * height }
  }
  return projected
}

const flakes = Array.from({ length: 112 }, () => ({
  x: Math.random() * width, y: Math.random() * height,
  r: .8 + Math.random() ** 2 * 3.5, alpha: .36 + Math.random() * .58,
}))

export class Studio {
  readonly chaos = new Chaos()
  private readonly output: CanvasRenderingContext2D
  private readonly mask = layer()
  private readonly subject = layer()
  readonly source = layer()
  private face: Face | null = null
  private hasMatte = false
  private scene: HTMLImageElement | null
  private poster: HTMLImageElement
  private sceneLayer = layer()
  private cachedScene?: string
  private flareStart = -Infinity
  filter: CostumeId | Guest | null = null
  mirror = true
  snow = !matchMedia('(prefers-reduced-motion: reduce)').matches
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(canvas: HTMLCanvasElement, poster: HTMLImageElement) {
    this.output = canvas.getContext('2d', { alpha: false })!
    this.scene = this.poster = poster
  }

  get segment() { return Boolean(this.scene) }

  setScene(image: HTMLImageElement | null) {
    this.scene = image
    if (!image) this.hasMatte = false
    this.sparkle()
  }

  track(data: Tracking | null) {
    this.face = data?.face ? toPixels(data.face) : null
    this.chaos.hand = data?.hand ?? null
    const mask = data?.mask
    this.hasMatte = !!mask
    if (mask) {
      if (this.mask.canvas.width !== mask.width) this.mask.canvas.width = mask.width
      if (this.mask.canvas.height !== mask.height) this.mask.canvas.height = mask.height
      this.mask.putImageData(mask, 0, 0)
    }
  }

  capture(video: HTMLVideoElement) { cover(this.source, video) }

  clear() {
    this.track(null)
    for (const layer of [this.source, this.subject, this.mask]) {
      layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height)
    }
    this.paint(false, performance.now())
  }

  sparkle() {
    if (!this.reducedMotion) this.flareStart = performance.now()
  }

  paint(live: boolean, ms: number) {
    const c = this.output
    const time = ms / 1000
    const backdrop = live ? this.scene : this.scene ?? this.poster
    if (backdrop?.naturalWidth) {
      if (this.cachedScene !== backdrop.src) {
        this.sceneLayer.fillStyle = '#112940'
        this.sceneLayer.fillRect(0, 0, width, height)
        cover(this.sceneLayer, backdrop)
        this.cachedScene = backdrop.src
      }
      c.drawImage(this.sceneLayer.canvas, 0, 0)
    } else {
      c.fillStyle = '#14385b'
      c.fillRect(0, 0, width, height)
    }
    this.chaos.update(ms)
    if (this.chaos.active) this.chaos.background(c,ms)
    // Never expose the unmasked room while waiting for a replacement background.
    if (live && (!backdrop || this.hasMatte)) {
      let person = this.source
      if (backdrop) {
        person = this.subject
        person.drawImage(this.source.canvas, 0, 0)
        person.globalCompositeOperation = 'destination-in'
        person.drawImage(this.mask.canvas, 0, 0, width, height)
        person.globalCompositeOperation = 'source-over'
      }
      c.save()
      if (this.mirror) c.setTransform(-1, 0, 0, 1, width, 0)
      if (this.chaos.tiny && this.face) {
        const {nose} = this.face
        c.translate(nose.x,nose.y)
        c.scale(.28,.28)
        c.translate(-nose.x,-nose.y)
      }
      c.drawImage(person.canvas, 0, 0)
      if (this.chaos.santa && this.face) drawCostume(c,'santa',this.face,time)
      if (this.filter && this.face) {
        if (typeof this.filter === 'string') drawCostume(c, this.filter, this.face, this.reducedMotion ? 0 : time)
        else drawGuest(c, this.filter, this.face)
      }
      c.restore()
    }
    if (this.snow && !this.chaos.muted) {
      c.fillStyle = '#fff'
      for (const f of flakes) {
        const x = f.x + Math.sin(time * .85 + f.y) * 16
        const y = (f.y + time * (14 + f.r * 14)) % (height + 12) - 6
        c.beginPath()
        c.arc(x, y, f.r, 0, Math.PI * 2)
        c.globalAlpha = f.alpha
        c.fill()
      }
      c.globalAlpha = 1
    }
    if (this.chaos.active) this.chaos.overlay(c,ms,this.face,this.mirror,this.snow,live)
    const p = (ms - this.flareStart) / 800
    if (p >= 0 && p < 1) {
      c.fillStyle = '#ffe199'
      for (let i = 0; i < 26; i++) {
        const angle = i * 2.4, radius = (90 + (i % 5) * 35) * (1 + p * 2)
        c.save()
        c.translate(width / 2 + 1.4 * radius * Math.cos(angle), height / 2 + radius * Math.sin(angle))
        c.scale(1 - p, 1 - p)
        c.rotate(i + p)
        c.fill(new Path2D('M0 -16 Q2 -2 11 0 Q2 2 0 16 Q-2 2 -11 0 Q-2 -2 0 -16'))
        c.restore()
      }
    }
  }
}

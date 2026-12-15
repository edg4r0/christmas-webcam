import type { GestureHold, Point } from './gestures'
export type { Gesture, Point } from './gestures'

/** Normalized positions on the original frame. Left is the viewer's left. */
export interface Face {
  forehead: Point
  chin: Point
  nose: Point
  mouth: Point
  leftTemple: Point
  rightTemple: Point
  leftEye: Point
  rightEye: Point
}

export interface Expression {
  blinkL: number
  blinkR: number
  gazeX: number
  gazeY: number
  jaw: number
  smile: number
  brow: number
  turn?: number
  tilt?: number
  relief?: Float32Array
}
export interface Arm { elbow: Point, wrist?: Point }
export interface Shoulders { left: Point, right: Point, nose: Point, leftArm?: Arm, rightArm?: Arm }
export type Tracking = ReturnType<GestureHold['update']> & {
  hands?: Point[][]
  shoulders: Shoulders[]
  players: import('./players').Player[]
  /** Unmirrored person matte in the alpha channel, scaled to the whole frame. */
  mask: ImageData | null
}
type Options = { reactions:boolean, costumes:boolean, gestures: boolean, segment: boolean }
export type VisionRequest = { base: string } | (Options & { frame: ImageBitmap, now: number })
export type VisionReply = 'ready' | Tracking | { error: string }

const failure = 'Tracking unavailable. Try a recent browser with hardware acceleration enabled.'

/** One in-flight frame at most, including the asynchronous frame resize. */
export class Vision {
  private worker?: Worker
  private rejectStart?: (error: Error) => void
  private busy = false
  private last = -Infinity

  constructor(
    private onResult: (tracking: Tracking) => void,
    private onError: (message: string) => void,
  ) {}

  async start() {
    this.stop()
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    this.worker = worker
    return new Promise<void>((resolve, reject) => {
      this.rejectStart = reject
      worker.onerror = () => this.fail(worker, failure)
      worker.onmessageerror = () => this.fail(worker, failure)
      worker.onmessage = ({ data }: MessageEvent<VisionReply>) => {
        if (this.worker !== worker) return
        if (data === 'ready') {
          this.rejectStart = undefined
          resolve()
        } else if ('error' in data) {
          this.fail(worker, data.error)
        } else {
          this.busy = false
          this.onResult(data)
        }
      }
      worker.postMessage({ base: new URL(import.meta.env.BASE_URL, document.baseURI).href })
    })
  }

  async update(source: HTMLVideoElement | HTMLCanvasElement, options: Options) {
    const worker = this.worker
    const now = performance.now()
    if (!worker || this.rejectStart || this.busy || now - this.last < 30) return
    if ('readyState' in source && source.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
    const width = 'videoWidth' in source ? source.videoWidth : source.width
    const height = 'videoHeight' in source ? source.videoHeight : source.height
    if (!width || !height) return
    this.busy = true
    this.last = now
    const scale = Math.min(1, 640 / Math.max(width, height))
    try {
      const frame = await createImageBitmap(source, {
        resizeWidth: Math.round(width * scale), resizeHeight: Math.round(height * scale),
      })
      if (worker !== this.worker) return frame.close()
      worker.postMessage({ ...options, frame, now } satisfies VisionRequest, [frame])
    } catch {
      this.fail(worker, failure)
    }
  }

  private fail(worker: Worker, message: string) {
    if (worker !== this.worker) return
    const pending = this.rejectStart
    this.rejectStart = undefined
    this.stop()
    if (pending) pending(new Error(message))
    else this.onError(message)
  }

  stop() {
    this.worker?.terminate()
    this.worker = undefined
    this.rejectStart?.(new DOMException('Tracking stopped', 'AbortError'))
    this.rejectStart = undefined
    this.busy = false
    this.last = -Infinity
  }
}

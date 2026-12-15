import { FaceLandmarker, FilesetResolver, HandLandmarker, ImageSegmenter } from '@mediapipe/tasks-vision'
import { classify, GestureHold, type Point } from './gestures'
import type { Expression, Face, Tracking, VisionRequest } from './index'

// Keep this isolated worker's model/WASM requests local, including when a
// library attempts to send analytics. The page's fetch is unaffected.
const localFetch = self.fetch.bind(self)
self.fetch = async (request, init) => {
  const url = request instanceof Request ? request.url : request
  if (new URL(url, location.href).origin !== location.origin) throw new Error('External request blocked')
  return localFetch(request, init)
}

let faceModel: FaceLandmarker
let handModel: HandLandmarker
let personModel: ImageSegmenter
const hold = new GestureHold()

async function start(base: string) {
  const files = await FilesetResolver.forVisionTasks(base + 'wasm', true)
  // MediaPipe clears ModuleFactory after instantiation. Give each task its
  // own module identity so dynamic import runs the loader again.
  const wasm = (id: string) => ({ ...files, wasmLoaderPath: files.wasmLoaderPath + '#' + id })
  const options = (name: string) => ({
    runningMode: 'VIDEO' as const,
    baseOptions: { modelAssetPath: base + 'models/' + name },
  })
  faceModel = await FaceLandmarker.createFromOptions(wasm('face'), { ...options('face_landmarker.task'), outputFaceBlendshapes: true })
  handModel = await HandLandmarker.createFromOptions(wasm('hands'), {
    ...options('hand_landmarker.task'), numHands: 2,
  })
  personModel = await ImageSegmenter.createFromOptions(wasm('person'), {
    ...options('selfie_segmenter_landscape.tflite'), outputConfidenceMasks: true,
  })
}

let lastFace: Face | null = null
let seenAt = 0
let expression: Expression | null = null
function detectFace(frame: ImageBitmap, now: number) {
  const result = faceModel.detectForVideo(frame, now)
  const landmarks = result.faceLandmarks[0]
  if (!landmarks) return now - seenAt < 180 ? lastFace : null
  const point = (a: number, b = a): Point => ({
    x: (landmarks[a].x + landmarks[b].x) / 2,
    y: (landmarks[a].y + landmarks[b].y) / 2,
  })
  const scores = Object.fromEntries(result.faceBlendshapes[0].categories.map(x => [x.categoryName,x.score]))
  const clamp = (v:number) => Math.max(-1, Math.min(1,v))
  const mean = (key:string) => ((scores[key+'Left'] ?? 0)+(scores[key+'Right'] ?? 0))/2
  // Iris displacement relative to both eye corners, projected onto the head axes.
  const a = point(33,133), b = point(362,263)
  const iris = point(468,473)
  const dx = (b.x-a.x)*frame.width, dy = (b.y-a.y)*frame.height
  const x = (iris.x-(a.x+b.x)/2)*frame.width, y = (iris.y-(a.y+b.y)/2)*frame.height
  const span = Math.max(1,dx*dx+dy*dy)
  expression = {
    blinkL: Math.min(1,1.4*(scores.eyeBlinkRight ?? 0)),
    blinkR: Math.min(1,1.4*(scores.eyeBlinkLeft ?? 0)),
    gazeX: clamp(10*(x*dx+y*dy)/span), gazeY: clamp(13*(y*dx-x*dy)/span),
    jaw: Math.min(1,1.6*(scores.jawOpen ?? 0)),
    smile: clamp(mean('mouthSmile')-mean('mouthFrown')),
    brow: clamp((scores.browInnerUp ?? 0)+mean('browOuterUp')-mean('browDown')),
  }
  seenAt = now
  lastFace = {
    forehead: point(10), chin: point(152), nose: point(1), mouth: point(13, 14),
    leftTemple: point(234), rightTemple: point(454),
    leftEye: point(33, 133), rightEye: point(362, 263),
  }
  return lastFace
}

function detectGesture(frame: ImageBitmap, now: number) {
  const hands = handModel.detectForVideo(frame, now).landmarks
  for (const hand of hands) {
    const gesture = classify(hand.map(({ x, y }) => ({ x: x * frame.width, y: y * frame.height })))
    if (gesture) return gesture
  }
  return null
}

function segmentPerson(frame: ImageBitmap, now: number) {
  const result = personModel.segmentForVideo(frame, now)
  try {
    const mask = result.confidenceMasks?.[0]
    if (!mask) return null
    const confidence = mask.getAsFloat32Array()
    const image = new ImageData(mask.width, mask.height)
    // Uint8ClampedArray clips probabilities outside the soft edge.
    for (let i = 0; i < confidence.length; i++) {
      image.data[i * 4 + 3] = (confidence[i] - 0.25) * 510
    }
    return image
  } finally {
    result.close()
  }
}

self.onmessage = async ({ data }: MessageEvent<VisionRequest>) => {
  try {
    if ('base' in data) {
      await start(data.base)
      postMessage('ready')
      return
    }
    const { frame, now, gestures, segment } = data
    if (!gestures) hold.reset()
    const tracking: Tracking = {
      ...hold.update(gestures ? detectGesture(frame, now) : null, now),
      face: detectFace(frame, now),
      expression,
      mask: segment ? segmentPerson(frame, now) : null,
    }
    postMessage(tracking, { transfer: tracking.mask ? [tracking.mask.data.buffer] : [] })
  } catch (error) {
    console.error('Local tracking failed', error)
    postMessage({ error: 'Tracking unavailable. Check that the local models loaded and WebGL is enabled.' })
  } finally {
    if ('frame' in data) data.frame.close()
  }
}

import { FaceLandmarker, FilesetResolver, HandLandmarker, ImageSegmenter } from '@mediapipe/tasks-vision'
import { classify, GestureHold, type Point } from './gestures'
import type { Face, Tracking, VisionRequest } from './index'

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
  faceModel = await FaceLandmarker.createFromOptions(wasm('face'), options('face_landmarker.task'))
  handModel = await HandLandmarker.createFromOptions(wasm('hands'), {
    ...options('hand_landmarker.task'), numHands: 2,
  })
  personModel = await ImageSegmenter.createFromOptions(wasm('person'), {
    ...options('selfie_segmenter_landscape.tflite'), outputConfidenceMasks: true,
  })
}

let lastFace: Face | null = null
let seenAt = 0
function detectFace(frame: ImageBitmap, now: number) {
  const landmarks = faceModel.detectForVideo(frame, now).faceLandmarks[0]
  if (!landmarks) return now - seenAt < 180 ? lastFace : null
  const point = (a: number, b = a): Point => ({
    x: (landmarks[a].x + landmarks[b].x) / 2,
    y: (landmarks[a].y + landmarks[b].y) / 2,
  })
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
  const point = hands[0]?.[8]
  const tip = point ? { x: point.x, y: point.y } : null
  for (const hand of hands) {
    const gesture = classify(hand.map(({ x, y }) => ({ x: x * frame.width, y: y * frame.height })))
    if (gesture) return { tip, gesture }
  }
  return { tip, gesture: null }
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
    const hand = gestures ? detectGesture(frame, now) : null
    const tracking: Tracking = {
      hand: hand?.tip ?? null,
      ...hold.update(hand?.gesture ?? null, now),
      face: detectFace(frame, now),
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

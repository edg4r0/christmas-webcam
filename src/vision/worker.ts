import { Players } from './players'
import { PoseLandmarker, FaceLandmarker, FilesetResolver, HandLandmarker, ImageSegmenter } from '@mediapipe/tasks-vision'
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

let pose:PoseLandmarker|undefined
let loadPose:()=>Promise<PoseLandmarker>
let requested=false
let lastPose=-Infinity
let shoulders:Tracking['shoulders']=[]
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
  loadPose=()=>PoseLandmarker.createFromOptions(wasm('pose'),{
    ...options('pose_landmarker_lite.task'),numPoses:3,
  })
  faceModel = await FaceLandmarker.createFromOptions(wasm('face'), { ...options('face_landmarker.task'), numFaces: 3, outputFaceBlendshapes: true })
  handModel = await HandLandmarker.createFromOptions(wasm('hands'), {
    ...options('hand_landmarker.task'), numHands: 2,
  })
  personModel = await ImageSegmenter.createFromOptions(wasm('person'), {
    ...options('selfie_segmenter_landscape.tflite'), outputConfidenceMasks: true,
  })
}

const players=new Players()
function detectFaces(frame:ImageBitmap,now:number){
  const result=faceModel.detectForVideo(frame,now)
  return players.update(result.faceLandmarks.map((landmarks,index)=>{
    const point = (a: number, b = a): Point => ({
      x: (landmarks[a].x + landmarks[b].x) / 2,
      y: (landmarks[a].y + landmarks[b].y) / 2,
    })
    const scores = Object.fromEntries(result.faceBlendshapes[index].categories.map(x => [x.categoryName,x.score]))
    const clamp = (v:number) => Math.max(-1, Math.min(1,v))
    const mean = (key:string) => ((scores[key+'Left'] ?? 0)+(scores[key+'Right'] ?? 0))/2
    // Iris displacement relative to both eye corners, projected onto the head axes.
    const a = point(33,133), b = point(362,263)
    const iris = point(468,473)
    const dx = (b.x-a.x)*frame.width, dy = (b.y-a.y)*frame.height
    const x = (iris.x-(a.x+b.x)/2)*frame.width, y = (iris.y-(a.y+b.y)/2)*frame.height
    const span = Math.max(1,dx*dx+dy*dy)
    const eyeWidth=Math.max(.01,Math.hypot(dx,dy)/frame.width)
    // Sample depth across the tracked face in a roll-corrected eye coordinate frame.
    const relief=new Float32Array(17*17)
    const weights=new Float32Array(relief.length)
    for(const p of landmarks){
      const px=(p.x-(a.x+b.x)/2)*frame.width, py=(p.y-(a.y+b.y)/2)*frame.height
      const u=8+6*(px*dx+py*dy)/span, v=7+6*(py*dx-px*dy)/span
      const z=(landmarks[1].z-p.z)/eyeWidth
      for(let j=Math.floor(v);j<=v+1;j++)for(let i=Math.floor(u);i<=u+1;i++){
        if(i<0||j<0||i>16||j>16)continue
        const w=(1-Math.abs(i-u))*(1-Math.abs(j-v))
        weights[j*17+i]+=w
        relief[j*17+i]+=w*z
      }
    }
    for(let i=0;i<relief.length;i++) relief[i]/=Math.max(.15,weights[i])
    const expression:Expression = {
      relief,
      turn: clamp((landmarks[263].z-landmarks[33].z)/eyeWidth),
      tilt: clamp((landmarks[152].z-landmarks[10].z)/eyeWidth),
      blinkL: Math.min(1,1.4*(scores.eyeBlinkRight ?? 0)),
      blinkR: Math.min(1,1.4*(scores.eyeBlinkLeft ?? 0)),
      gazeX: clamp(10*(x*dx+y*dy)/span), gazeY: clamp(13*(y*dx-x*dy)/span),
      jaw: Math.min(1,1.6*(scores.jawOpen ?? 0)),
      smile: clamp(mean('mouthSmile')-mean('mouthFrown')),
      brow: clamp((scores.browInnerUp ?? 0)+mean('browOuterUp')-mean('browDown')),
    }
    const face:Face = {
      forehead: point(10), chin: point(152), nose: point(1), mouth: point(13, 14),
      leftTemple: point(234), rightTemple: point(454),
      leftEye: point(33, 133), rightEye: point(362, 263),
    }
    return {face,expression}
  }),now)
}

function detectGesture(frame: ImageBitmap, hands:Point[][]) {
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
    if(data.costumes && !requested){
      requested=true
      void loadPose().then(model=>{pose=model}).catch(()=>console.warn('Using face-based coat fit'))
    }
    if(!data.costumes)shoulders=[]
    else if(pose && now-lastPose>50){
      lastPose=now
      try{
        shoulders=pose.detectForVideo(frame,now).landmarks
          .filter(p=>p[11].visibility>.4&&p[12].visibility>.4)
          .map(p=>{
            const arm=(i:number)=>p[i].visibility>.42?{
              elbow:p[i],wrist:p[i+2].visibility>.4?p[i+2]:undefined,
            }:undefined
            return {left:p[12],right:p[11],nose:p[0],leftArm:arm(14),rightArm:arm(13)}
          })
      }catch{shoulders=[]}
    }
    if (!gestures) hold.reset()
    const hands=gestures||data.reactions?handModel.detectForVideo(frame,now).landmarks:[]
    const tracking: Tracking = {
      hands:data.reactions?hands:undefined,
      ...hold.update(gestures ? detectGesture(frame, hands) : null, now),
      shoulders,
      players: detectFaces(frame, now),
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

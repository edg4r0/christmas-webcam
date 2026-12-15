import './style.css'
import { setupRecording } from './recording'
import { Vision, type Tracking } from './vision'
import { Studio } from './studio'
import { byId, button, setup, toast, fullIcon, chime } from './ui'
import { hasBridge, VirtualCamera } from './bridge'
import { setupFilters } from './filters'
import { setupCards } from './cards'
import { download } from './local-images'

const canvas = byId<HTMLCanvasElement>('output')
const recording=setupRecording(canvas)
const stage = byId('stage')
const studio = new Studio(canvas, document.querySelector('[data-scene=village] img')!)
const dialog = byId<HTMLDialogElement>('dialog')
const devices = byId<HTMLSelectElement>('devices')
const video = document.createElement('video')
video.muted = video.playsInline = true
// The fallback preview is separate from the call and photo canvas.
video.hidden = true
canvas.after(video)
let waiting = 0
let ready = false
let failed = false

function previewState() {
  const previewOnly = live && studio.segment && !ready
  video.hidden = !previewOnly
  video.style.transform = studio.mirror ? 'scaleX(-1)' : ''
  byId('recovery').hidden = !failed
  button('plain').hidden = !studio.segment
  for (const id of ['photo','popout','bridge']) button(id).disabled = !live || previewOnly
  recording.available(live&&!previewOnly)
  button('movie').disabled = previewOnly
}

let live = false, starting = false, tracking = false, gestures = true
let stream: MediaStream | null = null
let session = 0
let cameraId = ''
let lastFrame = -1
let lastDraw = -Infinity
let popout: Window | null = null
let clean: CanvasRenderingContext2D | null = null

setup()
const filters = setupFilters(studio, show)
setupCards(canvas, () => live, show)

function progress(message: string) {
  const activity = byId('activity')
  activity.hidden = !message
  activity.textContent = message
}

function track(result: Tracking) {
  studio.track(result)
  if (!ready && (!studio.segment || result.mask)) {
    clearTimeout(waiting)
    ready = true
    previewState()
  }
  const hint = gestures && !studio.party.reactions && !studio.party.inGame && !dialog.open
    ? filters.handleGesture(result.gesture, result.trigger, result.progress)
    : ''
  progress(hint || (studio.filter && !result.players.length ? 'Move your face into view' : ''))
}

function trackingError(message: string) {
  clearTimeout(waiting)
  vision.stop()
  tracking = ready = false
  failed = true
  studio.track(null)
  progress(studio.segment ? 'Private camera preview' : '')
  byId('reason').textContent = message + (studio.segment
    ? ' Your room is visible only in this preview. Choose camera only to include it in photos and calls.'
    : ' Camera only is active. Face and hand effects are off.')
  previewState()
}

async function startTracking() {
  const current = session
  failed = ready = tracking = false
  previewState()
  progress('Loading face and hand tracking…')
  waiting = window.setTimeout(() => trackingError('Tracking took too long to load.'), 25000)
  try {
    await vision.start()
    if (current === session) tracking = true
  } catch (error) {
    if (current !== session || failed) return
    const message = location.protocol === 'file:'
      ? 'Tracking could not start from this file. Try the localhost launcher in Chrome or Edge.'
      : (error as Error).message
    trackingError(message)
  }
}

button('retry').onclick = startTracking
button('plain').onclick = () => document.querySelector<HTMLButtonElement>('[data-scene=none]')!.click()

const vision = new Vision(track, trackingError)
function render(ms: number) {
  requestAnimationFrame(render)
  if (ms - lastDraw < 30) return
  lastDraw = ms
  if (live && video.readyState >= 2 && video.currentTime !== lastFrame) {
    lastFrame = video.currentTime
    studio.capture(video)
    if (tracking) void vision.update(studio.source.canvas, { reactions:studio.party.reactions&&!studio.party.inGame, costumes: studio.party.coats||studio.party.reactions, gestures: gestures && !studio.party.reactions && !studio.party.inGame, segment: studio.segment })
  }
  studio.paint(live, ms)
  if (popout?.closed) clean = popout = null
  clean?.drawImage(canvas, 0, 0)
}
requestAnimationFrame(render)

function controls() {
  byId('welcome').hidden = live
  byId('status').hidden = live || starting
  byId('stop').hidden = !live && !starting
  button('start').disabled = starting
  button('start').querySelector('span')!.textContent = starting ? 'Connecting…' : 'Start camera'
  previewState()
  byId('call-hint').hidden = live
}

function stop() {
  recording.stop()
  session++
  clearTimeout(waiting)
  failed = ready = false
  virtual.stop()
  bridgeState(false)
  if (popout && !popout.closed) popout.close()
  clean = popout = null
  vision.stop()
  tracking = live = starting = false
  stream?.getTracks().forEach(t => t.stop())
  stream = video.srcObject = null
  lastFrame = -1
  studio.clear()
  progress('')
  controls()
}

async function start() {
  if (!navigator.mediaDevices?.getUserMedia) {
    toast('Camera access requires HTTPS or localhost in a supported browser.')
    return
  }
  const current = ++session
  starting = true
  controls()
  try {
    const feed = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 },
        ...cameraId ? { deviceId: { exact: cameraId } } : { facingMode: 'user' },
      },
    })
    if (current !== session) return feed.getTracks().forEach(t => t.stop())
    stream = feed
    const [track] = feed.getVideoTracks()
    track.onended = () => {
      if (current !== session) return
      stop()
      toast('The camera disconnected. Check your device and try again.')
    }
    video.srcObject = feed
    await video.play()
    if (current !== session) return
    live = true
    starting = false
    controls()
    await startTracking()
  } catch (error) {
    if (current !== session) return
    stop()
    const name = (error as Error).name
    if (name === 'NotAllowedError') toast('Camera access is off. Allow it in your browser’s site settings and try again.')
    else if (name === 'NotFoundError' || name === 'OverconstrainedError') toast('Camera not found. Connect one or choose another in Settings.')
    else toast('Couldn’t start the camera. Close other camera apps and try again.')
  }
}

button('start').onclick = start
button('stop').onclick = stop
window.addEventListener('pagehide', stop)

button('mirror').onclick = () => {
  button('mirror').ariaPressed = String(studio.mirror = !studio.mirror)
  previewState()
}
button('snow').ariaPressed = String(studio.snow)
button('snow').onclick = () => {
  button('snow').ariaPressed = String(studio.snow = !studio.snow)
}
button('gestures').onclick = () => {
  button('gestures').ariaChecked = String(gestures = !gestures)
  if (gestures && !live) show('gesture-help')
}

const scenes = document.querySelectorAll<HTMLButtonElement>('[data-scene]')
const input = byId<HTMLInputElement>('file')
const upload = document.querySelector<HTMLButtonElement>('[data-scene=upload]')!
function chooseScene(scene: HTMLButtonElement) {
  for (const item of scenes) item.ariaPressed = String(scene === item)
  studio.setScene(scene.querySelector('img'))
  if (failed) trackingError('Tracking is off. Retry to enable effects.')
  else previewState()
  chime(2)
}

for (const scene of scenes) {
  scene.onclick = () => {
    if (scene === upload) input.click()
    else chooseScene(scene)
  }
}
input.onchange = async () => {
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 20e6) {
    return toast('Choose a JPEG, PNG or WebP image under 20 MB.')
  }
  const custom = new Image()
  custom.src = URL.createObjectURL(file)
  custom.alt = ''
  try {
    await custom.decode()
  } catch {
    URL.revokeObjectURL(custom.src)
    return toast('Couldn’t read that picture. Try a different one.')
  }
  const old = upload.querySelector('img')
  if (old) URL.revokeObjectURL(old.src)
  const text = document.createElement('span')
  text.textContent = 'Change photo'
  upload.replaceChildren(custom, text)
  chooseScene(upload)
}

button('photo').onclick = () => {
  download(canvas, 'JollyCam')
  if (!studio.reducedMotion) byId('flash').animate([{ opacity: .95 }, { opacity: 0 }], 320)
  chime(3)
}

function show(id: string) {
  for (const page of dialog.querySelectorAll('section')) page.hidden = page.id !== id
  if (!dialog.open) dialog.showModal()
  button('close').focus()
}
button('close').onclick = () => dialog.close()
button('help').onclick = () => show('instructions')
button('guide').onclick = button('open-guide').onclick = () => show('gesture-help')
button('calls').onclick = () => show('connect')
button('settings').onclick = async () => {
  show('preferences')
  const help = byId('device-help')
  devices.replaceChildren(new Option('Default camera', ''))
  try {
    const list = await navigator.mediaDevices.enumerateDevices()
    const cameras = list.filter(d => d.kind === 'videoinput' && d.deviceId)
    for (const device of cameras) {
      devices.add(new Option(device.label || 'Camera ' + devices.length, device.deviceId))
    }
    devices.value = cameraId
    help.textContent = cameras.length ? 'Changing your camera will stop any active call output.' : 'Start the camera to see all available devices.'
  } catch {
    help.textContent = 'Your browser does not allow access to the camera list.'
  }
}
button('apply').onclick = () => {
  dialog.close()
  if (cameraId === devices.value) return
  cameraId = devices.value
  if (live || starting) { stop(); void start() }
}

function onFullScreen() {
  fullIcon(!!document.fullscreenElement || stage.classList.contains('full'))
}
document.addEventListener('fullscreenchange', onFullScreen)
button('expand').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (!stage.classList.contains('full') && document.fullscreenEnabled) {
    try { return await stage.requestFullscreen() } catch { /* use CSS fallback */ }
  }
  stage.classList.toggle('full')
  onFullScreen()
}
document.addEventListener('keydown', event => {
  if (event.target instanceof HTMLSelectElement) return
  if (event.repeat || dialog.open || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key === 'Escape') {
    stage.classList.remove('full')
    onFullScreen()
  }
  const key = event.key.toLowerCase()
  if (/^[1-6]$/.test(key)) filters.toggle(Number(key)-1)
  const shortcut = new Map([['0','reset'],['m','mirror'],['s','snow'],['p','photo'],['f','expand']]).get(key)
  if (shortcut) button(shortcut).click()
})

button('popout').onclick = () => {
  if (popout && !popout.closed) {
    popout.focus()
    dialog.close()
    return
  }
  popout = window.open('', '_blank', 'popup,width=960,height=540')
  dialog.close()
  if (!popout) return toast('Allow pop-ups for JollyCam to open the output window.')
  const doc = popout.document
  doc.title = 'JollyCam Output'
  doc.body.style.cssText = 'margin:0;background:black'
  const feed = doc.createElement('canvas')
  feed.width = canvas.width
  feed.height = canvas.height
  feed.style.cssText = 'display:block;width:100vw;height:100vh;object-fit:contain'
  doc.body.append(feed)
  clean = feed.getContext('2d')
}

let broadcasting = false
function bridgeState(active: boolean, message = 'Start the output, then choose the virtual camera in your call app.') {
  broadcasting = active
  button('calls').classList.toggle('on', active)
  button('bridge').textContent = active ? 'Stop virtual camera' : 'Start virtual camera'
  byId('bridge-state').textContent = message
}
const virtual = new VirtualCamera(message => {
  bridgeState(false, message)
  if (!dialog.open) toast(message)
})
void hasBridge().then(available => byId('native').hidden = !available)
button('bridge').onclick = async () => {
  if (broadcasting) {
    virtual.stop()
    bridgeState(false)
    return
  }
  button('bridge').disabled = true
  try {
    const name = await virtual.start(canvas)
    bridgeState(true, 'Streaming to ' + name + '. Select this camera in your call.')
  } catch (e) {
    if ((e as Error).name !== 'AbortError') bridgeState(false, (e as Error).message)
  } finally {
    previewState()
  }
}
controls()

import './style.css'
import { setupRecording } from './recording'
import { Vision, type Tracking } from './vision'
import { Studio } from './studio'
import { byId, button, setup, toast, fullIcon, chime } from './ui'
import { hasBridge, VirtualCamera } from './bridge'
import { setupFilters } from './filters'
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
}

let live = false, starting = false, tracking = false, gestures = true
let stream: MediaStream | null = null
let session = 0
let cameraId = ''
const cameraName=()=>stream?.getVideoTracks()[0]?.label || (cameraId ? devices.selectedOptions[0]?.text : '') || 'Choose camera'
function cameraLabel(){
  for(const id of ['camera-choice','video-camera'])button(id).textContent=cameraName()+' ▾'
}
let lastFrame = -1
let lastDraw = -Infinity
let popout: Window | null = null
let clean: CanvasRenderingContext2D | null = null

setup()
const filters = setupFilters(studio)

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
  const hint = gestures && !dialog.open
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
    if (tracking) void vision.update(studio.source.canvas, { costumes: studio.party.coats, gestures, segment: studio.segment })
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
  button('camera-toggle').hidden=live
  button('camera-toggle').disabled=starting
  byId('connection').textContent=live?'Camera on':starting?'Connecting…':'Camera off'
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
  cameraLabel()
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
    cameraLabel()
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

button('camera-toggle').onclick=start
button('camera-choice').onclick=()=>button('settings').click()
const panels=document.querySelectorAll<HTMLButtonElement>('[data-pane]')
function panel(name:string){
  const dock=document.querySelector<HTMLElement>('.dock')!
  dock.hidden=!name
  document.querySelector('main')!.classList.toggle('wide',!name)
  for(const tab of panels){
    const active=tab.dataset.pane===name
    tab.ariaPressed=String(active)
    byId(tab.getAttribute('aria-controls')!).hidden=!active
    if(active)byId('panel-title').textContent=tab.textContent!.trim()
  }
  dock.scrollTop=0
}
for(const tab of panels)tab.onclick=()=>panel(tab.dataset.pane!)
button('collapse').onclick=()=>panel('')
button('start').onclick = start
button('stop').onclick = stop
window.addEventListener('pagehide', stop)

button('mirror').onclick = () => {
  button('mirror').ariaPressed = String(studio.mirror = !studio.mirror)
  previewState()
}
for(const tab of document.querySelectorAll<HTMLButtonElement>('[data-fx]')){
  tab.onclick=()=>{
    for(const item of document.querySelectorAll<HTMLButtonElement>('[data-fx]')){
      item.ariaPressed=String(item===tab)
      byId(item.dataset.fx!).hidden=item!==tab
    }
    document.querySelector('.dock')!.scrollTop=0
  }
}
const atmosphere=byId<HTMLSelectElement>('atmosphere')
atmosphere.onchange=()=>{
  studio.atmosphere=atmosphere.value
  if(atmosphere.value&&!studio.party.motion)button('cinema').click()
}
const snow=byId<HTMLInputElement>('snow')
let lastSnow=35
function snowfall(value:number){
  snow.value=String(studio.snow=value)
  byId('amount').textContent=value+'%'
  if(value)lastSnow=value
}
snow.oninput=()=>snowfall(snow.valueAsNumber)
snowfall(studio.snow)
button('gestures').onclick = () => {
  button('gestures').ariaChecked = String(gestures = !gestures)
  if (gestures && !live) show('gesture-help')
}

const scenes = document.querySelectorAll<HTMLButtonElement>('[data-scene]')
const input = byId<HTMLInputElement>('file')
const upload = document.querySelector<HTMLButtonElement>('[data-scene=upload]')!
let custom:HTMLImageElement|HTMLVideoElement|undefined
let selection=0
const pause=button('pause-video')
function chooseScene(scene: HTMLButtonElement) {
  selection++
  for (const item of scenes) item.ariaPressed = String(scene === item)
  const media=scene===upload?custom:scene.querySelector('img')
  studio.setScene(media??null)
  pause.hidden=!(media instanceof HTMLVideoElement)
  if(media instanceof HTMLVideoElement){
    pause.textContent='Pause background'
    void media.play().catch(()=>{if(media===custom)pause.textContent='Play background'})
  }
  if (failed) trackingError('Tracking is off. Retry to enable effects.')
  else previewState()
  chime(2)
}
pause.onclick=async()=>{
  if(!(custom instanceof HTMLVideoElement))return
  if(custom.paused){
    try{await custom.play()}catch{return toast('Video playback failed. Try MP4 or WebM.')}
  }else custom.pause()
  pause.textContent=custom.paused?'Play background':'Pause background'
}
button('choose-video').onclick=()=>input.click()
for(const scene of scenes)scene.onclick=()=>scene===upload&&!custom?input.click():chooseScene(scene)
input.onchange = async () => {
  const file=input.files?.[0]
  if(!file)return
  input.value=''
  if(!file.type.startsWith('video/'))return toast('Choose an MP4 or WebM video.')
  await loadScene(file)
}
byId<HTMLFormElement>('ai').onsubmit=e=>{
  e.preventDefault()
  const idea=byId<HTMLInputElement>('idea').value.trim()
  if(!idea)return toast('Describe a scene first.')
  const prompt='Generate a widescreen 16:9 Christmas webcam background. Keep the center uncluttered for a person, no people or lettering. Scene: '+idea
  window.open('https://chatgpt.com/?q='+encodeURIComponent(prompt),'_blank','noopener,noreferrer')
}
document.addEventListener('paste',e=>{
  if(byId('video-panel').hidden||dialog.open)return
  const image=Array.from(e.clipboardData?.files??[]).find(f=>f.type.startsWith('image/'))
  if(image){e.preventDefault();void loadScene(image)}
})
async function loadScene(file:File){
  const movie=file.type.startsWith('video/')
  if(!movie&&(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>20e6)){
    return toast('Choose an MP4, WebM or a JPEG, PNG or WebP under 20 MB.')
  }
  const request=++selection
  const media=movie?document.createElement('video'):new Image()
  const url=URL.createObjectURL(file)
  try{
    if(media instanceof HTMLVideoElement){
      media.muted=media.loop=media.playsInline=true
      await new Promise<void>((resolve,reject)=>{
        const timer=window.setTimeout(reject,15000)
        media.onloadeddata=()=>{clearTimeout(timer);resolve()}
        media.onerror=()=>{clearTimeout(timer);reject()}
        media.src=url
      })
    }else{
      media.alt=''
      media.src=url
      await media.decode()
    }
  }catch{
    URL.revokeObjectURL(url)
    if(request===selection)toast('Could not open that file. Try an MP4, WebM or photo.')
    return
  }
  if(request!==selection){URL.revokeObjectURL(url);return}
  const old=custom
  custom=media
  const text=document.createElement('span')
  text.textContent=movie?'My video':'AI scene'
  upload.hidden=false
  upload.replaceChildren(media,text)
  chooseScene(upload)
  if(old)URL.revokeObjectURL(old.src)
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
const discover=button('discover')
const help=byId('device-help')
let scan=0
async function listCameras(request=false, preferred=cameraId){
  const token=++scan
  discover.disabled=devices.disabled=button('apply').disabled=true
  help.textContent=request?'Allow video in your browser to list cameras.':'Checking cameras…'
  let probe:MediaStream|undefined
  let issue=''
  try {
    if(!navigator.mediaDevices?.enumerateDevices)throw new Error()
    if(request&&!stream){
      try{probe=await navigator.mediaDevices.getUserMedia({video:true,audio:false})}
      catch(error){
        issue=(error as Error).name==='NotAllowedError'
          ?'Allow camera access in your browser’s site settings. If you are in an embedded preview, open JollyCam directly in Chrome or Edge.'
          :'Could not open the default camera. Close other camera apps or select another device.'
      }
    }
    const list=await navigator.mediaDevices.enumerateDevices()
    if(token!==scan)return
    const cameras=list.filter(d=>d.kind==='videoinput'&&d.deviceId)
    devices.replaceChildren(new Option('Browser default',''))
    cameras.forEach((d,i)=>devices.add(new Option(d.label||'Camera '+(i+1),d.deviceId)))
    devices.value=cameras.some(d=>d.deviceId===preferred)?preferred:''
    const named=cameras.some(d=>d.label)
    discover.textContent=named||stream?'Refresh cameras':'Allow camera access'
    help.textContent=issue||(preferred&&!devices.value?'Previous camera unavailable. Choose a camera.':
      named?'Choose a camera and press Use camera. Switching stops any recording and call output.':
      request?'No named cameras found. Check browser permissions and connect your webcam.':
      'Allow access to see camera names. This briefly opens the default camera without audio.')
    devices.disabled=!cameras.length
    button('apply').disabled=false
  }catch{
    if(token===scan)help.textContent='Camera list unavailable. Open the HTTPS site directly in Chrome or Edge.'
  }finally{
    probe?.getTracks().forEach(track=>track.stop())
    if(token===scan)discover.disabled=false
  }
}
button('settings').onclick=()=>{
  show('preferences')
  button('apply').textContent=live?'Use camera':'Use camera & start'
  void listCameras()
}
button('video-camera').onclick=()=>button('settings').click()
discover.onclick=()=>void listCameras(true,devices.value)
navigator.mediaDevices?.addEventListener?.('devicechange',()=>{
  if(dialog.open&&!byId('preferences').hidden&&!discover.disabled)void listCameras(false,devices.value)
})
button('apply').onclick=()=>{
  dialog.close()
  if(cameraId===devices.value&&live)return
  cameraId=devices.value
  if(live||starting)stop()
  cameraLabel()
  void start()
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
  if (event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return
  if (event.repeat || dialog.open || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key === 'Escape') {
    stage.classList.remove('full')
    onFullScreen()
  }
  const key = event.key.toLowerCase()
  if (/^[1-6]$/.test(key)) filters.toggle(Number(key)-1)
  const shortcut = new Map([['0','reset'],['m','mirror'],['p','photo'],['f','expand']]).get(key)
  if(key==='s')snowfall(studio.snow?0:lastSnow)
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

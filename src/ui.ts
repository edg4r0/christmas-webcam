import { createIcons, createElement, Video, VideoOff, Volume2, VolumeX, CircleHelp, Settings, Snowflake, Camera, FlipHorizontal, MonitorUp, Maximize, Minimize, RotateCcw, Sparkles, Hand, Image, Ban, Upload, LockKeyhole, ArrowRight, X, ExternalLink, Clapperboard, Download } from 'lucide'

export const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const button = (id: string) => byId<HTMLButtonElement>(id)
function lights() {
  // Two sweeps of holiday lights, drawn at the tangent of each cable.
  const bulbs = ['#e74348', '#ffbf26', '#12a074', '#44add8']
  let svg = '<path d="M-5 -6Q125 74 250 -7Q375 74 505 -6" stroke="#285746" stroke-width="2.5" fill="none"/>'
  for (let i = 0; i < 16; i++) {
    const t = ((i % 8) + .5) / 8
    const y = -6.5 + 161 * t * (1 - t)
    const x = (t + Math.floor(i / 8)) * 250
    const color = bulbs[(i + Math.floor(i / 8)) % 4]
    svg += `<g transform="translate(${x},${y}) rotate(${(1 - 2*t)*33 + Math.sin(i*2)*10})">
      <rect x="-4" width="8" height="8" rx="2" fill="#285746"/>
      <ellipse cy="16" rx="11" ry="14" fill="${color}" opacity=".09"/>
      <path d="M-4 6Q-10 18 0 24Q10 18 4 6Z" fill="${color}"/>
      <path d="M-2 10L-2 14" stroke="#fff" opacity=".64" stroke-width="2" stroke-linecap="round"/></g>`
  }
  document.querySelector('.lights')!.innerHTML = svg
}

export function setup() {
  createIcons({ nameAttr: 'data-i', icons: { Video, VideoOff, VolumeX, CircleHelp, Settings, Snowflake, Camera, FlipHorizontal, MonitorUp, Maximize, RotateCcw, Sparkles, Hand, Image, Ban, Upload, LockKeyhole, ArrowRight, X, ExternalLink, Clapperboard, Download } })
  lights()
}

export function fullIcon(full: boolean) {
  button('expand').replaceChildren(createElement(full ? Minimize : Maximize))
  button('expand').ariaLabel = button('expand').title = full ? 'Exit full screen' : 'Full screen'
}

let toastTimer = 0
export function toast(message: string) {
  const target = byId('toast')
  ;(document.fullscreenElement ?? document.body).append(target)
  target.textContent = message
  target.hidden = false
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => target.hidden = true, 4800)
}

let sound: AudioContext | undefined
export function chime(index: number) {
  if (document.body.classList.contains('no-cheer') || !sound || button('audio').ariaPressed !== 'true') return
  const pitch = [523, 587, 659, 698, 784, 880][index % 6]
  const tones = index===6 ? [156,115,85] : index===7 ? [523,659,784,1046] : [pitch,pitch*1.5,pitch*2]
  for (const [step, frequency] of tones.entries()) {
    const t = sound.currentTime + step * .105
    const note = sound.createOscillator(), gain = sound.createGain()
    if(index===6)note.type='sawtooth'
    note.frequency.value = frequency
    gain.gain.setValueAtTime(.0001, t)
    gain.gain.exponentialRampToValueAtTime(.065, t + .012)
    gain.gain.exponentialRampToValueAtTime(.0001, t + .68)
    note.connect(gain).connect(sound.destination)
    note.start(t)
    note.stop(t + .7)
  }
}

button('audio').onclick = () => {
  const audio = button('audio')
  const on = audio.ariaPressed !== 'true'
  audio.ariaPressed = String(on)
  audio.title = on ? 'Mute sound effects' : 'Enable sound effects'
  audio.replaceChildren(createElement(on ? Volume2 : VolumeX))
  if (on) {
    sound ??= new AudioContext()
    void sound.resume()
    chime(0)
  }
}

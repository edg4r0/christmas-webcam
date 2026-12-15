import { byId, button } from './ui'
import { drawGuest, type Guest } from './effects/guest'
import { readPicture } from './local-images'

const preview = byId<HTMLCanvasElement>('cast-preview').getContext('2d')!
const dialog = byId<HTMLDialogElement>('dialog')
const name = byId<HTMLInputElement>('cast-name')
const file = byId<HTMLInputElement>('cast-file')
const position = byId<HTMLSelectElement>('cast-place')
const size = byId<HTMLInputElement>('cast-size')
const lift = byId<HTMLInputElement>('cast-lift')
const help = byId('cast-info')
let draft: Guest | null = null
let revision = 0

// A still reference head allows positioning before requesting camera access.
function update() {
  const c = preview
  const y = position.value === 'hat' ? 226 : 158
  const x = position.value === 'side' ? 416 : 320
  c.fillStyle = '#e1f3ec'
  c.fillRect(0,0,640,320)
  c.save()
  c.translate(x, y)
  c.fillStyle = '#1a8366'
  c.beginPath()
  c.ellipse(0,181,144,98,0,0,2*Math.PI)
  c.fill()
  c.fillStyle = '#ffcc95'
  c.beginPath()
  c.ellipse(0,0,73,87,0,0,2*Math.PI)
  c.fill()
  c.fillStyle = c.strokeStyle = '#56322f'
  for (const dx of [-28,28]) {
    c.beginPath()
    c.ellipse(dx,-6,6,10,0,0,2*Math.PI)
    c.fill()
  }
  c.beginPath()
  c.arc(0,24,18,.2,Math.PI-.2)
  c.lineWidth = 6
  c.lineCap = 'round'
  c.stroke()
  c.restore()
  byId('cast-adjust').hidden = !draft
  button('cast-save').disabled = !draft
  button('cast-choose').querySelector('span')!.textContent = draft ? 'Change artwork' : 'Choose artwork'
  if (!draft) return
  draft.position = position.value as Guest['position']
  draft.size = Number(size.value)
  draft.lift = Number(lift.value)
  drawGuest(c, draft, {
    forehead:{x,y:y-87}, chin:{x,y:y+87}, nose:{x,y:y+12}, mouth:{x,y:y+38},
    leftEye:{x:x-28,y:y-6}, rightEye:{x:x+28,y:y-6},
    leftTemple:{x:x-73,y}, rightTemple:{x:x+73,y},
  })
}

for (const control of [position, size, lift]) control.oninput = update
dialog.addEventListener('close', () => { draft = null; revision++ })
button('cast-choose').onclick = () => file.click()
file.onchange = async () => {
  const input = file.files?.[0]
  if (!input) return
  file.value = ''
  const request = ++revision
  help.textContent = 'Opening image…'
  button('cast-save').disabled = true
  try {
    const image = await readPicture(input, 1024)
    if (revision !== request) return
    if (!name.value.trim()) name.value = input.name.replace(/\.[^.]+$/, '').slice(0,20)
    draft = { image, name: '', position: 'mask', size: 100, lift: 0 }
    help.textContent = ''
  } catch {
    if (revision !== request) return
    help.textContent = 'Choose a valid PNG, WebP or JPEG under 20 MB.'
  }
  update()
}

export function editCast(index: number, guest: Guest | null, save: (guest: Guest | null) => void) {
  revision++
  draft = guest ? { ...guest } : null
  byId('cast-title').textContent = (guest ? 'Edit character ' : 'Add character ') + (index + 1)
  help.textContent = ''
  name.value = guest?.name ?? ''
  position.value = guest?.position ?? 'mask'
  size.value = String(guest?.size ?? 100)
  lift.value = String(guest?.lift ?? 0)
  button('cast-save').onclick = () => {
    if (draft) save({ ...draft, name: name.value.trim() || 'Guest ' + (index + 1) })
    dialog.close()
  }
  button('cast-remove').hidden = !guest
  button('cast-remove').onclick = () => {
    save(null)
    dialog.close()
  }
  update()
}

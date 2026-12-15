import { reactions } from './chaos'
import { createElement, ImagePlus, Pencil, ShieldOff, Timer, BadgeCheck, OctagonX, Shrink, Crown } from 'lucide'
import { button, byId, chime } from './ui'
import { editCast } from './cast-editor'
import { drawIcon, type CostumeId } from './effects'
import type { Guest } from './effects/guest'
import type { Studio } from './studio'
import type { Gesture } from './vision'

const sets = {
  classics: [
    ['santa','Santa','#ffefe9'], ['reindeer','Reindeer','#fff3dc'],
    ['elf','Elf','#e9f7e9'], ['snowman','Snowman','#e8f4ff'],
    ['gingerbread','Gingerbread','#fff1e2'], ['party','Party Specs','#f5edfc'],
  ],
  characters: [
    ['yeti','Grumpy Yeti','#f1eaff'], ['tinker','Tinker Elf','#e4f6ed'],
    ['scrooge','Scrooge','#fff4df'], ['nutcracker','Nutcracker','#ffebe7'],
    ['frost','Jack Frost','#e4f4ff'], ['fairy','Sugar Plum','#ffeaf5'],
  ],
} as const satisfies Record<string, readonly (readonly [CostumeId,string,string])[]>

const gestures = [
  ['palm','Spread palm'], ['peace','Peace sign'], ['thumb','Thumbs up'],
  ['fist','Closed fist'], ['point','Index up'], ['rock','Index + pinky'],
] as const

type Pack = keyof typeof sets | 'cast' | 'c1'

function icon(look: Studio['filter']) {
  if (!look) return createElement(ImagePlus)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 200
  const ctx = canvas.getContext('2d')!
  ctx.translate(100,100)
  if (typeof look === 'string') drawIcon(ctx, look, 194)
  else {
    const { image } = look
    const ratio = 192 / Math.max(image.width, image.height)
    ctx.scale(ratio, ratio)
    ctx.drawImage(image, -image.width / 2, -image.height / 2)
  }
  return canvas
}

export function setupFilters(studio: Studio, show: (page:string) => void) {
  const cast: (Guest | null)[] = gestures.map(() => null)
  let pack: Pack = 'classics'
  let selected: number | null = 0

  function slot(i: number) {
    if (pack === 'c1') {
      const [,label,color] = reactions[i]
      return { look: null, label, color }
    }
    if (pack === 'cast') {
      return { look: cast[i], label: cast[i]?.name ?? 'Add image', color: '#eef7ef' }
    }
    const [look, label, color] = sets[pack][i]
    return { look, label, color }
  }

  function select(i: number | null) {
    selected = i
    if(pack==='c1')studio.chaos.trigger(i===null?null:reactions[i][0])
    studio.filter = i === null ? null : slot(i).look
    byId('filters').querySelectorAll<HTMLButtonElement>('.filter').forEach((tile, n) => {
      tile.ariaPressed = String(n === selected)
    })
    if (i !== null) {
      studio.sparkle()
      chime(pack==='c1' && (i===3 || i===0)?6:i)
    }
  }

  function edit(i: number) {
    show('edit-cast')
    editCast(i, cast[i], next => {
      cast[i] = next
      render()
      select(next ? i : selected === i ? null : selected)
    })
  }

  function toggle(i: number) {
    if (pack==='cast' && !slot(i).look) return edit(i)
    select(i === selected ? null : i)
  }

  function render() {
    const tiles = byId('filters'), signs = byId('signs')
    tiles.replaceChildren()
    signs.replaceChildren()
    for (const [i, [, gesture]] of gestures.entries()) {
      const { look, label, color } = slot(i)
      const picture = () => pack==='c1'
        ? createElement([ShieldOff,Timer,BadgeCheck,OctagonX,Shrink,Crown][i])
        : icon(look)
      const cell = document.createElement('div')
      cell.className = 'filter-slot'
      const tile = document.createElement('button')
      tile.className = 'filter'
      tile.dataset.id = pack==='c1' ? reactions[i][0] : typeof look === 'string' ? look : 'guest-' + (i + 1)
      tile.title = label + ' • ' + gesture + ' or ' + (i + 1)
      tile.ariaLabel = look || pack==='c1' ? label : 'Add image ' + (i + 1)
      tile.style.setProperty('--tint', color)
      const key = document.createElement('kbd')
      key.textContent = String(i+1)
      const caption = document.createElement('span')
      caption.textContent = label
      tile.append(key, picture(), caption)
      tile.onclick = () => toggle(i)
      cell.append(tile)
      if (pack === 'cast' && look) {
        const change = document.createElement('button')
        change.className = 'edit-guest'
        change.ariaLabel = change.title = 'Edit ' + label
        change.append(createElement(Pencil))
        change.onclick = () => edit(i)
        cell.append(change)
      }
      tiles.append(cell)
      const row = document.createElement('div')
      const hint = document.createElement('span')
      hint.textContent = gesture
      row.append(picture(), look || pack==='c1' ? label : 'Empty slot ' + (i + 1), hint)
      signs.append(row)
    }
  }

  const packs = ['classics','characters','c1','cast'] as const
  function changePack(next: Pack) {
    if (pack === next) return
    pack = next
    studio.chaos.enable(pack==='c1',()=>select(null))
    for (const id of packs) button(id).ariaPressed = String(id === pack)
    render()
    select(pack==='c1' ? null : selected !== null && slot(selected).look ? selected : null)
  }

  for (const id of packs) button(id).onclick = () => changePack(id)
  button('reset').onclick = () => select(null)
  render()
  select(0)
  const requested = new URLSearchParams(location.search).get('pack')
  if (requested==='characters'||requested==='c1') changePack(requested)
  return {
    toggle,
    handleGesture(sign: Gesture | null, trigger: Gesture | null, progress: number) {
      const i = gestures.findIndex(([type]) => type === sign)
      if (i < 0 || (pack==='cast' && !slot(i).look)) return ''
      if (trigger) toggle(i)
      return progress < 1 ? slot(i).label + ' · ' + Math.floor(progress * 100) + '%' : ''
    },
  }
}

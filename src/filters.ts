import {winterFace} from './effects/winter'
import { isMask, portraits } from './effects/masks'
import { createElement, ImagePlus, Pencil } from 'lucide'
import { button, byId, chime } from './ui'
import { editCast } from './cast-editor'
import { drawIcon, type CostumeId } from './effects'
import type { Guest } from './effects/guest'
import type { Studio } from './studio'
import type { Gesture } from './vision'

export const sets = {
  festive:[
    ['beanie','Cocoa Beanie','#ffe9df'],['wreath','Holly Wreath','#e2f5dc'],['lights','Tree Lights','#f0e8fe'],
    ['parcel','Gift Box','#ffe3e8'],['candles','Candle Crown','#fff3ce'],['bells','Jingle Bells','#fcf0dd'],
  ],
  friends:[
    ['polar','Polar Bear','#dfedff'],['fox','Holly Fox','#ffebdf'],['penguin','Snow Penguin','#dff7fa'],
    ['mouse','Christmas Mouse','#fde9fe'],['owl','Winter Owl','#ffeecf'],['pup','Santa Paws','#ffdfdf'],
  ],
  tales: [
    ['krampus','Krampus','#f2e5de'], ['father','Father Christmas','#e7f5e4'],
    ['past','Christmas Past','#eaf6ff'], ['carol','Caroler','#ffeddb'],
    ['haunted','Haunted Toy','#fff1ca'], ['tired','Mall Santa','#ffe1e3'],
  ],
  legends: [
    ['belsnickel','Belsnickel','#f5e5d6'], ['queen','Snow Queen','#daf0fe'],
    ['maker','Toymaker Elf','#e5f5da'], ['nicholas','St. Nicholas','#fff0c7'],
    ['plum','Sugar Plum','#ffe3eb'], ['winter','Old Man Winter','#e3efff'],
  ],
  masks: [
    ['claus','Santa Claus','#f4e6ff'], ['mrs','Mrs. Claus','#eeeaff'],
    ['ebenezer','E. Scrooge','#ddf6e7'], ['soldier','Nutcracker','#fff0d8'],
    ['marley','Jacob Marley','#dbf5ff'], ['present','Yule Spirit','#ffe6ec'],
  ],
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

type Pack = keyof typeof sets | 'cast'

function icon(look: Studio['filter']) {
  if (!look) return createElement(ImagePlus)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 200
  const ctx = canvas.getContext('2d')!
  ctx.translate(100,100)
  if (typeof look === 'string') {
    const paint = () => drawIcon(ctx, look, 194)
    if (isMask(look) && !portraits.complete) portraits.addEventListener('load', paint, { once:true })
    else paint()
  }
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
    if (pack === 'cast') {
      return { look: cast[i], label: cast[i]?.name ?? 'Add image', color: '#eef7ef' }
    }
    const [look, label, color] = sets[pack][i]
    return { look, label, color }
  }

  function select(i: number | null) {
    selected = i
    studio.filter = i === null ? null : slot(i).look
    byId('judgement').hidden = studio.filter !== 'belsnickel'
    studio.resetGame()
    const mask = usesMaskSize()
    byId('fit').hidden = typeof studio.filter !== 'string' || studio.filter === 'party'
    byId('fit-label').textContent = mask ? 'Mask size' : 'Hat height'
    height.min = mask ? '-8' : '-25'
    height.value = String(Math.round(100*(mask ? studio.maskFit : studio.hatHeight)))
    button('center-hat').title = mask ? 'Reset mask size' : 'Reset hat height'
    byId('filters').querySelectorAll<HTMLButtonElement>('.filter').forEach((tile, n) => {
      tile.ariaPressed = String(n === selected)
    })
    if (i !== null) {
      studio.sparkle()
      chime(i)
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
    if (!slot(i).look) return edit(i)
    select(i === selected ? null : i)
  }

  function render() {
    const tiles = byId('filters'), signs = byId('signs')
    tiles.replaceChildren()
    signs.replaceChildren()
    for (const [i, [, gesture]] of gestures.entries()) {
      const { look, label, color } = slot(i)
      const cell = document.createElement('div')
      cell.className = 'filter-slot'
      const tile = document.createElement('button')
      tile.className = 'filter'
      tile.dataset.id = typeof look === 'string' ? look : 'guest-' + (i + 1)
      tile.title = label + ' • ' + gesture + ' or ' + (i + 1)
      tile.ariaLabel = look ? label : 'Add image ' + (i + 1)
      tile.style.setProperty('--tint', color)
      const key = document.createElement('kbd')
      key.textContent = String(i+1)
      const caption = document.createElement('span')
      caption.textContent = label
      const sign = document.createElement('small')
      const hand = new Image()
      hand.src = './hands/' + ['1f590','270c','1f44d','270a','261d','1f918'][i] + '.svg'
      hand.alt = ''
      sign.append(hand, gesture)
      tile.ariaDescription = gesture + ', shortcut ' + (i+1)
      tile.append(key, icon(look), caption, sign)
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
      row.append(icon(look), look ? label : 'Empty slot ' + (i + 1), hint)
      signs.append(row)
    }
  }

  const groups:Record<string,Pack[]>={
    classics:['classics','festive'],characters:['characters','friends'],
    masks:['masks','legends','tales'],cast:['cast']
  }
  function changePack(next:Pack){
    pack=next
    const pages=byId('pages')
    pages.replaceChildren()
    for(const [id,group] of Object.entries(groups)){
      const active=group.includes(pack)
      button(id).ariaPressed=String(active)
      if(!active||group.length===1)continue
      group.forEach((key,i)=>{
        const page=document.createElement('button')
        page.textContent=(i*6+1)+'–'+(i+1)*6
        page.ariaLabel='Looks '+page.textContent
        page.ariaPressed=String(key===pack)
        page.onclick=()=>changePack(key)
        pages.append(page)
      })
    }
    render()
    select(selected!==null&&slot(selected).look?selected:null)
  }
  for(const [id,group] of Object.entries(groups))button(id).onclick=()=>changePack(group[0])
  const height = byId<HTMLInputElement>('height')
  function usesMaskSize() { return pack==='friends'||(typeof studio.filter==='string'&&winterFace(studio.filter))||pack === 'tales' || pack === 'legends' || pack === 'masks' || studio.filter === 'gingerbread' }
  function adjustFit() {
    if (usesMaskSize()) studio.maskFit = Number(height.value)/100
    else studio.hatHeight = Number(height.value)/100
  }
  height.oninput = adjustFit
  button('center-hat').onclick = () => { height.value='0'; adjustFit() }
  button('judge').onclick = () => studio.judge()
  button('clear-verdict').onclick = () => studio.resetGame()
  button('reset').onclick = () => {studio.party.reset();select(null)}
  const requested=new URLSearchParams(location.search).get('pack')
  changePack(Object.values(groups).flat().find(key=>key===requested)??'classics')
  return {
    toggle,
    handleGesture(sign: Gesture | null, trigger: Gesture | null, progress: number) {
      const i = gestures.findIndex(([type]) => type === sign)
      if (i < 0 || !slot(i).look) return ''
      if (trigger) toggle(i)
      return progress < 1 ? slot(i).label + ' · ' + Math.floor(progress * 100) + '%' : ''
    },
  }
}

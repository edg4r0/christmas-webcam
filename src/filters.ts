import {winterFace} from './effects/winter'
import { isMask, sheet } from './effects/masks'
import { button, byId, chime } from './ui'
import { drawIcon, type CostumeId } from './effects'
import type { Studio } from './studio'

export const sets = {
  cinema:[
    ['specs','Round Specs','#fff0db'],['sweater','Knit Cap','#ffe3e3'],
    ['grouch','Green Grouch','#e6f6df'],['helper','Happy Helper','#f1f7df'],
    ['cranky','Cranky Santa','#ffe5db'],['mitten','Home Alone','#e4edff'],
  ],
  encore:[['neighbor','Gift Dad','#e7edff'],['wail','Silent Scream','#ede8f7']],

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

type Pack = keyof typeof sets

function icon(look: CostumeId) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 200
  const ctx = canvas.getContext('2d')!
  ctx.translate(100,100)
  if (typeof look === 'string') {
    const paint = () => drawIcon(ctx, look, 194)
    if (isMask(look) && !sheet(look).complete) sheet(look).addEventListener('load', paint, { once:true })
    else paint()
  }
  return canvas
}

export function setupFilters(studio: Studio) {
  let pack: Pack = 'classics'
  let selected: number | null = 0

  function slot(i: number) {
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
    byId('filters').querySelectorAll<HTMLButtonElement>('.filter').forEach((tile) => {
      const active=tile.dataset.pack===pack
      tile.classList.toggle('active-set',active)
      tile.title=tile.ariaLabel+(active?' · '+(Number(tile.dataset.slot)+1):'')
      tile.ariaPressed=String(active&&Number(tile.dataset.slot)===selected)
    })
    if (i !== null) {
      studio.sparkle()
      chime(i)
    }
  }

  function toggle(i: number) {
    if(!sets[pack][i])return
    select(i === selected ? null : i)
  }

  function render(group:Pack[]) {
    const tiles = byId('filters')
    tiles.replaceChildren()
    for(const keyPack of group)for(const [i,[look,label,color]] of sets[keyPack].entries()){
      const cell = document.createElement('div')
      cell.className = 'filter-slot'
      const tile = document.createElement('button')
      tile.className = 'filter'
      tile.dataset.id = look
      tile.dataset.pack=keyPack
      tile.dataset.slot=String(i)
      tile.ariaLabel = label
      tile.style.setProperty('--tint', color)
      const key = document.createElement('kbd')
      key.textContent = String(i+1)
      const caption = document.createElement('span')
      caption.textContent = label
      tile.append(key,icon(look),caption)
      tile.onclick=()=>{
        if(pack===keyPack)return toggle(i)
        pack=keyPack
        select(i)
      }
      cell.append(tile)
      tiles.append(cell)
    }
  }

  const groups:Record<string,Pack[]>={
    characters:['classics','festive','characters','friends'],
    masks:['cinema','encore','masks','legends','tales']
  }
  function changePack(next:Pack){
    pack=next
    for(const [id,group] of Object.entries(groups)){
      const active=group.includes(pack)
      button(id).ariaPressed=String(active)
      if(active)render(group)
    }
    select(selected!==null&&!sets[pack][selected]?0:selected)
    const grid=byId('filters')
    const first=grid.querySelector<HTMLElement>('.active-set')!
    grid.scrollTop=first.getBoundingClientRect().top-grid.getBoundingClientRect().top-5
  }
  for(const [id,group] of Object.entries(groups))button(id).onclick=()=>changePack(group[0])
  const height = byId<HTMLInputElement>('height')
  function usesMaskSize() { return pack==='cinema'||pack==='encore'||pack==='friends'||(typeof studio.filter==='string'&&winterFace(studio.filter))||pack === 'tales' || pack === 'legends' || pack === 'masks' || studio.filter === 'gingerbread' }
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
  return {toggle}
}

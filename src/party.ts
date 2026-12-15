import { sets } from './filters'
import { button, byId } from './ui'
import type { CostumeId } from './effects'

import type { Tracking } from './vision'

import type { Fit } from './vision/garment'

type Player=Tracking['players'][number]
type Look=CostumeId|null
type C=CanvasRenderingContext2D
const original=new Image(),extra=new Image()
extra.src='./wardrobe.png'
original.src='./coats.png'
const looks=Object.values(sets).flat()
export class Party {
  size=1
  lift=0
  coats=false
  style:number|null=null
  knit=false
  globe=false

  get individual(){return this.split}
  private split=false
  private ids:number[]=[]
  private picks=new Map<number,CostumeId|null>()
  constructor(){
    const toggle=(id:string,action:(value:boolean)=>void)=>{
      const el=button(id)
      el.onclick=()=>{el.ariaPressed=String(el.ariaPressed!=='true');action(el.ariaPressed==='true')}
    }
    const size=byId<HTMLInputElement>('coat-size'),lift=byId<HTMLInputElement>('coat-lift')
    const adjust=()=>{
      this.size=size.valueAsNumber/100
      this.lift=lift.valueAsNumber/100
      byId('coat-value').textContent=size.value+'%'
      byId('lift-value').textContent=lift.value
    }
    size.oninput=lift.oninput=adjust
    button('restore-fit').onclick=()=>{size.value='100';lift.value='0';adjust()}
    toggle('globe',v=>this.globe=v)
    const choices=document.querySelectorAll<HTMLButtonElement>('#wardrobe button')
    for(const choice of choices)choice.onclick=()=>{
      this.coats=choice.ariaPressed!=='true'
      this.knit=this.coats&&choice.id==='knit'
      this.style=this.coats&&choice.dataset.coat!==undefined?Number(choice.dataset.coat):null
      choices.forEach(b=>b.ariaPressed=String(this.coats&&choice===b))
    }
    toggle('individual',v=>{
      this.split=v
      byId('roster').hidden=!v
      this.ids=[]
      this.picks.clear()
      this.roster([])
    })
  }
  reset(){
    if(this.split)button('individual').click()
    document.querySelector<HTMLButtonElement>('#wardrobe [aria-pressed=true]')?.click()
    if(this.globe)button('globe').click()
  }
  private roster(ids:number[]){
    const panel=byId('assignments')
    panel.replaceChildren()
    if(!ids.length){panel.textContent='Waiting for faces…';return}
    ids.forEach((id,i)=>{
      const label=document.createElement('label')
      label.textContent='Player '+(i+1)
      const select=document.createElement('select')
      select.add(new Option('Shared filter',''))
      for(const [key,name] of looks)select.add(new Option(name,key))
      select.value=this.picks.get(id)??''
      select.onchange=()=>{
        if(select.value)this.picks.set(id,select.value as CostumeId)
        else this.picks.set(id,null)
      }
      label.append(select)
      panel.append(label)
    })
  }
  look(id:number,shared:Look):Look{
    return this.picks.get(id)??shared
  }
  update(players:Player[],mirror:boolean){
    const ids=[...players].sort((a,b)=>(a.face.nose.x-b.face.nose.x)*(mirror?-1:1)).map(p=>p.id)
    if(this.split&&ids.join()!==this.ids.join()){
      ids.forEach((id,i)=>{
        if(!this.ids.includes(id)&&!this.picks.has(id))this.picks.set(id,sets.legends[i][0])
      })
      this.roster(ids)
    }
    this.ids=ids
  }
}

export function dress(c:C,fit:Fit,look:Look,knit=false,override:number|null=null){
  const {x,y,w,roll,left,right}=fit
  const id=typeof look==='string'?look:''
  const choice=override??(id==='sweater'?7:id==='neighbor'?6:id==='helper'?1:id==='mitten'||id==='grouch'?2:id==='queen'||id==='frost'?4:id==='gingerbread'?5:id==='carol'?6:id==='beanie'?7:['father','maker','tinker','elf','fairy','plum','present'].includes(id)?1:
    ['krampus','belsnickel','ebenezer','scrooge','marley','yeti','reindeer'].includes(id)?2:
    ['haunted','past','nutcracker','soldier','queen','winter','frost'].includes(id)?3:0)
  const coats=choice>=4?extra:original,style=choice%4
  if(!coats.naturalWidth)return
  c.save()
  const ox=style%2*627+2, oy=Math.floor(style/2)*627+2
  c.translate(x,y);c.rotate(roll);c.scale(w/623,w/623)
  c.translate(-311.5,-118)
  // The shoulder caps overlap this inset armhole, even when both arms lift.
  c.clip(new Path2D('M146 0H477L484 115L458 235L458 386L490 623H133L165 386L165 235L139 115Z'))
  c.drawImage(coats,ox,oy,623,623,0,0,623,623)
  if(knit){
    c.save()
    c.beginPath();c.roundRect(174,179,275,270,38);c.clip()
    c.fillStyle='#075440e6';c.fillRect(172,174,280,280)
    c.textAlign='center'
    for(let i=0;i<7;i++){
      c.fillStyle=i%2?'#ffdf9c':'#fffcdf';c.font='bold 33px sans-serif'
      c.fillText(i===3?'HO HO HO':i%2?'✦  ♥  ✦  ♥  ✦':'❄  ✶  ❄  ✶  ❄',311,210+38*i)
    }
    c.restore()
  }
  c.restore()
  for(const side of [-1,1]){
    const {shoulder,elbow,wrist}=side<0?left:right
    function segment(start:typeof shoulder,end:typeof shoulder,lower:boolean){
      const dx=end.x-start.x,dy=end.y-start.y
      const length=Math.max(1,Math.hypot(dx,dy)),radius=w*(lower ? .088 : .105)
      c.save()
      c.translate(start.x,start.y)
      c.rotate(Math.atan2(dy,dx)-Math.PI/2)
      c.beginPath()
      c.roundRect(-radius,-radius,2*radius,length+radius+(lower?3:radius*.72),[radius,radius,lower?8:radius,lower?8:radius])
      c.clip()
      const total=length+radius+(lower?3:radius*.72)
      c.drawImage(sleeve(coats,choice,ox,oy,side,lower),-radius,-radius,2*radius,total)
      const shade=c.createLinearGradient(-radius,0,radius,0)
      shade.addColorStop(0,'#10040766');shade.addColorStop(.37,'#ffffff0a');shade.addColorStop(1,'#10040777')
      c.fillStyle=shade;c.fillRect(-radius,-radius,2*radius,total)
      c.restore()
    }
    segment(shoulder,elbow,false)
    segment(elbow,wrist,true)
  }
}

// Straighten each photographed sleeve once. Scaling one continuous texture
// prevents fine seams between strips when the elbow rotates.
const sleeves=new Map<string,HTMLCanvasElement>()
function sleeve(image:HTMLImageElement,id:number,ox:number,oy:number,side:number,lower:boolean){
  const key=[id,side,lower].join('/')
  const cached=sleeves.get(key)
  if(cached)return cached
  const canvas=document.createElement('canvas')
  const from=lower?298:102,to=lower?595:344
  canvas.width=76;canvas.height=to-from
  const c=canvas.getContext('2d')!
  for(let row=0;row<canvas.height;row++){
    const t=row/canvas.height
    const inset=lower?113-43*t:151-40*t
    const mid=side<0?inset:623-inset
    c.drawImage(image,ox+mid-38,oy+from+row,76,1,0,row,76,1)
  }
  sleeves.set(key,canvas)
  return canvas
}

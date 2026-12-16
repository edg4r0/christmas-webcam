import { button, byId } from './ui'
import type { CostumeId } from './effects'

import type { Fit } from './vision/garment'

type Look=CostumeId|null
type C=CanvasRenderingContext2D
const original=new Image(),extra=new Image()
extra.src='./wardrobe.png'
original.src='./coats.png'
const wool=new Image()
wool.src='./knits.png'
export class Party {
  size=1
  lift=0
  coats=false
  style:number|null=null
  globe=false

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
      this.style=this.coats&&choice.dataset.coat!==undefined?Number(choice.dataset.coat):null
      choices.forEach(b=>b.ariaPressed=String(this.coats&&choice===b))
    }
  }
  reset(){
    document.querySelector<HTMLButtonElement>('#wardrobe [aria-pressed=true]')?.click()
    if(this.globe)button('globe').click()
  }
}

export function dress(c:C,fit:Fit,look:Look,override:number|null=null){
  const {x,y,w,roll,left,right}=fit
  const id=typeof look==='string'?look:''
  const choice=override??(id==='grouch'?8:id==='sweater'?9:id==='neighbor'?6:id==='helper'?1:id==='mitten'?2:id==='queen'||id==='frost'?4:id==='gingerbread'?5:id==='carol'?6:id==='beanie'?7:['father','maker','tinker','elf','fairy','plum','present'].includes(id)?1:
    ['krampus','belsnickel','ebenezer','scrooge','marley','yeti','reindeer'].includes(id)?2:
    ['haunted','past','nutcracker','soldier','queen','winter','frost'].includes(id)?3:0)
  const knitted=choice>=8
  const coats=knitted?wool:choice>=4?extra:original,style=knitted?choice-8:choice%4
  if(!coats.naturalWidth)return
  c.save()
  const ox=knitted?style%3*418:style%2*627+2
  const oy=knitted?Math.floor(style/3)*418:Math.floor(style/2)*627+2
  c.translate(x,y);c.rotate(roll);c.scale(w/623,w/623)
  c.translate(-311.5,-118)
  // The shoulder caps overlap this inset armhole, even when both arms lift.
  c.clip(new Path2D('M146 0H477L484 115L458 235L458 386L490 623H133L165 386L165 235L139 115Z'))
  if(knitted)c.drawImage(coats,ox+24,oy+1,370,411,0,0,623,623)
  else c.drawImage(coats,ox,oy,623,623,0,0,623,623)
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
    if(id>=8){
      const y=lower?200+t*208:66+t*160
      const x=lower?53-19*t:91-38*t
      c.drawImage(image,ox+(side<0?x:418-x)-21,oy+y,42,1,0,row,76,1)
      continue
    }
    const inset=lower?113-43*t:151-40*t
    const mid=side<0?inset:623-inset
    c.drawImage(image,ox+mid-38,oy+from+row,76,1,0,row,76,1)
  }
  sleeves.set(key,canvas)
  return canvas
}

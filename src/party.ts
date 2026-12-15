import { sets } from './filters'
import { button, byId } from './ui'
import type { CostumeId } from './effects'

import type { Tracking, Face, Shoulders } from './vision'

type Player=Tracking['players'][number]
type Look=CostumeId|null
type C=CanvasRenderingContext2D
const original=new Image(),extra=new Image()
extra.src='./wardrobe.png'
original.src='./coats.png'
const looks=Object.values(sets).flat()
export class Party {
  coats=false
  style:number|null=null
  knit=false
  globe=false
  motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
  get individual(){return this.split}
  private split=false
  private ids:number[]=[]
  private picks=new Map<number,CostumeId|null>()
  constructor(){
    const toggle=(id:string,action:(value:boolean)=>void)=>{
      const el=button(id)
      el.onclick=()=>{el.ariaPressed=String(el.ariaPressed!=='true');action(el.ariaPressed==='true')}
    }
    toggle('globe',v=>this.globe=v)
    const choices=document.querySelectorAll<HTMLButtonElement>('#wardrobe button')
    for(const choice of choices)choice.onclick=()=>{
      this.coats=choice.ariaPressed!=='true'
      this.knit=this.coats&&choice.id==='knit'
      this.style=this.coats&&choice.dataset.coat!==undefined?Number(choice.dataset.coat):null
      choices.forEach(b=>b.ariaPressed=String(this.coats&&choice===b))
    }
    button('cinema').ariaPressed=String(this.motion)
    toggle('cinema',v=>this.motion=v)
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

export function dress(c:C,face:Face,look:Look,pose?:Shoulders,knit=false,override:number|null=null){

  const {chin,forehead}=face
  const h=Math.hypot(chin.x-forehead.x,chin.y-forehead.y)
  const id=typeof look==='string'?look:''
  const choice=override??(id==='queen'||id==='frost'?4:id==='gingerbread'?5:id==='carol'?6:id==='beanie'?7:['father','maker','tinker','elf','fairy','plum','present'].includes(id)?1:
    ['krampus','belsnickel','ebenezer','scrooge','marley','yeti','reindeer'].includes(id)?2:
    ['haunted','past','nutcracker','soldier','queen','winter','frost'].includes(id)?3:0)
  const coats=choice>=4?extra:original,style=choice%4
  if(!coats.naturalWidth)return
  let x=chin.x,y=chin.y+.31*h,w=3.35*h,roll=0
  if(pose){
    const dx=(pose.right.x-pose.left.x)*1280,dy=(pose.right.y-pose.left.y)*720
    x=(pose.left.x+pose.right.x)*640
    y=(pose.left.y+pose.right.y)*360
    w=Math.min(4.3*h,Math.max(h*2.7,Math.hypot(dx,dy)*1.67))
    roll=Math.max(-.42,Math.min(.42,Math.atan2(dy,Math.abs(dx))))
  }
  c.save()
  const ox=style%2*627+2, oy=Math.floor(style/2)*627+2
  c.translate(x,y);c.rotate(roll);c.scale(w/623,w/623)
  c.translate(-311.5,-118)
  // Keep an untracked side intact. Remove only the sleeves we can articulate.
  const left=pose?.leftArm, right=pose?.rightArm
  const seam=(side:number)=>side===1?'L478 80L460 224L448 369L488 623':'L145 80L163 224L175 369L135 623'
  c.beginPath()
  const body=new Path2D('M0 0H623'+(right?seam(1):'V623')+
    (left?'H135L175 369L163 224L145 80':'H0')+'Z')
  c.clip(body)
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
  if(!pose)return
  for(const side of [-1,1]){
    const arm=side<0?left:right
    if(!arm)continue
    const a=side<0?pose.left:pose.right
    const shoulder={x:a.x*1280,y:a.y*720}
    const elbow={x:arm.elbow.x*1280,y:arm.elbow.y*720}
    const wrist=arm.wrist?{x:arm.wrist.x*1280,y:arm.wrist.y*720}:
      {x:elbow.x+(elbow.x-shoulder.x)*.65,y:elbow.y+w*.32}
    function segment(start:typeof shoulder,end:typeof shoulder,lower:boolean){
      const dx=end.x-start.x,dy=end.y-start.y
      const length=Math.max(w*.065,Math.hypot(dx,dy)),radius=w*(lower ? .091 : .101)
      c.save()
      c.translate(start.x,start.y)
      c.rotate(Math.atan2(dy,dx)-Math.PI/2)
      c.beginPath()
      c.roundRect(-radius,-radius,2*radius,length+radius+(lower?3:radius*.72),[radius,radius,lower?8:radius,lower?8:radius])
      c.clip()
      // Rectify the slant in the photographed sleeve before rotating it onto the bone.
      const from=lower?270:66,to=lower?572:355
      const total=length+radius+(lower?3:radius*.72)
      for(let j=0;j<24;j++){
        const t=j/24
        const inset=lower?101-40*t:157-56*t
        const mid=side<0?inset:623-inset
        c.drawImage(coats,ox+mid-50,oy+from+(to-from)*t,100,(to-from)/24+1,
          -radius,-radius+total*t,radius*2,total/24+1.2)
      }
      const shade=c.createLinearGradient(-radius,0,radius,0)
      shade.addColorStop(0,'#10040766');shade.addColorStop(.37,'#ffffff0a');shade.addColorStop(1,'#10040777')
      c.fillStyle=shade;c.fillRect(-radius,-radius,2*radius,total)
      c.restore()
    }
    segment(shoulder,elbow,false)
    segment(elbow,wrist,true)
  }
}

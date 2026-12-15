import { sets } from './filters'
import { button, byId, chime } from './ui'
import type { CostumeId } from './effects'
import type { Guest } from './effects/guest'
import type { Tracking, Face, Shoulders } from './vision'

type Player=Tracking['players'][number]
type Look=CostumeId|Guest|null
type C=CanvasRenderingContext2D
const coats=new Image()
coats.src='./coats.png'
const looks=Object.values(sets).flat()
const names=new Map<CostumeId,string>(looks.map(([id,name])=>[id,name]))
const instructions:Record<string,string>={
  roulette:'Shuffle looks every 15 seconds. Some show your face. Enable sound for bells.',
  laugh:'Keep a straight face for 10 seconds. A big smile knocks you out!',
  express:'Follow the elf’s expression cues. Score a point for each of five challenges.',
}
const cues=['Open wide','Smile','Raise your eyebrows','Close both eyes','Make a surprised face']
function matches(p:Player,i:number){
  const e=p.expression
  return [e.jaw>.52,e.smile>.52,e.brow>.58,Math.min(e.blinkL,e.blinkR)>.72,e.brow>.35&&e.jaw>.35][i]
}
export class Party {
  coats=false
  reactions=false
  knit=false
  globe=false
  tree=false
  motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
  get inGame(){return this.playing||Boolean(this.message)}
  get individual(){return this.split||this.shuffled.size>0}
  private split=false
  private ids:number[]=[]
  private picks=new Map<number,CostumeId|null>()
  private shuffled=new Map<number,CostumeId>()
  private scores=new Map<number,number>()
  private done=new Set<number>()
  private mode=byId<HTMLSelectElement>('mode')
  private started=0
  private round=-1
  private playing=false
  private message=''
  private hint=byId('game-hint')
  private flash=0
  constructor(){
    const toggle=(id:string,action:(value:boolean)=>void)=>{
      const el=button(id)
      el.onclick=()=>{el.ariaPressed=String(el.ariaPressed!=='true');action(el.ariaPressed==='true')}
    }
    toggle('react',v=>{this.reactions=v;byId('cue-help').hidden=!v})
    toggle('globe',v=>this.globe=v)
    toggle('tree',v=>this.tree=v)
    toggle('knit',v=>{
      this.knit=v
      if(v&&!this.coats)button('outfits').click()
    })
    toggle('outfits',v=>{
      this.coats=v
      if(!v&&this.knit)button('knit').click()
    })
    button('cinema').ariaPressed=String(this.motion)
    toggle('cinema',v=>this.motion=v)
    toggle('individual',v=>{
      this.split=v
      byId('roster').hidden=!v
      this.ids=[]
      this.picks.clear()
      this.roster([])
    })
    this.mode.onchange=()=>this.stop()
    button('play').onclick=()=>{
      if(this.playing)return this.stop()
      this.message=''
      this.playing=true
      this.started=0
      this.round=-1
      this.scores.clear()
      this.done.clear()
      this.mode.disabled=true
      button('play').textContent='Stop'
      this.hint.textContent='Start the camera and move into view to play.'
    }
  }
  private stop(){
    this.playing=false
    this.mode.disabled=false
    this.shuffled.clear()
    this.message=''
    this.flash=0
    button('play').textContent='Play'
    this.hint.textContent=instructions[this.mode.value]
  }
  reset(){
    this.stop()
    if(this.split)button('individual').click()
    if(this.coats)button('outfits').click()
    if(this.reactions)button('react').click()
    if(this.globe)button('globe').click()
    if(this.tree)button('tree').click()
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
    return this.shuffled.get(id)??this.picks.get(id)??shared
  }
  update(players:Player[],mirror:boolean,now:number){
    const ids=[...players].sort((a,b)=>(a.face.nose.x-b.face.nose.x)*(mirror?-1:1)).map(p=>p.id)
    if(this.split&&ids.join()!==this.ids.join()){
      ids.forEach((id,i)=>{
        if(!this.ids.includes(id)&&!this.picks.has(id))this.picks.set(id,sets.legends[i][0])
      })
      this.roster(ids)
    }
    this.ids=ids
    if(!this.playing)return
    if(!players.length){
      this.started=0
      this.round=-1
      this.message=''
      this.scores.clear()
      this.hint.textContent='Move into view to start a fresh round.'
      return
    }
    for(const id of this.shuffled.keys())if(!ids.includes(id))this.shuffled.delete(id)
    if(!this.started)this.started=now
    const mode=this.mode.value
    const duration=mode==='roulette'?15000:mode==='laugh'?10000:4000
    const elapsed=now-this.started
    const round=Math.floor(elapsed/duration)
    const seconds=Math.ceil((duration-elapsed%duration)/1000)
    const ended=(mode==='laugh'&&round>=1)||(mode==='express'&&round>=5)
    if(ended){
      const results=ids.map((id,i)=>'P'+(i+1)+' '+(mode==='laugh'?(this.done.has(id)?'cracked!':'held steady!'):(this.scores.get(id)??0)+'/5')).join('   ·   ')
      this.message=results
      this.playing=false
      this.mode.disabled=false
      button('play').textContent='Replay'
      this.hint.textContent=results+' · Reset to clear'
      chime(5)
      return
    }
    if(round!==this.round){
      this.round=round
      this.done.clear()
      this.shuffled.clear()
      this.flash=now
      chime(round)
    }
    for(const p of players){
      if(mode==='roulette'&&!this.shuffled.has(p.id)){
        const choices=looks.filter(([key])=>![...this.shuffled.values()].includes(key))
        this.shuffled.set(p.id,choices[Math.floor(Math.random()*choices.length)][0])
      }
      if(!this.done.has(p.id)&&((mode==='laugh'&&elapsed>650&&p.expression.smile>.64)||
        (mode==='express'&&matches(p,round)))){
        this.done.add(p.id)
        this.scores.set(p.id,1+(this.scores.get(p.id)??0))
        this.flash=now
        chime(3)
      }
    }
    const title=mode==='roulette'?'Next shuffle':mode==='laugh'?'Don’t laugh':'Elf says  •  '+cues[round]
    this.message=title+'   '+seconds+'s'
    const scores=ids.map((id,i)=>'P'+(i+1)+' '+(mode==='roulette'?names.get(this.shuffled.get(id)!):
      mode==='laugh'?(this.done.has(id)?'cracked':'steady'):(this.scores.get(id)??0)+'/5')).join(' · ')
    const hint=this.message+' · '+scores
    if(this.hint.textContent!==hint)this.hint.textContent=hint
  }
  overlay(c:C,ms:number){
    if(!this.message)return
    c.save()
    c.font='900 28px Nunito, sans-serif'
    c.textAlign='center'
    const w=Math.min(1000,c.measureText(this.message).width+64)
    c.beginPath();c.roundRect(640-w/2,18,w,58,25)
    c.fillStyle='#062e2bea';c.fill()
    c.strokeStyle='#f9d089';c.lineWidth=2;c.stroke()
    c.fillStyle='#fff6db';c.fillText(this.message,640,56,w-20)
    const t=(ms-this.flash)/1600
    if(this.motion&&this.flash&&t>0&&t<1){
      for(let i=0;i<65;i++){
        c.save()
        c.translate((i*331)%1280,800*t*t-(i*41)%170)
        c.rotate(i+t*9)
        c.fillStyle=['#ffd358','#da2141','#6fffcf'][i%3]
        c.fillRect(-4,-10,8,20)
        c.restore()
      }
    }
    c.restore()
  }
}

export function dress(c:C,face:Face,look:Look,pose?:Shoulders,knit=false){
  if(!coats.naturalWidth)return
  const {chin,forehead}=face
  const h=Math.hypot(chin.x-forehead.x,chin.y-forehead.y)
  const id=typeof look==='string'?look:''
  const style=['father','maker','tinker','elf','fairy','plum','present'].includes(id)?1:
    ['krampus','belsnickel','ebenezer','scrooge','marley','yeti','reindeer'].includes(id)?2:
    ['haunted','past','nutcracker','soldier','queen','winter','frost'].includes(id)?3:0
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

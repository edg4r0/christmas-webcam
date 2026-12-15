import type { Tracking, Shoulders } from './vision'
import { classify } from './vision/gestures'
import { chime } from './ui'
type C=CanvasRenderingContext2D
type Player=Tracking['players'][number]
type Kind='blizzard'|'ornaments'|'candy'|'clap'|'hearts'|'frost'|'ghost'|'mistletoe'|'point'|'reveal'
type Burst={kind:Kind,x:number,y:number,start:number}
type State={last:number,turned:number,turnTime:number,apart:number,armed:boolean}
const limits=(v:number)=>Math.min(1,Math.max(0,v))

export class Reactions {
  private events:Burst[]=[]
  private states=new Map<number,State>()
  private surprises=new Map<number,{until:number,look:'krampus'|'tired'|'maker'}>()
  surprise(id:number,ms:number){
    const entry=this.surprises.get(id)
    if(entry&&entry.until>ms)return entry.look
    this.surprises.delete(id)
  }
  clear(){this.states.clear();this.events=[];this.surprises.clear()}
  update(p:Player,pose:Shoulders|undefined,now:number,hands:Tracking['hands']=[]){
    const {face,expression:e,id}=p
    const s=this.states.get(id)??{last:-Infinity,turned:0,turnTime:0,apart:0,armed:true}
    if(this.states.size>30)this.states.clear()
    this.states.set(id,s)
    const a=pose?.leftArm?.wrist,b=pose?.rightArm?.wrist
    const high=a&&b&&a.y<pose!.nose.y&&b.y<pose!.nose.y
    const dist=a&&b?Math.hypot((b.x-a.x)*1.78,b.y-a.y):0
    if(dist>.36)s.apart=now
    const clap=a&&b&&dist<.19&&s.apart>0&&now-s.apart<850
    const turn=Math.abs(e.turn??0)>.23?Math.sign(e.turn!):0
    const shake=turn&&turn===-s.turned&&now-s.turnTime<820
    if(turn){s.turned=turn;s.turnTime=now}
    if(!high&&!clap&&e.jaw<.35&&e.smile<.38&&e.brow>-.3)s.armed=true
    if(now-s.last<1650)return
    let kind:Kind|undefined
    if(high&&s.armed)kind='blizzard'
    else if(clap)kind='clap'
    else if(shake)kind='ornaments'
    else if(s.armed&&e.jaw>.73)kind='candy'
    else if(s.armed&&e.smile>.77)kind='hearts'
    else if(s.armed&&e.brow<-.63)kind='frost'
    else if(s.armed&&e.blinkL>.88&&e.blinkR>.88)kind='ghost'
    const span=Math.hypot(face.chin.x-face.forehead.x,face.chin.y-face.forehead.y)
    for(const points of hands){
      if(kind||!s.armed)break
      const hand=points.map(p=>({x:p.x*1280,y:p.y*720}))
      const palm=hand[9]
      const near=Math.hypot(face.nose.x-palm.x,face.nose.y-palm.y)
      if(near>span*1.55)continue
      const pinch=Math.hypot(hand[8].x-hand[4].x,hand[8].y-hand[4].y)
      if(near<span*.36){
        kind='reveal'
        this.surprises.set(id,{until:now+3600,look:(['krampus','tired','maker'] as const)[Math.floor(Math.random()*3)]})
      }else if(pinch<Math.hypot(hand[0].x-palm.x,hand[0].y-palm.y)*.26)kind='mistletoe'
      else if(classify(hand)==='point')kind='point'
    }
    if(!kind)return
    s.last=now;s.armed=false;s.apart=0
    this.events.push({kind,start:now,x:clap&&a?a.x*1280:face.mouth.x,y:clap&&a?a.y*720:face.mouth.y})
    chime(kind==='candy'?5:2)
  }
  draw(c:C,now:number,motion:boolean){
    this.events=this.events.filter(e=>now-e.start<2000)
    for(const {kind,x,y,start} of this.events){
      const age=(now-start)/2000,t=motion?age:.34
      c.save();c.globalAlpha=limits(4*(1-age))
      if(kind==='point'||kind==='mistletoe'){
        c.translate(x,Math.max(76,y-230))
        if(kind==='point'){
          if(c.getTransform().a<0)c.scale(-1,1)
          c.fillStyle='#a61832';c.beginPath();c.roundRect(-125,-30,250,60,24);c.fill()
          c.font='900 25px Nunito,sans-serif';c.textAlign='center';c.fillStyle='#fff1cc'
          c.fillText('NAUGHTY LIST',0,8)
        }else{
          c.rotate(Math.sin(t*9)*.2)
          for(let i=0;i<6;i++){
            c.save();c.rotate(i*1.05);c.fillStyle=i%2?'#11854a':'#046439'
            c.beginPath();c.ellipse(0,31,12,37,0,0,7);c.fill();c.restore()
          }
          for(const dx of [-15,0,15]){
            c.fillStyle='#ea1f38';c.beginPath();c.arc(dx,dx?0:17,12,0,7);c.fill()
          }
        }
        c.restore()
        continue
      }
      if(kind==='frost'){
        const g=c.createRadialGradient(640,360,190,640,360,760)
        g.addColorStop(0,'#cbffff00');g.addColorStop(1,'#bdfaffea')
        c.fillStyle=g;c.fillRect(0,0,1280,720)
      }
      const n=kind==='blizzard'?185:kind==='ghost'?3:kind==='candy'?8:23
      for(let i=0;i<n;i++){
        const angle=i*2.4,d=(250+i%5*75)*t
        let px=x+Math.cos(angle)*d,py=y+Math.sin(angle)*d+350*t*t-260*t
        if(kind==='blizzard'||kind==='frost'){
          px=(i*137+400*t)%1280;py=(i*79+t*1160)%720
        }
        if(kind==='candy'){px=x+(i-3.5)*100*t;py=y-800*t+1040*t*t}
        c.save();c.translate(px,py);c.rotate(angle+t*6)
        if(kind==='candy'){
          const cane=new Path2D('M0 28V-10a12 12 0 1 1 24 0')
          c.lineCap='round';c.strokeStyle='#fff8ec';c.lineWidth=10;c.stroke(cane)
          c.setLineDash([7,7]);c.lineCap='butt';c.strokeStyle='#dc1536';c.stroke(cane)
        }else if(kind==='ornaments'){
          c.fillStyle=['#d52136','#fbc641','#087954'][i%3];c.beginPath();c.arc(0,0,16,0,7);c.fill()
          c.fillStyle='#fff0ab';c.fillRect(-6,-22,12,7);c.fillRect(-9,-10,6,5)
        }else{
          c.font=(kind==='ghost'?78:kind==='blizzard'?12+i%17:32)+'px sans-serif'
          c.fillStyle=kind==='hearts'?'#f72959':kind==='clap'?'#ffd763':'#efffff'
          c.fillText(kind==='hearts'?'♥':kind==='clap'?'✦':kind==='ghost'?'👻':'❄',0,0)
        }
        c.restore()
      }
      c.restore()
    }
  }
}

export function globe(c:C,time:number,motion:boolean){
  c.save()
  c.translate(640,339)
  const outline=new Path2D()
  outline.ellipse(0,0,614,333,0,0,Math.PI*2)
  const glass=c.createRadialGradient(0,0,.62,0,0,1)
  glass.addColorStop(0,'#dcffff00');glass.addColorStop(.91,'#efffff35');glass.addColorStop(1,'#f1ffffbd')
  c.save();c.scale(614,333);c.fillStyle=glass;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore()
  c.strokeStyle='#defbffcc';c.lineWidth=6;c.stroke(outline)
  c.beginPath();c.ellipse(0,0,589,310,0,3.7,4.24);c.strokeStyle='#ffffffa8';c.lineWidth=11;c.stroke()
  c.clip(outline);c.fillStyle='#fff'
  for(let i=0;i<90;i++){
    c.beginPath();c.arc((i*317)%1220-610+Math.sin((motion?time:0)+i)*18,(i*129+(motion?time*80:0))%700-350,1+i%4,0,7);c.fill()
  }
  c.restore()
  c.save()
  const base=c.createLinearGradient(400,650,880,650)
  base.addColorStop(0,'#551620');base.addColorStop(.5,'#bc3440');base.addColorStop(1,'#551620')
  c.fillStyle=base;c.strokeStyle='#ffdc94';c.lineWidth=4
  c.beginPath();c.roundRect(381,643,518,64,22);c.fill();c.stroke()
  c.font='900 30px Nunito, sans-serif';c.fillStyle='#fff0bd';c.textAlign='center';c.fillText('Merry Christmas',640,685)
  c.restore()
}

// Evergreen costume with an opening for the live face. Draw before character masks.
export function evergreen(c:C,f:Player['face'],t:number){
  const h=Math.hypot(f.forehead.x-f.chin.x,f.forehead.y-f.chin.y)
  c.save()
  c.translate((f.forehead.x+f.chin.x)/2,(f.forehead.y+f.chin.y)/2)
  c.rotate(Math.atan2(f.rightEye.y-f.leftEye.y,f.rightEye.x-f.leftEye.x)*.45)
  c.scale(h/100,h/100)
  const tree=new Path2D('M0 -104L-66 -12L-43 -19L-93 42L-62 35L-123 109L-83 98L-153 177Q0 205 153 177L83 98L123 109L62 35L93 42L43 -19L66 -12Z')
  tree.ellipse(0,0,41,51,0,0,Math.PI*2)
  const g=c.createLinearGradient(-110,0,110,0)
  g.addColorStop(0,'#06382d');g.addColorStop(.45,'#19875b');g.addColorStop(1,'#06382d')
  c.fillStyle=g;c.fill(tree,'evenodd')
  c.save();c.clip(tree,'evenodd')
  for(let i=0;i<680;i++){
    const x=i*73%300-150,y=i*37%300-104
    c.strokeStyle=i%2?'#054d3499':'#62b87477';c.lineWidth=1
    c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sign(x)*7,y+12);c.stroke()
  }
  c.lineWidth=2;c.strokeStyle='#fbca5c'
  c.stroke(new Path2D('M-75 5Q0 122 75 5M-134 74Q0 205 134 74'))
  for(let i=0;i<32;i++){
    const x=i*47%246-123,y=i*29%255-78
    c.fillStyle=['#db193c','#ffd064','#95eeff'][i%3]
    c.beginPath();c.arc(x,y,5+Math.sin(t*3+i),0,7);c.fill()
    c.fillStyle='white';c.beginPath();c.arc(x-1,y-2,1.4,0,7);c.fill()
  }
  c.restore()
  c.fillStyle='#ffde65';c.fill(new Path2D('M0 -122L5 -108L20 -108L8 -99L13 -85L0 -94L-13 -85L-8 -99L-20 -108L-5 -108Z'))
  c.restore()
}

import type {Face, Expression} from './index'

type Detection = {face: Face, expression: Expression}
export type Player = Detection & {id:number}

// MediaPipe may reorder faces between frames. Match nearby noses before smoothing.
export class Players {
  private last: (Player & {seen:number})[] = []
  private next = 1
  private lastUpdate=-Infinity
  update(input:Detection[], now:number): Player[] {
    const previous = this.last.filter(p=>now-p.seen<350 || p.seen===this.lastUpdate)
    this.lastUpdate=now
    const pairs = input.flatMap((d,i)=>previous.map(p=>({
      p,i,distance:Math.hypot(p.face.nose.x-d.face.nose.x,p.face.nose.y-d.face.nose.y) /
        Math.max(.05,Math.abs(d.face.forehead.y-d.face.chin.y))
    }))).sort((a,b)=>a.distance-b.distance)
    const matches=new Map<number,Player & {seen:number}>()
    const used=new Set<number>()
    for(const {p,i,distance} of pairs){
      if(distance>.42 || used.has(p.id) || matches.has(i))continue
      used.add(p.id)
      matches.set(i,p)
    }
    const current=input.map(({face,expression},i)=>{
      const old=matches.get(i)
      if(old)for(const k of Object.keys(face) as (keyof Face)[]){
        const a=old.face[k], b=face[k]
        face[k]={x:a.x*.28+b.x*.72,y:a.y*.28+b.y*.72}
      }
      if(old && now-old.seen<180){
        expression={...expression}
        const dt=Math.max(1,now-old.seen)
        for(const key of ['blinkL','blinkR','jaw','lipGap','lipWidth','gazeX','gazeY','brow','browL','browR','smile','smileL','smileR','turn','tilt'] as const){
          const before=old.expression[key],value=expression[key]
          if(before==null||value==null)continue
          const gaze=key.startsWith('gaze')
          const tau=key.startsWith('blink')?10:key==='lipGap'?26:key==='jaw'||key==='lipWidth'?22:gaze?42:52
          const hold=gaze && Math.min(expression.blinkL,expression.blinkR)>.72
          expression[key]=hold?before:value+(before-value)*Math.exp(-dt/tau)
        }
      }
      return {id:old?.id??this.next++,face,expression,seen:now}
    })
    this.last=[...current,...previous.filter(p=>!used.has(p.id))].slice(0,6)
    return current
  }
}

export class Verdict {
  label=''
  until=0
  private armed=false
  private raisedAt:number|null=null
  play(now:number, sample=Math.random()){
    this.label=sample<.5?'IMPISH':'ADMIRABLE'
    this.until=now+4500
    this.armed=false
    this.raisedAt=null
  }
  update(brow:number,now:number){
    if(brow<.32){this.armed=true;this.raisedAt=null}
    if(!this.armed || now<this.until || brow<.62){this.raisedAt=null;return}
    this.raisedAt??=now
    if(now-this.raisedAt>=150)this.play(now)
  }
}

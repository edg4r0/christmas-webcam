import type {Face,Point,Shoulders} from './index'

type Limb={shoulder:Point,elbow:Point,wrist:Point}
export type Fit={x:number,y:number,w:number,roll:number,left:Limb,right:Limb}
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const pixel=(p:Point)=>({x:p.x*1280,y:p.y*720})
const length=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)

// Pose samples arrive more slowly than camera frames. Keep the rendered pose
// separate from the measurements so reacquisition never switches sleeve meshes.
export class Garment {
  private last=new Map<number,{time:number,fit:Fit}>()
  clear(){this.last.clear()}
  sample(id:number,face:Face,pose:Shoulders|undefined,now:number,size=1,lift=0):Fit{
    for(const [key,s] of this.last)if(now-s.time>500)this.last.delete(key)
    const h=Math.max(32,length(face.forehead,face.chin))
    const old=this.last.get(id)
    const prev=old?.fit
    const dt=old?clamp(now-old.time,0,90):90
    const left=pose&&pixel(pose.left),right=pose&&pixel(pose.right)
    const valid=left&&right&&right.x-left.x>h*.84&&length(left,right)<h*3.4
    const base=face.chin.y+.31*h
    const cx=valid?clamp((left.x+right.x)/2,face.chin.x-.52*h,face.chin.x+.52*h):face.chin.x
    const cy=valid?clamp((left.y+right.y)/2,base-.23*h,base+.32*h):base
    const width=valid?clamp(length(left,right)*1.67,2.7*h,4.3*h):3.35*h
    const angle=valid?clamp(Math.atan2(right.y-left.y,right.x-left.x),-.38,.38):0
    const approach=(a:number|undefined,b:number,tau:number)=>a===undefined?b:a+(b-a)*(-Math.expm1(-dt/tau))
    const w=approach(prev?.w,width*size,130),roll=approach(prev?.roll,angle,100)
    const x=approach(prev?.x,cx,52),y=approach(prev?.y,cy-h*lift,65)
    const local=(u:number,v:number)=>({x:x+w*(u*Math.cos(roll)-v*Math.sin(roll)),y:y+w*(v*Math.cos(roll)+u*Math.sin(roll))})
    function limb(side:number,previous?:Limb):Limb{
      const arm=valid&&(side<0?pose?.leftArm:pose?.rightArm)
      const shoulder=local(side*.29,0)
      function follow(start:Point,point:Point|undefined,rest:Point,last?:Point){
        const target=point?pixel(point):rest
        const dist=length(start,target)
        const reliable=point&&dist<w*.69&&dist>w*.036
        const wanted=reliable?target:rest
        const tau=reliable?42:108
        const end={x:approach(last?.x,wanted.x,tau),y:approach(last?.y,wanted.y,tau)}
        const ratio=Math.min(1,.47*w/Math.max(1,length(start,end)))
        return {x:start.x+(end.x-start.x)*ratio,y:start.y+(end.y-start.y)*ratio}
      }
      const elbow=follow(shoulder,arm?arm.elbow:undefined,local(side*.346,.35),previous?.elbow)
      const wrist=follow(elbow,arm?arm.wrist:undefined,{
        x:elbow.x+.65*(elbow.x-shoulder.x),y:elbow.y+.395*w
      },previous?.wrist)
      return {shoulder,elbow,wrist}
    }
    const fit={x,y,w,roll,left:limb(-1,prev?.left),right:limb(1,prev?.right)}
    this.last.set(id,{time:now,fit})
    return fit
  }
}

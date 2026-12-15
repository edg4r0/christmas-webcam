import type { Arm, Face, Point, Shoulders } from './index'

type State={pose:Shoulders, time:number, seen:number, joints:Record<string,number>, anchor:Point}
const distance=(a:Point,b:Point)=>Math.hypot((a.x-b.x)*1280,(a.y-b.y)*720)

// A short, time-based filter suppresses stationary jitter but catches up during a wave.
function follow(a:Point,b:Point,dt:number,scale:number){
  const travel=distance(a,b)/scale
  const tau=135/(1+Math.pow(travel/.13,2))
  const mix=1-Math.exp(-dt/tau)
  return {x:a.x+(b.x-a.x)*mix,y:a.y+(b.y-a.y)*mix}
}
export class PoseFilter {
  private states=new Map<number,State>()
  clear(){this.states.clear()}
  prune(now:number){
    for(const [id,state] of this.states)if(now-state.seen>350)this.states.delete(id)
  }
  update(id:number,face:Face,input:Shoulders|undefined,now:number){
    const scale=Math.max(36,Math.hypot(face.forehead.x-face.chin.x,face.forehead.y-face.chin.y))
    const old=this.states.get(id)
    if(!old||now-old.seen>350||Math.hypot(old.anchor.x-face.nose.x,old.anchor.y-face.nose.y)>scale*.65){
      if(!input)return undefined
      const joints:Record<string,number>={}
      for(const side of ['leftArm','rightArm'] as const){
        if(input[side])joints[side]=now
        if(input[side]?.wrist)joints[side+'W']=now
      }
      this.states.set(id,{pose:input,seen:now,time:now,joints,anchor:face.nose})
      return input
    }
    const dt=Math.max(1,now-old.time)
    const prev=old.pose
    const measured=input??prev
    const joint=(side:'leftArm'|'rightArm'):Arm|undefined=>{
      const a=prev[side],b=input?.[side]
      if(!b)return now-old.joints[side]<240?a:undefined
      old.joints[side]=now
      if(b.wrist)old.joints[side+'W']=now
      return {
        elbow:a?follow(a.elbow,b.elbow,dt,scale):b.elbow,
        wrist:b.wrist?(a?.wrist?follow(a.wrist,b.wrist,dt,scale):b.wrist):
          now-old.joints[side+'W']<240?a?.wrist:undefined,
      }
    }
    // Ease back to the face-based fit after the shoulder tracker loses sight.
    const fallback=(sign:number)=>({x:(face.chin.x+sign*scale)/1280,y:(face.chin.y+.31*scale)/720})
    const drifting=!input&&now-old.seen>150
    const pose={
      left:follow(prev.left,drifting?fallback(-1):measured.left,dt,scale),
      right:follow(prev.right,drifting?fallback(1):measured.right,dt,scale),
      nose:measured.nose,leftArm:joint('leftArm'),rightArm:joint('rightArm'),
    }
    this.states.set(id,{pose,time:now,seen:input?now:old.seen,joints:old.joints,anchor:face.nose})
    return pose
  }
}

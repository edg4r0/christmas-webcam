import type {Point} from './index'

const clamp=(x:number)=>Math.max(-1,Math.min(1,x))
const unit=(x:number)=>Math.max(0,clamp(x))

// Project onto the eye line in pixels so camera aspect ratio and roll cancel.
export function measure(p:Point[],scores:Record<string,number>,width:number,height:number){
  const score=(key:string)=>scores[key]??0
  const delta=(i:number,j:number)=>[(p[i].x-p[j].x)*width,(p[i].y-p[j].y)*height]
  const a=delta(263,33),b=delta(362,133)
  const dx=(a[0]+b[0])/2,dy=(a[1]+b[1])/2
  const scale=Math.max(1,dx*dx+dy*dy)
  function project(i:number,j:number,vertical=false){
    const [x,y]=delta(i,j)
    return (vertical?y*dx-x*dy:x*dx+y*dy)/scale
  }
  function eye(side:string,l:number,r:number,t:number,b:number,iris:number){
    const w=Math.max(.15,project(r,l))
    const opening=project(b,t,true)/w
    const closure=unit((.26-opening)/.21)
    const blink=unit((.75*score('eyeBlink'+side)+.25*closure-.08)/.68)
    const weight=(1-blink)**2
    return {blink,weight,x:weight*5*(project(iris,l)/w-.5),
      y:weight*6*(project(iris,t,true)/w-opening/2),
      brow:clamp(score('browInnerUp')+score('browOuterUp'+side)-score('browDown'+side)),
      smile:score('mouthSmile'+side)-score('mouthFrown'+side)}
  }
  const l=eye('Right',33,133,159,145,468),r=eye('Left',362,263,386,374,473)
  const weight=Math.max(.05,l.weight+r.weight)
  const lipGap=unit(project(14,13,true))
  const opening=unit((lipGap-.012)/.32)
  const jaw=unit(score('jawOpen')*1.6)*(1-score('mouthClose'))
  const round=Math.max(score('mouthPucker'),score('mouthFunnel'))
  return {blinkL:l.blink,blinkR:r.blink,gazeX:clamp((l.x+r.x)/weight),gazeY:clamp((l.y+r.y)/weight),
    browL:l.brow,browR:r.brow,brow:(l.brow+r.brow)/2,
    smileL:l.smile,smileR:r.smile,smile:(l.smile+r.smile)/2,
    lipGap,jaw:.72*opening+.28*Math.min(jaw,opening*3),
    lipWidth:1+.15*clamp((project(291,61)-.78)/.24)-.24*round}
}

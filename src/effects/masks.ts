import type { Expression, Face, Point } from '../vision'

type C = CanvasRenderingContext2D
// Portrait cell, left and right iris centers, eye line, lip center, and lip half-width.
const rigs = {
  krampus:[12,163,226,147,194,213,26], father:[13,154,212,127,183,189,20],
  past:[14,144,205,151,175,214,22], carol:[15,163,230,157,198,227,25],
  haunted:[16,135,229,188,181,276,36], tired:[17,129,199,147,169,222,20],
  belsnickel:[0,161,231,177,199,254,22], queen:[1,142,223,188,183,269,27],
  maker:[2,145,219,192,183,271,29], nicholas:[3,147,217,176,182,250,20],
  plum:[4,143,222,179,182,257,28], winter:[5,151,225,154,188,235,20],
  claus:[6,161,236,161,198,236,20], mrs:[7,146,223,181,186,262,30],
  ebenezer:[8,147,227,176,188,271,27], soldier:[9,127,242,202,186,310,35],
  marley:[10,143,224,156,184,252,28], present:[11,149,221,140,185,209,20],
} as const
type Mask = keyof typeof rigs
export function isMask(id:string): id is Mask { return Object.hasOwn(rigs,id) }
const size=362
export const portraits=new Image()
portraits.src='./portraits.png'
const neutral:Expression={blinkL:0,blinkR:0,gazeX:0,gazeY:0,jaw:0,smile:0,brow:0}
function tile(id:Mask){
  return (c:C)=>{
    const cell=rigs[id][0]
    if(portraits.naturalWidth)c.drawImage(portraits,cell%3*size,Math.floor(cell/3)*size,size,size,-50,-50,100,100)
  }
}
export const maskIcons=Object.fromEntries(Object.keys(rigs).map(id=>[id,tile(id as Mask)])) as Record<Mask,ReturnType<typeof tile>>

// Cache an opaque-depth profile and the original texture for the current cast member.
// The eyes and nose project further forward than the hair and edges of the hood.
const surface=document.createElement('canvas')
surface.width=surface.height=size
const brush=surface.getContext('2d',{willReadFrequently:true})!
const frame=brush.createImageData(size,size)
const pixels=new Uint32Array(frame.data.buffer)
const depth=new Float32Array(size*size)
let texture:Uint32Array
let active:Mask|null=null
const cache=new Map<Mask,{pixels:Uint32Array,depth:Float32Array}>()
function load(id:Mask){
  const saved=cache.get(id)
  if(saved){texture=saved.pixels;depth.set(saved.depth);active=id;return}
  const [cell,left,right,eyes]=rigs[id]
  brush.clearRect(0,0,size,size)
  brush.drawImage(portraits,cell%3*size,Math.floor(cell/3)*size,size,size,0,0,size,size)
  texture=new Uint32Array(brush.getImageData(0,0,size,size).data.buffer)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=x-(left+right)/2,dy=y-eyes
    const head=Math.max(0,1-(dx/151)**2-(dy/185)**2)
    const nose=Math.max(0,1-(dx/32)**2-((dy-43)/48)**2)
    depth[y*size+x]=Math.sqrt(head)+.48*nose*nose
  }
  cache.set(id,{pixels:texture,depth:depth.slice()})
  active=id
}
// Each tracked frame supplies a fresh Face. Reuse the raster on faster display frames.
const renders: {face:Face,key:string,image:HTMLCanvasElement}[]=[]
function animate(id:Mask,e:Expression,yaw:number,pitch:number){
  if(active!==id)load(id)
  const [,left,right,eyes,mx,my,w]=rigs[id]
  const drop=e.jaw*((id==='soldier'||id==='haunted')?24:30)
  const toy=(id==='soldier'||id==='haunted')
  for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){
    let z=depth[i]
    if(e.relief && z>.3){
      const u=8+6*(x-(left+right)/2)/(right-left),v=7+6*(y-eyes)/(right-left)
      if(u>0&&u<16&&v>0&&v<16){
        const a=Math.floor(u),b=Math.floor(v),k=b*17+a,dx=u-a,dy=v-b,d=e.relief
        const measured=(1-dy)*((1-dx)*d[k]+dx*d[k+1])+dy*((1-dx)*d[k+17]+dx*d[k+18])
        const blend=.32*Math.min(1,u,v,16-u,16-v)
        z+=blend*(1.25+clamp(measured,.95)-z)
      }
    }
    let u=x-yaw*z,v=y-pitch*z
    const dx=u-mx,dy=v-my
    if(Math.abs(dy)<97&&Math.abs(dx)<88){
      const edge=Math.min(1,Math.max(0,(88-Math.abs(dx))/50))
      const lift=e.smile*9*Math.min(1,Math.abs(dx)/w)
      const arc=toy?1:Math.max(0,1-(dx/w)**2)**.72
      const gap=drop*arc
      const top=toy?13:-gap*.12-lift
      if(Math.abs(dx)<w&&dy>top&&dy<top+gap){
        const d=dy-top
        const teeth=!toy&&d<Math.min(4,gap*.22)
        const tongue=!toy&&d>gap*.72
        const light=arc*Math.min(1,d/3,(gap-d)/3)
        const red=teeth?215:tongue?117:46
        const green=teeth?198:tongue?43:15
        const blue=teeth?174:tongue?48:22
        pixels[i]=0xff000000|((blue*light+9)<<16)|((green*light+5)<<8)|(red*light+18)
        continue
      }
      const influence=edge*Math.max(0,1-Math.abs(dy)/96)
      const jaw=toy?(dy>13?drop:0):drop*Math.min(1,Math.max(0,(dy+8)/27))
      v+=influence*(lift-jaw)
    }
    const first=u<(left+right)/2
    const ex=u-(first?left:right),ey=v-eyes
    if(Math.abs(ex)<32&&Math.abs(ey)<51){
      const blink=first?e.blinkL:e.blinkR
      const falloff=Math.max(0,1-(ex/31)**2)
      if(ey< -9)v+=e.brow*8*falloff*Math.max(0,1-Math.abs(ey+24)/17)
      const aperture=(toy?15:8)*Math.max(0,1-(ex/(toy?25:20))**2)**.68
      if(Math.abs(ey)<aperture){
        if(ey<aperture*(blink*2-1)){
          if(ey>aperture*(blink*2-1)-1.5){
            pixels[i]=0xff29212a
            continue
          }
          v=eyes-aperture-2-(ey+aperture)*.27
        }else{
          const weight=(1-Math.abs(ey)/aperture)*falloff
          u-=e.gazeX*5*weight
          v-=e.gazeY*3*weight
        }
      }
    }
    const sx=Math.round(u),sy=Math.round(v)
    pixels[i]=sx<0||sx>=size||sy<0||sy>=size?0:texture[sy*size+sx]
  }
  brush.putImageData(frame,0,0)
  // A soft key light follows the turn while preserving transparent hair edges.
  const key=brush.createLinearGradient(0,0,size,0)
  const strength=Math.min(.26,Math.abs(yaw)*.011)
  key.addColorStop(yaw>0?0:1,'rgba(28,15,23,'+strength+')')
  key.addColorStop(.5,'rgba(0,0,0,0)')
  key.addColorStop(yaw>0?1:0,'rgba(255,230,186,'+strength*.46+')')
  brush.save()
  brush.globalCompositeOperation='source-atop'
  brush.fillStyle=key
  brush.fillRect(0,0,size,size)
  brush.restore()
}
const clamp=(x:number,limit:number)=>Math.max(-limit,Math.min(limit,x))
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)

export function drawMask(c:C,id:Mask,face:Face,expression:Expression|null,fit=0){
  if(!portraits.naturalWidth)return
  const {leftEye:l,rightEye:r,forehead,chin,nose,mouth}=face
  const h=distance(forehead,chin)
  if(!h)return
  const angle=Math.atan2(r.y-l.y,r.x-l.x)
  const cos=Math.cos(angle),sin=Math.sin(angle)
  const cx=(l.x+r.x)/2,cy=(l.y+r.y)/2
  const [,left,right,eyes,,lip]=rigs[id]
  const span=distance(l,r)
  const width=Math.max(h*.89,distance(face.leftTemple,face.rightTemple))
  const sx=Math.max(width/179,Math.min(span/(right-left),width/141))*(1+fit)
  const sy=Math.max(h/182,Math.min(distance({x:cx,y:cy},mouth)/(lip-eyes),h/142))*(1+fit)
  const yaw=clamp(((nose.x-cx)*cos+(nose.y-cy)*sin)/sx+(expression?.turn??0)*9,26)
  const pitch=clamp((-(nose.x-cx)*sin+(nose.y-cy)*cos-h*.17)/sy,12)
  const key=id+':'+fit
  let render=renders.find(entry=>entry.face===face)
  if(!render||render.key!==key){
    animate(id,expression??neutral,yaw,pitch+clamp((expression?.tilt??0)*4,3))
    const image=(renders.length>=3 ? renders.shift()?.image : null)??document.createElement('canvas')
    if(image.width!==size)image.width=image.height=size
    else image.getContext('2d')!.clearRect(0,0,size,size)
    image.getContext('2d')!.drawImage(surface,0,0)
    render={key,image,face}
    renders.push(render)
  }
  c.save()
  c.translate(cx,cy)
  c.rotate(angle)
  c.scale(sx,sy)
  c.drawImage(render.image,-(left+right)/2-yaw*.88,-eyes-pitch*.88)
  c.restore()
}

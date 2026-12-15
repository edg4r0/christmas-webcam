import { santaHat, elfHat, place } from './art'
import type { Expression, Face, Point } from '../vision'

type C = CanvasRenderingContext2D
const palette = {
  cheshire: ['#be72fd','#7525ae','#ff91cb','#ffe34f'],
  dracula: ['#cfbdff','#8760c9','#302142','#ff6156'],
  monster: ['#abe65c','#559848','#283555','#fecc46'],
  pinocchio: ['#ffcf87','#d68242','#923623','#2dabc0'],
  alien: ['#6cf5d0','#1b9faf','#7726b6','#fd64ef'],
  wolf: ['#9daecb','#4e6488','#303b5d','#79ecf2'],
}
type Mask = keyof typeof palette
export function isMask(id:string): id is Mask { return Object.hasOwn(palette,id) }
const ink='#281838'
const neutral: Expression = { blinkL:0,blinkR:0,gazeX:0,gazeY:0,jaw:0,smile:.45,brow:0 }
const center=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})

function paint(c:C,id:Mask,e:Expression,l:Point,r:Point,n:Point,m:Point) {
  const [base,shade,accent,iris]=palette[id]
  const animal=id==='wolf'||id==='cheshire'
  c.lineCap=c.lineJoin='round'
  function path(d:string, fill:string, stroke=ink, width=2) {
    const p=new Path2D(d)
    if(fill){ c.fillStyle=fill; c.fill(p) }
    if(stroke){ c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p) }
  }
  function oval(x:number,y:number,w:number,h:number,color:string,border='') {
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
    if(border){ c.strokeStyle=border;c.lineWidth=1.8;c.stroke() }
  }
  function pair(f:()=>void) {
    for(const side of [-1,1]){c.save();c.scale(side,1);f();c.restore()}
  }
  pair(()=>{
    if(animal) {
      path('M15 -24 Q24 -42 39 -48 Q45 -34 39 -6Z',shade)
      path('M24 -25 L36 -41 L36 -15Z','#ff97b1','')
      path('M26 -10 L48 -12 L41 0 L49 6 L38 15 L41 19 L25 29Z',base)
    }else if(id==='monster'){
      path('M30 10H43V5H48V21H43V16H30Z','#acbcce')
    }else if(id==='alien'){
      path('M15 -29L29 -49','',ink,4)
      oval(29,-49,6,6,accent,ink)
      oval(28,-51,2,2,'white')
    }else{
      path('M31 -8Q45 -9 47 -17Q50 6 32 12Z',shade)
    }
  })
  const shape = id==='monster'?'M-38 -31 Q-38 -43 -26 -43 H26 Q38 -43 38 -31 L35 30 Q34 43 19 43 H-19 Q-34 43 -35 30Z'
    : id==='alien'?'M0 -45 C64 -45 42 26 0 45 C-42 26 -64 -45 0 -45Z'
    :'M0 -44 C53 -44 50 35 8 43 Q0 46 -8 43 C-50 35 -53 -44 0 -44Z'
  path(shape,shade)
  oval(0,-3,id==='alien'?34:35,id==='monster'?40:39,base)
  if(id==='dracula') {
    path('M-36 0 Q-47 -46 0 -47 Q47 -46 36 0 Q26 -41 0 -23 Q-26 -41 -36 0Z',accent)
    path('M-24 -37Q-15 -44 0 -39','','#7561a0',3)
  }
  if(id==='monster') {
    path('M-39 -17L-40 -39Q-36 -47 -25 -45L26 -46Q40 -46 39 -30V-17L30 -26L23 -20L18 -29L5 -21L2 -29L-14 -23L-17 -29L-30 -21L-32 -28Z',accent)
    path('M-25 -19L-6 -14 M-20 -21l-2 6 M-14 -19l-2 6 M-8 -18l-2 6','',ink,1.4)
  }
  if(id==='pinocchio'){
    path('M-36 -6 Q-47 -44 -8 -45 Q21 -55 37 -34 L39 -8 L27 -23 Q-4 -14 -14 -25 Q-20 -14 -36 -6Z',accent)
    path('M-39 -32L-25 -53Q0 -60 24 -50L36 -33Q5 -40 -39 -32Z','#ffbd35')
    path('M-39 -32L-36 -39Q-9 -46 35 -39L39 -33Z','#209a92')
    path('M-26 -38Q-46 -41 -48 -57Q-26 -59 -26 -38Z','#ff4857')
  }
  if(animal){
    pair(()=>{
      path('M4 -36L17 -33L8 -21Z M34 -17L39 -9L24 -10Z',shade,'')
      oval(22,13,15,12,id==='wolf'?'#e6eeff':'#ffdafa')
      path('M20 12L43 7 M22 15L44 17','',ink,1)
    })
  }else if(id==='alien'){
    for (let i=-2;i<=2;i++)oval(i*7,-29+Math.abs(i)*2,2.3,3,accent)
  }else pair(()=>oval(26,10,6,3,'#f79887'))

  // Overlap the forehead with the brim. Keep the ears and antennae visible.
  if(id==='wolf'||id==='monster'||id==='cheshire') {
    place(c,0,-23,animal ? .82:1.12,.94,()=>santaHat(c))
  } else {
    place(c,0,-39,id==='alien' ? .76:1.08,.77,()=>elfHat(c,0))
  }
  // A holly sprig on the brim.
  place(c,-20,-36,.8,.8,()=>{
    path('M0 0Q-7 -1 -12 -9Q-2 -10 0 0Q2 -11 11 -11Q9 -2 0 0Z','#12b36c','#125639',1.3)
    for(const x of [-3,3])oval(x,0,3,3,'#ff324d','#821937')
    oval(0,4,3,3,'#ff324d','#821937')
  })
  function eye(p:Point,side:number,blink:number) {
    c.save()
    c.translate(p.x,p.y)
    const h=(id==='alien'?12:9)*(1-blink)
    const w=id==='alien'?12:10
    if(h<1.5) path('M-9 0Q0 4 9 0','')
    else {
      oval(0,0,w,h,id==='alien'?ink:'#fffcf6',ink)
      c.save()
      c.clip()
      const x=e.gazeX*5,y=e.gazeY*4
      oval(x,y,6,7,iris)
      oval(x,y,animal?2.8:4,5,ink)
      oval(x-1.7,y-2.4,1.7,1.7,'white')
      c.restore()
    }
    c.scale(side,1)
    c.translate(0,-12-e.brow*6)
    path('M-8 1Q0 -4 8 -1','',ink,id==='monster'?4:2.6)
    c.restore()
  }
  eye(l,-1,e.blinkL)
  eye(r,1,e.blinkR)
  c.save()
  c.translate(m.x,m.y)
  const w=(id==='cheshire'?23:13)+e.smile*4
  const curve=(id==='cheshire'?6:1)+e.smile*7
  const open=(id==='cheshire'?8:2)+e.jaw*15
  path(`M-${w} ${-curve/2} Q0 ${curve-open*.6} ${w} ${-curve/2} Q0 ${curve+open*1.35} -${w} ${-curve/2}Z`,ink)
  c.save()
  c.clip(new Path2D(`M-${w} ${-curve/2} Q0 ${curve-open*.6} ${w} ${-curve/2} Q0 ${curve+open*1.35} -${w} ${-curve/2}Z`))
  if(id==='cheshire'){
    path(`M-26 -10H26V-4 Q0 ${17-e.jaw*10} -26 -4Z`,'white','')
    for(let i=-4;i<=4;i++)path(`M${5*i} -6l${i} 16`,'',ink,.7)
  }
  if(e.jaw>.15)oval(0,open*.85+curve*.3,10,6,'#ff5981')
  c.restore()
  if(id==='wolf'||id==='dracula')pair(()=>path(`M6 0L9 ${9+4*e.jaw}L12 -2Z`,'white',ink,1.3))
  c.restore()
  c.save()
  c.translate(n.x,n.y)
  if(id==='pinocchio'){
    const length=13+22*e.jaw+10*e.smile
    path(`M-4 -3L${length} -7q8 4 0 8L-4 4`,base)
    path(`M1 -1L${length} -4`,'','#fff4be',2)
  }else if(animal){
    path('M-7 -2Q0 -6 7 -2 Q6 2 0 5 Q-6 2 -7 -2Z',id==='wolf'?ink:'#ff649c')
    oval(-2,-1,2,1,'white')
  }else {
    path('M-3 -3Q-7 3 1 3L5 2','',shade,2.8)
  }
  c.restore()
}

function tile(id:Mask) {
  return (c:C)=>{
    c.save()
    c.translate(0,10)
    c.scale(.68,.68)
    paint(c,id,neutral,{x:-15,y:-5},{x:15,y:-5},{x:0,y:7},{x:0,y:18})
    c.restore()
  }
}
export const maskIcons = {
  cheshire:tile('cheshire'), dracula:tile('dracula'), monster:tile('monster'),
  pinocchio:tile('pinocchio'), alien:tile('alien'), wolf:tile('wolf'),
}

export function drawMask(c:C,id:Mask,face:Face,expression:Expression|null, fit=0){
  const {leftEye,rightEye,leftTemple,rightTemple,forehead,chin}=face
  // Center the silhouette laterally on the skull, retaining vertical pitch.
  const origin=center(forehead,chin)
  const temples=center(leftTemple,rightTemple)
  const angle=Math.atan2(rightEye.y-leftEye.y,rightEye.x-leftEye.x)
  const h=Math.hypot(chin.x-forehead.x,chin.y-forehead.y)
  const sx=Math.max(h*.81,Math.hypot(rightTemple.x-leftTemple.x,rightTemple.y-leftTemple.y))/61 * (1+fit)
  const sy=h/73 * (1+fit)
  if(!sx||!sy)return
  const cos=Math.cos(angle),sin=Math.sin(angle)
  // Transform each landmark into the tilted mask's local coordinate system.
  const offset=((temples.x-origin.x)*cos+(temples.y-origin.y)*sin)*.72
  origin.x+=offset*cos
  origin.y+=offset*sin
  // Invert the full transform so resizing the costume never shifts features.
  function local(p:Point) {
    const dx=p.x-origin.x,dy=p.y-origin.y
    return {x:(cos*dx+sin*dy)/sx,y:(cos*dy-sin*dx)/sy}
  }
  c.save()
  c.translate(origin.x,origin.y)
  c.rotate(angle)
  c.scale(sx,sy)
  c.lineCap=c.lineJoin='round'
  paint(c,id,expression??neutral,local(leftEye),local(rightEye),local(face.nose),local(face.mouth))
  c.restore()
}

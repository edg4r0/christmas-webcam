import type { Expression, Face, Point } from '../vision'

type C = CanvasRenderingContext2D
type Color = string | CanvasGradient
const masks = ['claus','mrs','ebenezer','soldier','marley','present'] as const
type Mask = typeof masks[number]
export function isMask(id:string): id is Mask { return masks.some(name=>name===id) }
const neutral:Expression={blinkL:0,blinkR:0,gazeX:0,gazeY:0,jaw:0,smile:.38,brow:0}
const center=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})

function paint(c:C,id:Mask,e:Expression,l:Point,r:Point,n:Point,m:Point) {
  const santa=id==='claus', granny=id==='mrs', ghost=id==='marley', miser=id==='ebenezer'
  const king=id==='present', toy=id==='soldier'
  const gold='#f0be58', dark='#20151c'
  function gradient(g:CanvasGradient,colors:string[]){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function silk(...colors:string[]){return gradient(c.createLinearGradient(-40,0,40,0),colors)}
  function light(x:number,y:number,size:number,...colors:string[]){
    return gradient(c.createRadialGradient(x,y,0,x,y,size),colors)
  }
  function draw(p:Path2D,fill:Color,stroke?:Color,w=.6){
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  function path(d:string,f:Color,s?:Color,w?:number){draw(new Path2D(d),f,s,w)}
  function oval(x:number,y:number,a:number,b:number,f:Color,s?:Color,w?:number){
    const p=new Path2D()
    p.ellipse(x,y,a,b,0,0,Math.PI*2)
    draw(p,f,s,w)
  }
  function pair(fn:()=>void){for(const sign of [-1,1]){c.save();c.scale(sign,1);fn();c.restore()}}
  const brass=silk('#814108','#ffe3a2','#b4701b','#fff4b5','#a45b16')
  const velvet=silk('#67091c','#ff4941','#cb1122','#7c0014')
  const hair=king?['#ffc281','#a54c22','#461911']:toy?['#514043','#261b22','#090916']:
    ghost?['#edfffb','#8ccacd','#2c5268']:['#fffef2','#ddd6c9','#82797c']
  const skin=ghost?['#e1fff5','#8dc4c6','#395574']:toy?['#fff3ca','#efb275','#803a1e']:
    king?['#ffd598','#bb6541','#602b21']:['#ffdfbd','#e69e79','#8b4537']
  const shade=ghost?'#1b314c':'#623229'
  function curl(x:number,y:number,a:number,b:number){
    oval(x,y,a,b,light(x-a*.27,y-b*.45,Math.max(a,b)*1.44,...hair))
    for(let i=1;i<=3;i++){
      const t=a*i/5
      path(`M${x-t} ${y-b*.7} q${-a*.5} ${b*.65} ${t} ${b*1.45}`,'',hair[0]+'55',.35)
    }
  }
  if(ghost){
    oval(0,-2,53,62,light(0,-2,57,'#adffff','#77ffefaa','#60ffff00'))
    for(let j=0;j<9;j++){
      c.save();c.translate((j-4)*9,44-((j-4)**2)*.84);c.rotate((j%2?.65:-.65))
      oval(0,0,4,8,'','#162836',4);oval(0,0,4,8,'','#98bdc7',1.6);c.restore()
    }
  }
  if(granny)curl(0,-45,25,18)
  oval(0,-7,40,48,silk(hair[2],hair[1],hair[2]))
  pair(()=>{
    for(let i=0;i<8;i++)curl(33+3*Math.sin(i),-30+i*7,7,10)
    oval(35,2,6,11,light(33,-2,15,...skin))
    oval(36,3,3,6,shade+'88')
  })
  const head=toy?'M-36 -36H36V34Q35 44 25 44H-25Q-36 44 -36 34Z':
    'M0 -46C-48 -46 -38 4 -31 21Q-18 46 0 45Q20 46 32 20C41 -12 38 -46 0 -46'
  path(head,light(-9,-16,63,...skin),shade)
  pair(()=>{
    oval(22,7,13,12,light(22,7,13,ghost?'#335578aa':toy?'#da261cdc':'#e23d4099','#b2252600'))
    if(miser||ghost||granny||santa){
      path('M11 8Q21 12 18 25 M20 -2Q25 1 29 -2 M23 -5L30 -6','',shade+'77',.55)
      path('M12 9Q22 13 19 25','',skin[0]+'aa',.64)
    }
  })
  if(santa||king){
    for(let i=-7;i<=7;i++){
      const y=48-i*i*.55
      curl(i*4.5,y,8,13)
      curl(i*4.3,y-9,8,12)
    }
  }
  if(granny||king||ghost)pair(()=>{
    for(let j=0;j<7;j++)curl(4+j*5,-32+j*j*.32,8,10)
  })
  if(miser||ghost)for(let i=0;i<3;i++)path(`M-17 ${-25+i*3}q16 3 33 0`,'',shade+'66',.5)
  if(santa){
    path('M-37 -32Q-33 -67 0 -69Q39 -72 51 -30Q39 -46 32 -36L32 -28Z',velvet)
    path('M15 -63Q32 -59 34 -40L29 -34Q29 -54 15 -63','#790b2099')
    curl(48,-29,10,10)
    for(let i=-8;i<=8;i++)curl(i*4.55,-38+i*i*.11,6,9)
  }
  if(miser||toy){
    path('M-34 -36L-38 -70Q0 -75 38 -70L34 -36Z',toy?velvet:silk('#070913','#434352','#181921','#04040c'),dark)
    path('M-35 -47Q0 -51 35 -47L34 -36H-34Z',toy?brass:silk('#160e19','#724051','#281320'))
    oval(0,-34,toy?39:49,6,silk('#14101c','#4b4550','#080810'),dark,1)
    path('M-35 -37Q0 -41 35 -37','',toy?brass:'#8b7983',1.2)
    if(toy){
      path('M-34 -62Q0 -34 34 -62 M-35 -66Q0 -38 35 -66','',brass,1.4)
      path('M0 -69L4 -59L15 -59L6 -52L9 -42L0 -48L-9 -42L-6 -52L-15 -59H-4Z',brass,'#854514')
      oval(0,-55,4,4,light(-1,-57,6,'white','#ca1920','#690316'),gold)

    }
  }
  if(ghost){
    path('M-34 -29Q-5 -45 33 -31L35 -43Q10 -63 -36 -40Z',silk('#647990','#ffffff','#b0c4bf','#57788b'))
    path('M-3 -43Q-19 -70 -25 -57L-20 -44L0 -40Q25 -65 17 -69L4 -64Z',silk('#617782','#e4fff8','#617782'))
    path('M-36 -28Q-33 51 0 44Q37 45 36 -27','',silk('#728e98','#edfff5','#93a7ab'),6)
  }
  if(king||granny){
    if(granny)path('M-36 -24Q-15 -64 34 -26','',velvet,6)
    for(let i=-6;i<=6;i++){
      if(granny&&i<4)continue
      c.save();c.translate(i*5.7,-44+i*i*.32);c.rotate(i*.15)
      path('M0 2L-11 -2L-9 -5L-15 -12L-5 -10L-3 -14L1 -4L8 -12L10 -9L17 -11L12 -3L14 0Z',light(-5,-10,16,'#98c75e','#17623c','#06301f'),'#16402a')
      for(const x of [-2,2])oval(x,0,2.7,2.7,light(x-1,-1,4,'#ffe9c9','#d21820','#700319'))
      c.restore()
    }
  }
  function eye(p:Point,blink:number,side:number){
    c.save();c.translate(p.x,p.y);c.scale(side,1)
    oval(0,0,12,10,light(0,-2,12,shade+'df',shade+'00'))
    const h=(toy?6:4.2)*(1-blink)
    const lid=new Path2D(`M-8 0Q-2 ${-2*h} 8 -1Q1 ${h*1.9} -8 0Z`)
    draw(lid,'#fff9e9',shade,1)
    c.save();c.clip(lid)
    const x=e.gazeX*side*3,y=e.gazeY*2
    oval(x,y,4.3,4.4,light(x,y+2,6,king||granny?'#c6a670':'#95e1f8',ghost?'#2bbebf':'#315571','#141526'),dark)
    oval(x,y,2.4,2.6,dark);oval(x-1.3*side,y-1.6,1,1,'white')
    c.restore()
    path('M-7 4Q1 8 8 2','',shade+'88')
    c.translate(0,-8-e.brow*5);c.rotate(miser?-.36:.09)
    path('M-9 0 Q-5 -6 4 -4 L10 1Q3 -2 -9 2Z',granny?'#815447':silk(...hair),shade,.4)
    c.restore()
  }
  eye(l,e.blinkL,-1);eye(r,e.blinkR,1)
  c.save();c.translate(m.x,m.y)
  const width=toy?15:11+e.smile*3, corner=(miser?3:0)-e.smile*4, open=1.1+e.jaw*11
  const lips=new Path2D(`M${-width} ${corner} Q0 -3 ${width} ${corner} Q0 ${open*2} ${-width} ${corner}Z`)
  draw(lips,'#37101b',granny?'#b22839':shade,granny?2:1)
  c.save();c.clip(lips)
  if(open>2||e.smile>.45||toy)oval(0,-2,width,4,'#fff4df')
  oval(0,open+2,9,open*.45,'#d16b76')
  c.restore()
  if(toy){
    const drop=e.jaw*13
    path(`M-15 0H15V${drop+6}H-15Z`,'#300f15',dark)
    c.save()
    c.translate(0,drop)
    path('M-15 0H15V24H-15Z',silk('#9d5033','#ffce8c','#9d5033'),'#552918',1.2)
    path('M-14 0H14V6H-14Z','#fffcf0',dark)
    for(let i=-10;i<=10;i+=5)path(`M${i} 0v6`,'',dark)
    c.restore()
  }
  c.restore()
  if(santa||king||toy){
    c.save();c.translate((n.x+m.x)/2,(n.y+m.y)/2)
    pair(()=>{
      path('M0 -3C10 -8 14 7 24 -3Q20 12 0 3Z',light(8,-4,15,...hair),hair[2])
      for(let j=0;j<4;j++)path(`M1 ${j-2}Q6 ${j-5} 18 ${j+2}`,'',hair[0]+'99',.4)
    })
    c.restore()
  }
  c.save();c.translate(n.x,n.y)
  path('M-4 -16L-7 0Q-1 6 6 0L3 -16',silk(...skin))
  const size=santa?9:miser?5:6
  oval(0,0,size,santa?6:5,light(-2,-2,size+2,skin[0],ghost?skin[1]:santa?'#f57860':skin[1],shade))
  pair(()=>oval(3,2.6,1.4,.8,shade))
  c.restore()
  if(granny||santa||miser){
    const y=granny?1:5
    path(`M${l.x+9} ${l.y+y}Q${n.x} ${l.y+y-5} ${r.x-9} ${r.y+y}`,'',brass,1.2)
    for(const p of [l,r]){
      oval(p.x,p.y+y,10,granny?9:7,'#c2ebff20','#593e24',2)
      oval(p.x,p.y+y,10,granny?9:7,'',brass,1.1)
      path(`M${p.x-7} ${p.y+y-2}l4 -3`,'','#ffffffaa',1.1)
    }
  }
}

function tile(id:Mask){
  return (c:C)=>{
    c.save()
    c.translate(0,4)
    c.scale(.72,.72)
    paint(c,id,neutral,{x:-15,y:-6},{x:15,y:-6},{x:0,y:7},{x:0,y:18})
    c.restore()
  }
}
export const maskIcons=Object.fromEntries(masks.map(id=>[id,tile(id)])) as Record<Mask,ReturnType<typeof tile>>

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

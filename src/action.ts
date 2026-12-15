type C=CanvasRenderingContext2D
const props=new Image(),people=new Image()
props.src='./props.png'
people.src='./party.png'
// Tight bounds keep neighbouring cutouts out of the scene.
const parts={
  helicopter:[19,114,391,181],jet:[437,114,393,143],van:[853,54,395,285],
  sled:[17,441,395,300],felt:[437,412,392,342],deer:[853,411,394,326],
  engine:[18,848,395,293],beaver:[438,783,390,447],owl:[853,783,393,446],
}
function draw(c:C,key:keyof typeof parts,x:number,y:number,w:number){
  const [u,v,a,b]=parts[key]
  c.drawImage(props,u,v,a,b,x,y,w,w*b/a)
}
function pool(c:C,x:number,y:number,w:number,h:number,color:string){
  c.save();c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function office(c:C,t:number){
  if(!people.naturalWidth)return
  // Alternate the toast and disco poses on different beats, feet planted below frame.
  for(const row of [0,1]){
    const beat=t*(row?3.15:3.7)+row*2
    const seq=row?[0,0,1,2,2,2,1,0,3,3,0,1]:[0,0,1,2,2,1,0,3,3,3,0,1,2,1]
    const pose=seq[Math.floor(beat)%seq.length]
    const size=row?364:395
    c.save()
    c.translate((row?1080:195)+Math.sin(beat*.55)*21,762+9*Math.cos(beat*Math.PI))
    c.rotate(.053*Math.sin(beat*1.5)+.068*Math.sin(beat*.42))
    c.drawImage(people,pose*443+3,row?443:2,437,row?444:435,-size/2,-size,size,size)
    c.restore()
  }
  // Loose paper from the copier tumbles across the floor.
  for(let i=0;i<9;i++){
    const f=(t*.18+i*.37)%1
    c.save();c.translate(1095-630*f+75*Math.sin(i+f*4),461-100*Math.sin(f*4)+f*f*175)
    c.rotate(i+f*7);c.globalAlpha=Math.sin(f*Math.PI)*.85
    c.fillStyle='#fff9ef';c.fillRect(-17,-10,34,20*Math.cos(i+f*11))
    c.restore()
  }
}
function helicopter(c:C,t:number){
  const f=t*.46,scale=.9+.27*Math.cos(f)
  c.save()
  c.translate(318+212*Math.sin(f),190+84*Math.cos(f)+5*Math.sin(t*3))
  c.scale(scale,scale);c.rotate(.07*Math.cos(f))
  const x=170+175*Math.sin(t*1.3)
  const cone=c.createLinearGradient(0,35,0,440)
  cone.addColorStop(0,'#fffdddc0');cone.addColorStop(1,'#d3eeff00')
  c.fillStyle=cone;c.fill(new Path2D('M86 27L'+(x-95)+' 440h190Z'))
  draw(c,'helicopter',-142,-55,260)
  c.translate(17,-36)
  pool(c,0,0,136,4,'#a8c2de99')
  const span=Math.cos(t*42)*116
  c.fillStyle='#8390a2';c.fillRect(-span,-1,span*2,2)
  pool(c,69,63,11,10,'#fffdec')
  if(Math.sin(t*6)>.4)pool(c,-154,-13,8,8,'#ff3434')
  c.restore()
  for(let i=0;i<46;i++){
    const p=(i*.387+t*.45)%1
    pool(c,928+i*31%130+112*p*p,304-191*p+18*Math.sin(i+p*5),2,4,'rgba(255,150,40,'+(1-p)+')')
  }
}
function train(c:C,t:number,small:boolean){
  const w=small?128:189,x=t*(small?113:159)%1840-180
  c.save();c.translate(x,small?704:675)
  pool(c,0,0,w*.66,11,'#27160fc9')
  draw(c,'engine',-w/2,-w*.73,w)
  for(let i=0;i<10;i++){
    const f=(t*1.45+i/10)%1
    pool(c,w*.28-f*87,-w*.69-102*f,8+21*f,11+15*f,'rgba(250,234,214,'+(.69*(1-f))+')')
  }
  c.restore()
}
function flight(c:C,t:number,scene:string){
  const ground=scene==='felt'
  if(ground)t=Math.floor(t*12)/12
  const x=(t*(ground?175:125))%2020-100
  for(let i=0;i<3;i++){
    const a=t*7-i,p=x-i*148
    const y=ground?614:126+48*Math.sin(p*.005)
    if(ground)pool(c,p,y,72,10,'#47446288')
    c.save();c.translate(p,y-(ground?36*Math.abs(Math.sin(a)):7*Math.cos(a)))
    c.rotate(.105*Math.sin(a))
    draw(c,ground?'felt':'deer',-61,-103,122)
    c.restore()
  }
  if(!ground)draw(c,'sled',x-536,50+48*Math.sin((x-460)*.005),154)
}
function stage(c:C,t:number){
  for(const side of [-1,1]){
    const beat=t*4+side
    c.save()
    c.translate(640+side*470,751+Math.max(0,Math.cos(t*.66+side*1.6))**6*218+12*Math.cos(beat*2))
    c.rotate(.1*Math.sin(beat*.71))
    draw(c,side===1?'owl':'beaver',-138,-309,276)
    c.restore()
    for(let i=0;i<3;i++){
      const f=(t*.67+i/3)%1
      c.fillStyle='rgba(255,224,142,'+Math.sin(f*Math.PI)+')'
      c.font='bold 32px serif';c.fillText(i%2?'♪':'♫',640+side*(390+39*Math.sin(beat+i)),521-151*f)
    }
  }
}
export function action(c:C,scene:string,t:number){
  if(scene==='office')return office(c,t)
  if(!props.naturalWidth)return
  c.save()
  switch(scene){
    case 'tower':helicopter(c,t);break
    case 'carol':stage(c,t);break
    case 'mall':case 'workshop':case 'morning':train(c,t,scene==='morning');break
    case 'train':break // Moving pines are clipped to the carriage window in scenery.ts.
    case 'airport':{
      c.clip(new Path2D('M232 0H1200V342H232Z'))
      const p=t*96%1510
      c.translate(p,315-p*.19);c.rotate(-.18)
      draw(c,'jet',-120,-46,240)
      if(Math.sin(t*6)>.7)pool(c,-98,-30,7,7,'#fe5858')
      break
    }
    case 'mansion':case 'london':{
      const street=scene==='london'
      const p=t*(street?.079:.132)%1
      const x=street?569+535*p*p:1780*p-320
      const w=street?42+290*p*p:283,y=street?487+243*p*p:690
      if(street)c.globalAlpha=Math.min(1,p*12,(1-p)*12)
      pool(c,x,y,w*.72,14,'#161327b0')
      pool(c,x+w*.55,y-22,68,20,'#ffe5af91')
      draw(c,'van',x-w/2,y-w*.71+1.4*Math.sin(t*13),w)
      break
    }
    case 'curl':{
      const p=t*.157%1,w=34+261*p*p
      const x=565-164*Math.sin(p*4.3)+690*p**4,y=354+349*p
      c.globalAlpha=Math.min(1,p*11)
      pool(c,x,y,w*.6,9,'#48364d96')
      c.translate(x,y);c.rotate(.12+.07*Math.cos(8*p))
      draw(c,'sled',-w*.5,-w*.74,w)
      break
    }
    case 'cabin':
      c.clip(new Path2D('M411 56H808V434H411Z'))
      draw(c,'deer',230+t*90%650,282+6*Math.sin(t*8),107)
      break
    default:flight(c,t,scene)
  }
  c.restore()
}

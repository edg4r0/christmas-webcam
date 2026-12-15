import { action } from './action'
type C=CanvasRenderingContext2D
const fir=new Path2D('M0 0L-13 36L-7 34L-24 63L-12 60L-33 91L-20 87L-42 122H42L20 87L33 91L12 60L24 63L7 34L13 36Z')
const star=new Path2D('M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9')
function glow(c:C,x:number,y:number,r:number,a:number){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'rgba(255,201,83,'+a+')')
  g.addColorStop(1,'rgba(255,124,28,0)')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function passingPines(c:C,t:number){
  c.save()
  c.clip(new Path2D('M337 95H945L984 363Q983 403 948 405H325Q286 400 297 365Z'))
  for(const layer of [0,1]){
    for(let i=0;i<12;i++){
      const x=1130-((t*(95+layer*165)+i*353)%1060)
      const scale=(.3+layer*.45)*(1+.45*Math.cos(i*125))
      c.save();c.translate(x,420-scale*122);c.scale(scale,scale)
      c.fillStyle='#9aaecd';c.fill(fir)
      c.translate(0,5)
      c.fillStyle=layer?'#08192b':'#193552';c.fill(fir)
      c.restore()
    }
  }
  c.restore()
}
function toyTrain(c:C,t:number){
  const x=(t*156)%1850-120
  c.save();c.translate(x,688);c.scale(1,.94)
  c.fillStyle='#25140e';c.fillRect(-177,-18,232,10)
  for(let i=0;i<3;i++){
    const a=-78*i
    c.fillStyle=i===1?'#145740':'#96211d';c.fillRect(a-22,-45,64,28)
    c.strokeStyle='#ffc061';c.lineWidth=2;c.strokeRect(a-22,-45,64,28)
    for(const dx of [-9,29]){
      c.save();c.translate(a+dx,-8);c.rotate(t*12)
      c.fillStyle='#341e1a';c.beginPath();c.arc(0,0,13,0,7);c.fill();c.stroke()
      c.fillStyle='#dfa744';c.fillRect(-10,-1,20,2);c.fillRect(-1,-10,2,20);c.restore()
    }
    if(i){c.fillStyle='#efb647';c.fillRect(a+4,-47,8,30)}
  }
  c.fillStyle='#133c36';c.fillRect(-24,-74,36,44);c.fillRect(22,-65,11,20)
  c.fillStyle='#ffca62';c.fillRect(-18,-68,22,18);c.fillRect(20,-68,16,5)
  c.fillStyle='#861921';c.fillRect(-29,-79,46,7)
  glow(c,45,-30,34,.95)
  for(let i=0;i<6;i++){
    const f=(t*1.6+i/6)%1
    c.fillStyle='rgba(255,239,196,'+(.43*(1-f))+')'
    c.beginPath();c.arc(28-f*f*75,-74-60*f,4+f*15,0,7);c.fill()
  }
  c.restore()
}
export function scenery(c:C,scene:string|undefined,t:number){
  if(!scene||scene==='upload')return
  details(c,scene,t)
  c.save()
  if(['workshop','mall','cabin','morning'].includes(scene))toyTrain(c,t)
  action(c,scene,t)
  if(scene==='sleigh'||scene==='airport'){
    c.save()
    if(scene==='airport'){c.beginPath();c.rect(230,0,790,410);c.clip()}
    for(let i=0;i<150;i++){
      const f=(i*.154+t*.35)%1
      const x=scene==='airport'?(i*211+1800-t*50%1800)%1500:640+Math.cos(i*13)*f*990
      const y=scene==='airport'?(i*311+t*120)%450:290+Math.sin(i*13)*f*620
      c.fillStyle='rgba(255,255,255,'+(.25+.6*f)+')';c.beginPath();c.arc(x,y,1+2*f,0,7);c.fill()
    }
    c.restore()
  }
  if(scene==='morning')glow(c,1218,450,176,.25+.1*Math.sin(t*11))
  if(scene==='office'){
    for(let j=0;j<7;j++)glow(c,70+j*193,185+40*Math.sin(j),80,.2+.18*Math.cos(t*4+j))
  }
  if(scene==='train')passingPines(c,t)
  c.globalCompositeOperation='screen'
  if(scene==='cabin'){
    glow(c,1123,491,174,.3+.09*Math.sin(t*14)+.08*Math.sin(t*23))
    for(let i=0;i<16;i++){
      const f=(t*.68+i*.37)%1
      glow(c,1108+48*Math.sin(i*3+f),525-110*f,4,1-f)
    }
  }
  if(scene==='london'){
    glow(c,188,119,105,.45+.1*Math.sin(t*3))
    glow(c,363,308,65,.45+.1*Math.cos(t*4))
  }
  if(scene==='lights'){
    for(let i=0;i<125;i++){
      const y=146+67*Math.sin(i*.076+t*.35)+21*Math.cos(i*.17-t*.48)
      const g=c.createLinearGradient(0,y-160,0,y+74)
      g.addColorStop(0,'#432cd000');g.addColorStop(.72,'#54ffba52');g.addColorStop(1,'#56eaff00')
      c.fillStyle=g;c.fillRect(i*10+26,y-160,10,234)
    }
  }
  if(scene==='village'||scene==='lights'){
    for(let i=0;i<52;i++){
      const f=Math.max(0,Math.sin(t*1.9+i*17))**8
      c.save();c.translate(213+i*313%890,15+i*i*79%295);c.scale(f,f)
      c.fillStyle='#fff4ce';c.fill(star);c.restore()
    }
  }
  c.restore()
}

// Extra particles are drawn before the person, in the same space as the backdrop.
export function ambiance(c:C,kind:string,t:number){
  c.save()
  const ribbon=kind==='ribbon',bokeh=kind==='bokeh'
  for(let i=0;i<(bokeh?32:80);i++){
    const f=(i*.618+t*(.035+.008*(i%7))*(ribbon?2:1))%1
    const x=i*353%1320+28*Math.sin(i+t*.65+f*5),y=800*(ribbon?f:1-f)-40
    c.save()
    c.translate(x,y)
    c.globalAlpha=Math.sin(Math.PI*f)
    if(ribbon){
      c.rotate(i+t*2)
      c.fillStyle=['#df2145','#ffcf66','#24b48b','#edfaff'][i%4]
      c.fillRect(-4,-7,8*Math.cos(i+t*4),14)
    }else if(bokeh){
      c.globalAlpha*=.22
      c.fillStyle=['#ffe6a1','#ff968e','#92efff'][i%3]
      c.beginPath();c.arc(0,0,12+i%6*6,0,7);c.fill()
    }else if(kind==='gold'){
      const r=.15+.8*Math.pow(Math.cos(t*1.5+i),6)
      c.scale(r,r);glow(c,0,0,26,.55);c.fillStyle='#ffedab';c.fill(star)
    }else{
      glow(c,0,0,12,.65)
      c.fillStyle='#ffad54';c.beginPath();c.arc(0,0,1+i%3,0,7);c.fill()
    }
    c.restore()
  }
  c.restore()
}

function details(c:C,scene:string,t:number){
  c.save()
  c.globalCompositeOperation='screen'
  if(scene==='mansion'){
    for(const x of [286,424,864,998]){
      glow(c,x,443,68,.2+.12*Math.sin(t*1.8+x))
    }
    for(let i=0;i<72;i++){
      const x=i%2?85:1195
      glow(c,x+36*Math.sin(i*19),65+i*7,13,.85*Math.max(0,Math.sin(i*7+t*3))**4)
    }
  }else if(scene==='tower'){
    glow(c,922,11,34,.95*Math.max(0,Math.cos(t*3))**8)
    for(let i=0;i<12;i++){
      const f=(t*.12+i*.0833)%1
      glow(c,155-46*Math.sin(f*3.6),469+53*f,6,.95)
    }
    glow(c,972,285,145,.44+.12*Math.sin(t*13)+.09*Math.cos(t*21))
  }else if(['village','lights','sleigh','airport'].includes(scene)){
    const f=(t/11)%1
    if(f<.25){
      const x=190+f*3000,y=15+f*510
      for(let i=0;i<18;i++)glow(c,x-6*i,y-i,5-i*.2,.84-i*.045)
    }
  }else if(scene==='train'||scene==='london'){
    const f=t*(scene==='train'?.26:.12)%1
    glow(c,1280*f,scene==='train'?245:540,155,Math.sin(f*Math.PI)*.32)
  }else{
    // Warm dust in lamplight, confined to the indoor scenes.
    for(let i=0;i<42;i++){
      const f=(i*.381+t*.055)%1
      glow(c,i*337%1280+18*Math.sin(t+i),720*(1-f),4+i%6,.52*Math.sin(f*Math.PI))
    }
  }
  c.restore()
}

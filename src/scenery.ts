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
export function scenery(c:C,scene:string|undefined,t:number){
  if(!scene||scene==='upload')return
  details(c,scene,t)
  c.save()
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

function winterSky(c:C,kind:string,t:number){
  if(kind==='aurora'){
    c.globalCompositeOperation='screen'
    for(let j=0;j<3;j++){
      const color=['56,255,178','91,157,255','207,100,255'][j]
      const band=c.createLinearGradient(0,-240,0,20)
      band.addColorStop(0,'rgba('+color+',0)')
      band.addColorStop(.88,'rgba('+color+',.52)')
      band.addColorStop(1,'rgba('+color+',0)')
      c.fillStyle=band
      for(let x=0;x<1280;x+=5){
        const u=x/175+t*.44+j*.8
        const y=212+70*Math.sin(u)+28*Math.sin(u*2.6-t)+j*35
        c.globalAlpha=.65+.25*Math.sin(x*.3+t)+.1*Math.cos(x*1.4)
        c.translate(x,y);c.transform(1,0,-.16,1,0,0)
        c.fillRect(0,-240,5.4,260)
        c.setTransform(1,0,0,1,0,0)
      }
    }
  }else if(kind==='meteors'){
    for(let i=0;i<8;i++){
      const p=(t*.24+i*.381)%1
      if(p>.38)continue
      const x=100+i*479%1350-p*850,y=i*107%245+p*480
      const trail=c.createLinearGradient(x,y,x+145,y-82)
      trail.addColorStop(0,'#fffbe0');trail.addColorStop(1,'#8fdcff00')
      c.globalAlpha=Math.sin(p/.38*Math.PI)
      c.fillStyle=trail;c.beginPath();c.moveTo(x,y-2);c.lineTo(x+145,y-82);c.lineTo(x,y+2);c.fill()
      c.save();c.translate(x,y);c.fillStyle='#fff';c.fill(star);c.restore()
    }
  }else if(kind==='bulbs'){
    c.lineWidth=4;c.strokeStyle='#0c3028'
    c.beginPath();c.moveTo(0,6)
    for(let x=0;x<1280;x+=320)c.quadraticCurveTo(x+160,115,x+320,6)
    c.stroke()
    for(let i=0;i<32;i++){
      const x=20+i*40,u=x%320/320,y=6+218*u*(1-u)
      c.save();c.translate(x,y);c.rotate(.16*Math.sin(t*1.5+i))
      c.fillStyle='#173a30';c.fillRect(-5,0,10,10)
      c.fillStyle=['#ff4257','#ffcd49','#52efbd','#68acff'][i%4]
      c.shadowColor=c.fillStyle;c.shadowBlur=20+9*Math.sin(t*2+i)
      c.beginPath();c.ellipse(0,19,7,12,0,0,7);c.fill()
      c.shadowBlur=0;c.fillStyle='#fff9';c.fillRect(-4,13,2,7)
      c.restore()
    }
  }else if(kind==='peppermint'){
    for(let i=0;i<28;i++){
      const y=(i*137+t*(38+i%4*13))%800-40
      c.save();c.translate(i*377%1280+48*Math.sin(i+y*.009),y);c.rotate(i+t*(i%2?1:-1))
      const r=9+i%5*3;c.scale(r,r)
      c.fillStyle='#fff9ec';c.beginPath();c.arc(0,0,1,0,7);c.fill()
      c.fillStyle=i%3?'#d42141':'#06946d'
      for(let k=0;k<8;k++){
        c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.75,-.4,1,0)
        c.arc(0,0,1,0,.39);c.quadraticCurveTo(.73,-.06,0,0);c.fill()
      }
      c.restore()
    }
  }else{
    const mist=c.createLinearGradient(0,0,1280,0)
    mist.addColorStop(0,'#dbf6ffcc');mist.addColorStop(.2,'#b9edff00')
    mist.addColorStop(.8,'#b9edff00');mist.addColorStop(1,'#dbf6ffcc')
    c.fillStyle=mist;c.fillRect(0,0,1280,720)
    c.strokeStyle='#edfcff'
    for(let i=0;i<48;i++){
      c.save();c.translate(i%2?1280-i*31%165:i*31%165,i*197%720)
      c.globalAlpha=.43+.25*Math.sin(t+i);c.rotate(i)
      const size=.35+(i%7)*.14;c.scale(size,size)
      c.lineWidth=2;c.beginPath()
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3);c.moveTo(0,0);c.lineTo(0,34)
        for(const y of [15,23]){c.moveTo(-8,y+7);c.lineTo(0,y);c.lineTo(8,y+7)}
      }
      c.stroke();c.restore()
    }
  }
}

// Extra particles are drawn before the person, in the same space as the backdrop.
export function ambiance(c:C,kind:string,t:number){
  c.save()
  if(['aurora','meteors','bulbs','peppermint','frost'].includes(kind)){
    winterSky(c,kind,t)
    c.restore()
    return
  }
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

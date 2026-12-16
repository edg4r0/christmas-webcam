type C=CanvasRenderingContext2D
const mantel=new Image()
mantel.src='./globe.png'
const frame=document.createElement('canvas')
const cx=629,cy=308
const tau=Math.PI*2
const clamp=(n:number)=>Math.max(0,Math.min(1,n))

// Cut out the bowl once. Retain the photographed glass highlights and the
// uneven snowbank in front of the live scene.
function prepare(){
  frame.width=1280
  frame.height=720
  const brush=frame.getContext('2d')!
  brush.drawImage(mantel,0,0,1280,720)
  const image=brush.getImageData(324,0,610,520)
  const data=image.data
  for(let y=0;y<520;y++)for(let x=0;x<610;x++){
    const i=4*(y*610+x)
    const r=Math.hypot(x-305,y-cy)
    const rim=clamp((r-249)/48)
    const snow=y>486?clamp((data[i+1]-35)/100):0
    const glint=clamp((data[i+2]-45)/160)*clamp((r-205)/46)
    data[i+3]=255*Math.max(rim*rim,snow,glint,clamp((y-506)/12))
  }
  brush.putImageData(image,324,0)
}
const random=(i:number)=>Math.abs(Math.sin(i*74.37)*9123.7)%1
const flakes=Array.from({length:400},(_,i)=>({
  x:random(i)*600-300,phase:random(i+400),depth:random(i+800),speed:random(i+1200)
}))
const lights=[[50,412],[163,264],[194,475],[349,57],[1075,49],[1051,244],[1157,425],[1236,73]]
export function globe(c:C,time:number,motion:boolean,snow:number,center:number){
  if(!mantel.naturalWidth)return
  if(frame.width!==1280)prepare()
  const t=motion?time:0
  c.save()
  // Canvas self-copy takes a snapshot before scaling, keeping the face and
  // its costume together. Only the composite ever enters the globe.
  c.drawImage(c.canvas,cx-center*.72,0,1280*.72,720*.72)
  for(let i=0;i<Math.min(flakes.length,snow*4);i++){
    const f=flakes[i],phase=(f.phase+t*(.044+.062*f.depth+.028*f.speed))%1
    const y=phase*520
    const x=cx+f.x+Math.sin(t*1.4+f.phase*31)*13+Math.sin(phase*tau+t*.45)*50
    if(Math.hypot(x-cx,y-cy)>293)continue
    const alpha=clamp(phase*12)*clamp((1-phase)*16)
    c.globalAlpha=alpha*(.36+f.depth*.54)
    c.fillStyle=i%9?'#fff':'#ffe3a1'
    c.beginPath()
    c.arc(x,y,.65+f.depth**3*2.7,0,tau)
    c.fill()
  }
  c.globalAlpha=1
  c.drawImage(frame,0,0)
  c.globalCompositeOperation='screen'
  lights.forEach(([x,y],i)=>{
    const radius=i===1?95:28
    const glow=c.createRadialGradient(x,y,0,x,y,radius)
    glow.addColorStop(0,'#ffb443')
    glow.addColorStop(1,'#ff820000')
    c.globalAlpha=.29+.19*Math.sin(i*17+t*(i===1?9:1.7))+.08*Math.sin(5*t+i)
    c.fillStyle=glow
    c.fillRect(x-radius,y-radius,2*radius,2*radius)
  })
  c.restore()
}

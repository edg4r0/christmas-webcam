type C=CanvasRenderingContext2D
const art=new Image()
art.src='./stories.png'
function shadow(c:C,x:number,y:number,w:number){
  c.save();c.translate(x,y);c.scale(w,.095*w)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#190c10ad');g.addColorStop(1,'#190c1000')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function light(c:C,x:number,y:number,r:number){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'#fffcc2');g.addColorStop(.22,'#ffb92cc9');g.addColorStop(1,'#ff9d3300')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function morning(c:C,t:number){
  // A puppy pops out, looks around, and ducks back into the package.
  const p=t%10
  const rise=Math.min(1,Math.max(0,Math.min((p-1)*1.5,8-p)))
  const h=rise*rise*(3-2*rise)
  c.translate(1061,606)
  shadow(c,0,102,181)
  c.fillStyle='#5f1017';c.fillRect(-113,-16,226,32)
  c.save()
  c.beginPath();c.rect(-180,-300,360,330);c.clip()
  c.translate(0,194-194*h+5*Math.sin(t*4))
  c.rotate(.13*Math.sin(t*2)+.11*Math.cos(t*3))
  c.drawImage(art,645,23,606,563,-108,-190,216,201)
  c.restore()
  const paper=c.createLinearGradient(-112,0,112,0)
  paper.addColorStop(0,'#720c1a');paper.addColorStop(.5,'#ca2133');paper.addColorStop(1,'#941024')
  c.fillStyle=paper;c.fillRect(-112,0,224,100)
  c.fillStyle='#ffcf6a';c.fillRect(-15,0,30,100)
  for(const x of [-85,-48,48,85])for(const y of [33,78]){
    c.font='24px serif';c.fillText('❄',x-10,y)
  }
  c.translate(-114,0);c.rotate(-h*1.95)
  c.fillStyle='#771125';c.fillRect(-2,-18,234,22)
  c.fillStyle='#ffda84';c.fillRect(99,-18,30,22)
  for(const s of [-1,1]){
    c.beginPath();c.ellipse(114+s*18,-26,22,9,-s*.45,0,7);c.strokeStyle='#f7b544';c.lineWidth=6;c.stroke()
  }
}
function workshop(c:C,t:number){
  const p=t*.64
  const x=644+447*Math.sin(p),y=586+78*Math.sin(p*2)
  const w=170+(y-586)*.55
  shadow(c,x,y,w*.51)
  c.translate(x,y)
  c.scale(w/500,w/500)
  c.rotate(.045*Math.cos(p)-.014*Math.sin(t*24))
  c.drawImage(art,47,620,510,624,-255,-624,510,624)
  for(const dx of [8,72])light(c,dx,-470,18+18*(1+Math.cos(t*5)))
  // Wheels spin according to travel direction.
  c.strokeStyle='#f8d27c9e';c.lineWidth=6
  for(const [dx,dy] of [[ -123,-91],[-29,-67]]){
    c.save();c.translate(dx,dy);c.scale(.54,1);c.rotate(24*Math.sin(p))
    for(let i=0;i<5;i++){c.rotate(Math.PI/5);c.beginPath();c.moveTo(-38,0);c.lineTo(38,0);c.stroke()}
    c.restore()
  }
}
function london(c:C,t:number){
  // The carriage waits by the lamp, then pulls away.
  const p=t%16
  const elapsed=Math.min(p,4)+Math.max(0,p-7)
  const x=-431+elapsed*137+192*Math.sin(Math.PI*elapsed/13)
  shadow(c,x+201,658,244)
  c.translate(x,439+1.5*Math.sin(elapsed*13))
  c.scale(.68,.68)
  c.drawImage(art,0,145,625,330,0,0,625,330)
  for(const [u,v,r] of [[77,254,59],[294,263,45]]){
    c.save();c.translate(u,v);c.rotate(x/(r*.68))
    c.beginPath();c.arc(0,0,r,0,7);c.clip()
    c.drawImage(art,u-r,145+v-r,r*2,r*2,-r,-r,r*2,r*2)
    c.restore()
  }
  for(const x of [55,285])light(c,x,68,39+6*Math.sin(t*9))
  if(p>4&&p<7)for(let i=0;i<8;i++){
    const f=(t*1.4+i/8)%1
    c.fillStyle='rgba(238,249,255,'+(.12*(1-f))+')'
    c.beginPath();c.arc(613+61*f,133-41*f*f,4+f*18,0,7);c.fill()
  }
}
function owl(c:C,t:number){
  const p=(t*.095)%1,w=48+421*p*p
  c.globalAlpha=Math.min(1,p*10)
  c.translate(1101-1430*p,165+183*p+46*Math.sin(p*8))
  c.rotate(-.18+.27*Math.sin(p*8))
  c.scale(w/630,w/630)
  // Hinge each wing at the shoulder, then layer the body over the roots.
  const lift=.29*(1+Math.sin(t*5.8))
  for(const side of [-1,1]){
    c.save();c.translate(side*47,0);c.rotate(side*lift)
    c.drawImage(art,side<0?624:1009,663,245,345,side<0?-245:0,-264,245,345)
    c.restore()
  }
  c.drawImage(art,870,852,139,173,-77,-75,154,173)
  c.drawImage(art,777,1010,353,190,-161,83,353,190)
}
function fireworks(c:C,t:number){
  c.globalCompositeOperation='screen'
  for(let i=0;i<3;i++){
    const f=(t*.28+i*.36)%1
    const x=[237,950,542][i],y=[177,128,109][i]
    if(f<.31){light(c,x,375-(375-y)*f/.31,9);continue}
    const age=(f-.31)/.69
    c.globalAlpha=(1-age)**2
    c.strokeStyle=['#ffcb6a','#91f6ff','#ffaabb'][i];c.lineWidth=2.3
    for(let j=0;j<68;j++){
      const angle=j*2.4,r=(66+j%8*11)*(1-Math.exp(-age*5))
      const dx=r*Math.cos(angle),dy=r*Math.sin(angle)
      c.beginPath();c.moveTo(x+dx*.92,y+dy*.92+85*age*age);c.lineTo(x+dx,y+dy+97*age*age);c.stroke()
    }
    c.globalAlpha=1
  }
}
export function story(c:C,scene:string,t:number){
  if(!art.naturalWidth)return
  c.save()
  switch(scene){
    case 'morning':morning(c,t);break
    case 'workshop':workshop(c,t);break
    case 'london':london(c,t);break
    case 'lights':owl(c,t);break
    case 'village':fireworks(c,t);break
  }
  c.restore()
}

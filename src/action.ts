type C=CanvasRenderingContext2D
function oval(c:C,x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()
}
function line(c:C,d:string,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d))
}
function chopper(c:C,t:number){
  const f=t*.57
  c.save()
  c.translate(319+236*Math.sin(f),183+76*Math.cos(f)+6*Math.sin(t*3))
  const size=1+.27*Math.cos(f)
  c.scale(size,size);c.rotate(.09*Math.cos(f))
  const x=130+140*Math.sin(t*1.6)
  const cone=c.createLinearGradient(0,14,0,345)
  cone.addColorStop(0,'#ffffe8aa');cone.addColorStop(1,'#d3eeff00')
  c.fillStyle=cone;c.fill(new Path2D('M24 12L'+(x-90)+' 345h180Z'))
  c.fillStyle='#111724'
  c.fill(new Path2D('M-13 8L-103 -10L-112 -34L-100 -32L-91 -18L-15 -7Z'))
  line(c,'M-98 -12L-21 -4','#7587a0',2)
  line(c,'M-20 12L-17 25M17 11L18 25M-34 25H31L40 21M-4 -27V-12','#7a8796',3)
  const body=c.createLinearGradient(0,-22,0,20)
  body.addColorStop(0,'#8994a5');body.addColorStop(.27,'#293344');body.addColorStop(1,'#080b13')
  c.fillStyle=body;c.fill(new Path2D('M-41 -2Q-36 -24 7 -20Q25 -20 43 3Q47 21 6 18Q-33 19 -41 -2'))
  c.fillStyle='#789bad';c.fill(new Path2D('M11 -16Q25 -15 36 1L14 0ZM-6 -14H7L9 0H-6ZM-23 -12H-10V0H-23Z'))
  line(c,'M-35 4L28 9','#d29137',2)
  oval(c,-4,-28,98,3,'#caddff25')
  const rotor=Math.cos(t*33)*98
  c.fillStyle='#8798ad';c.fillRect(-4-rotor,-29,rotor*2,2)
  c.save();c.translate(-100,-18);c.rotate(t*28);c.fillRect(-2,-14,4,28);c.restore()
  oval(c,26,14,5,3,'#fffbd8')
  if(Math.sin(t*6)>.4)oval(c,-105,-32,3,3,'#ff3434')
  c.restore()
}
function puppet(c:C,t:number,right:boolean){
  c.save()
  const beat=t*5+(right?1.6:0),lift=Math.max(0,Math.sin(t*.63+(right?3:0)))**5
  c.translate(right?1127:149,595+lift*250+9*Math.sin(beat))
  c.rotate(.12*Math.sin(beat*.5));c.scale(right?-1:1,1)
  const fur=right?'#8d54b7':'#ce6625'
  oval(c,0,122,70,87,right?'#9c2344':'#21604e')
  for(let i=0;i<38;i++){
    const a=i*6.28/38
    oval(c,57*Math.sin(a),51*Math.cos(a),14+i%5,16,fur)
  }
  oval(c,0,0,65,60,fur)
  for(const s of [-1,1]){
    oval(c,s*19,-19,19,22,'#fff8da')
    oval(c,s*19+5,-18,7,9,'#261326')
  }
  const open=4+22*Math.abs(Math.sin(beat))
  oval(c,6,26,43,open,'#360e20');oval(c,6,26+open*.56,23,open*.34,'#eb6484')
  oval(c,9,4,22,14,right?'#ee9a26':'#a61741')
  if(right){
    c.fillStyle='#132335';c.fillRect(-43,-113,86,64);c.fillStyle='#ce3040';c.fillRect(-43,-73,86,14)
    oval(c,0,-55,62,9,'#162435')
  }else{
    oval(c,0,-60,56,32,'#206b57');oval(c,0,-94,15,15,'#ffdf91');oval(c,0,-48,63,11,'#ffeac7')
  }
  c.fillStyle='#f6ddb2';c.fill(new Path2D('M-61 77L0 89L61 77V146L0 158L-61 146Z'))
  line(c,'M0 89V155','#9d6741',2)
  for(const dx of [-55,10])for(let i=0;i<5;i++)c.fillRect(dx,96+i*7,43,2)
  for(const s of [-1,1])oval(c,s*60,114,17,20,fur)
  c.restore()
}
function herd(c:C,t:number,sky:boolean){
  if(!sky)t=Math.floor(t*12)/12
  for(let i=0;i<3;i++){
    const x=t*(sky?148:175)%1940-130-i*151
    const beat=t*10-i
    c.save();c.translate(x,sky?142+54*Math.sin(x*.005):591)
    if(!sky)oval(c,0,48,55,6,'#524a6740')
    c.translate(0,-12*Math.abs(Math.sin(beat)))
    c.scale(sky?.64:1,sky?.64:1)
    const coat=sky?'#241e2d':['#935932','#ba7442','#784629'][i]
    for(const leg of [-1,1])for(const side of [-1,1]){
      c.save();c.translate(leg*25,4);c.rotate(.67*side*Math.sin(beat+leg))
      line(c,'M0 0L-4 20L3 40',coat,8);oval(c,4,41,6,4,'#241827');c.restore()
    }
    oval(c,0,0,43,22,coat);oval(c,-39,-9,8,6,'#ffefd2')
    line(c,'M25 0L40 -31',coat,22)
    line(c,'M39 -40L23 -61L26 -74M29 -53L14 -58M40 -41L44 -68M43 -58L52 -65','#493531',4)
    oval(c,46,-33,21,14,coat);oval(c,55,-29,13,8,'#e7bb85');oval(c,67,-32,6,5,'#221822')
    oval(c,48,-38,4,5,'#20141a');oval(c,49,-40,1.5,1.5,'white')
    line(c,'M25 -25L45 -15','#b72533',6);oval(c,43,-11,5,5,'#ffd04c')
    c.restore()
  }
}
function sled(c:C,t:number,street:boolean){
  const x=t*208%1810-190
  c.save();c.translate(x,street?562+x*.107:638+8*Math.cos(t*4))
  c.rotate(street?.105:.025*Math.sin(t*4))
  oval(c,0,18,107,8,'#27142345')
  line(c,'M-91 13H79Q116 13 108 -10M-66 13V-7M58 13V-7','#ffca53',6)
  for(let i=0;i<5;i++){
    c.save();c.translate((i%3-1)*48+(i>2?23:0),-8-Math.floor(i/3)*45)
    c.rotate(.055*Math.sin(t*5+i))
    c.fillStyle=['#18694d','#c13046','#194386','#a12c3c','#348955'][i];c.fillRect(-23,-46,46,46)
    c.fillStyle='#ffdb7b';c.fillRect(-4,-46,8,46);c.fillRect(-23,-32,46,7)
    for(const s of [-1,1])oval(c,8*s,-48,8,4,'#f3bd51')
    c.restore()
  }
  c.fillStyle='#a31a30';c.fill(new Path2D('M-102 -48Q-69 -9 96 -24L80 0H-74Z'))
  c.restore()
}
export function action(c:C,scene:string,t:number){
  c.save();c.lineCap='round';c.lineJoin='round'
  if(scene==='tower')chopper(c,t)
  if(scene==='carol'||scene==='office'){puppet(c,t,false);puppet(c,t,true)}
  if(['felt','lights','village','sleigh','london'].includes(scene))herd(c,t,scene!=='felt')
  if(['curl','mansion','train'].includes(scene))sled(c,t,scene==='curl')
  if(scene==='airport'){
    c.clip(new Path2D('M230 0H1020V380H230Z'))
    c.translate(t*117%1250-20,310-(t*117%1250)*.19)
    c.rotate(-.19);c.fillStyle='#2a3f58'
    c.fill(new Path2D('M-79 0L-99 -27H-80L-52 -5H-20L-52 -44H-33L17 -5H68Q104 0 68 6H17L-33 42H-52L-20 6H-56Z'))
    oval(c,76,1,4,3,'#fff6bd')
  }
  c.restore()
}

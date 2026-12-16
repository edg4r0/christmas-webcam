import type {Expression} from '../vision'
type C=CanvasRenderingContext2D
const red='#c62440',gold='#ffd661',green='#097659',cream='#fff6df',ink='#352337'
function shape(c:C,x:number,y:number,w:number,h:number,color:string,angle=0){
  c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2)
  c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=1.4;c.stroke()
}
function cap(c:C,id:string){
  const oval=(x:number,y:number,w:number,h:number,color:string,a=0)=>shape(c,x,y,w,h,color,a)
  if(id==='wreath'||id==='lights'){
    for(let i=0;i<19;i++){
      const x=(i-9)*3.8,y=x*x*.011-6
      if(id==='wreath')oval(x,y,7,4,i%2?green:'#419550',x<0?-.6:.6)
      else oval(x,y,4,2,green)
      if(i%3===0)oval(x,y+4,3,id==='lights'?6:3,id==='lights'?[red,gold,'#72d4ff'][i/3%3]:red)
    }
  }else if(id==='parcel'){
    c.fillStyle=red;c.fillRect(-32,-22,64,25)
    c.fillStyle=gold;c.fillRect(-5,-22,10,25);c.fillRect(-34,-21,68,5)
    for(const s of [-1,1])oval(11*s,-29,13,6,gold,-s*.5)
    oval(0,-24,6,6,gold)
  }else if(id==='candles'){
    for(let i=-2;i<=2;i++){
      const y=-24+Math.abs(i)*5
      c.fillStyle=cream;c.fillRect(i*12-4,y,8,26)
      oval(i*12,y-6,3,6,gold)
    }
    oval(0,0,35,6,green)
  }else if(id==='bells'){
    for(const s of [-1,1]){
      oval(s*14,-13,13,15,gold,s*.25);oval(s*16,3,4,4,'#b96d11')
      oval(s*16,-2,16,4,gold,s*.2);oval(s*10,-30,12,6,red,-s*.35)
    }
    oval(0,-27,6,6,red)
  }else{
    oval(0,-12,32,23,red)
    oval(0,-36,9,9,cream)
    for(let i=-3;i<=3;i++)oval(i*8,-16,3,4,i%2?cream:gold)
    oval(0,1,36,8,green)
  }
}
const colors={polar:cream,fox:'#ef7736',penguin:'#25374c',mouse:'#a398aa',owl:'#c79259',pup:'#bb6841'}
type Animal=keyof typeof colors
function animal(c:C,id:Animal,e:Expression|null=null){
  const fur=colors[id],bird=id==='penguin'||id==='owl'
  const oval=(x:number,y:number,w:number,h:number,color:string,a=0)=>shape(c,x,y,w,h,color,a)
  for(const s of [-1,1]){
    if(!bird){
      const long=id==='pup',r=id==='mouse'?17:11
      oval(s*27,long?-4:-26,r,long?25:14,fur,s*.35)
      oval(s*27,long?-4:-26,r*.6,long?18:8,'#efab9a',s*.35)
    }
  }
  oval(0,0,34,36,fur)
  for(const s of [-1,1]){
    oval(s*13,-3,15,17,cream)
    const blink=(s<0?e?.blinkL:e?.blinkR)??0
    const x=s*13+(e?.gazeX??0)*4,y=-5+(e?.gazeY??0)*3
    oval(x,y,5,Math.max(.6,7*(1-blink)),ink)
    if(blink<.5)oval(x-1,y-3,1,1,'white')
    oval(s*21,8,5,3,'#ef9795')
  }
  oval(0,18,8*(e?.lipWidth??1),2+(e?.jaw??0)*8,ink)
  if(!bird)for(const s of [-1,1])oval(s*6,12,8,6,cream)
  oval(0,8,7,5,bird?gold:id==='mouse'?'#f17f91':ink)
  c.save();c.translate(4,-32);c.rotate(.16);c.scale(.72,.64)
  cap(c,id==='owl'?'wreath':id==='fox'?'bells':id==='mouse'?'lights':'beanie')
  c.restore()
}
const hat=(id:string)=>(c:C)=>{c.save();c.translate(0,16);cap(c,id);c.restore()}
const pet=(id:Animal)=>(c:C)=>{c.save();c.translate(0,9);c.scale(.76,.76);animal(c,id);c.restore()}
export const winterIcons={
  wreath:hat('wreath'),lights:hat('lights'),parcel:hat('parcel'),candles:hat('candles'),bells:hat('bells'),beanie:hat('beanie'),
  polar:pet('polar'),fox:pet('fox'),penguin:pet('penguin'),mouse:pet('mouse'),owl:pet('owl'),pup:pet('pup'),
}
export function winterFace(id:string){return Object.hasOwn(colors,id)}
export function winterLook(c:C,id:string,e:Expression|null){
  if(winterFace(id))animal(c,id as Animal,e)
  else cap(c,id)
}

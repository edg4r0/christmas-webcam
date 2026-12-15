import { button, byId, chime } from './ui'
import type { Face, Point } from './vision'

export const reactions = [
  ['revoke', 'Revoke', '#fff0df'], ['jit','JIT Santa','#ffebef'],
  ['grant','Granted','#dcfaee'], ['deny','Denied','#ffe6e3'],
  ['least','Least privilege','#eaf0ff'], ['admin','Super admin','#fff3cb'],
] as const
export type Reaction = typeof reactions[number][0]
type C = CanvasRenderingContext2D
const requests = [
  ['Santa Claus','Production access • 24 hours'],
  ['The Grinch','DELETE CHRISTMAS'],
  ['Rudolph','Datadog • nose monitoring'],
  ['Buddy the Elf','Unlimited syrup privileges'],
  ['Finance','Holiday bonus denied'],
  ['Security','Excessive cheer detected'],
  ['Your manager','Review overdue by 347 days'],
  ['Everyone','Friday off • permanent'],
]
const labels = {
  revoke:'Emergency revocation', jit:'JIT Santa', grant:'Access granted',
  deny:'Access denied', least:'Least privilege', admin:'Super admin',
}
const scenes = {
  review:'Review apocalypse', baton:'Baton mode', demo:'Demo gods',
  sales:'Sales engineering', audit:'SOC 2 Santa',
}
type Scene = keyof typeof scenes

function rect(c:C,x:number,y:number,w:number,h:number,color:string,r=18) {
  c.fillStyle=color
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fill()
}
function text(c:C, value:string,x:number,y:number,size:number,color='white',max=1100) {
  c.font='950 '+size+'px Nunito,sans-serif'
  c.fillStyle=color
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(value,x,y,max)
}
function card(c:C,i:number,x:number,y:number) {
  const [who,what]=requests[i%requests.length]
  rect(c,x,y,363,91,'#fffffff5')
  rect(c,x+14,y+19,54,54,'#5944e7',16)
  text(c,'C1',x+41,y+47,24)
  c.textAlign='left'
  c.fillStyle='#251747'
  c.font='950 24px Nunito'
  c.fillText(who,x+82,y+33,265)
  c.font='800 19px Nunito'
  c.fillStyle='#574d73'
  c.fillText(what,x+82,y+63,265)
}
function crown(c:C,face:Face) {
  const a=face.leftEye,b=face.rightEye
  const scale=Math.hypot(a.x-b.x,a.y-b.y)/110
  c.save()
  c.translate(face.forehead.x,face.forehead.y)
  c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  c.scale(scale,scale)
  c.shadowColor='#ffbf29'
  c.shadowBlur=20
  const shape=new Path2D('M-90 10L-118 -90L-49 -53L0 -127L49 -53L118 -90L90 10Z')
  c.fillStyle='#ffce48'
  c.fill(shape)
  c.strokeStyle='#834313'
  c.lineWidth=6
  c.stroke(shape)
  rect(c,-96,-12,192,30,'#ffe791')
  for(const x of [-60,0,60]) rect(c,x-9,-8,18,20,x?'#9b37ec':'#ed3354')
  c.restore()
  c.save()
  c.shadowBlur=22
  c.shadowColor='#ffbd27'
  for(const eye of [a,b]){
    const r=Math.max(5,scale*22)
    const light=c.createRadialGradient(eye.x,eye.y,0,eye.x,eye.y,r)
    light.addColorStop(0,'white')
    light.addColorStop(.38,'#fff369')
    light.addColorStop(1,'#ff770000')
    c.fillStyle=light
    c.fillRect(eye.x-r,eye.y-r,2*r,2*r)
  }
  c.restore()
}

export class Chaos {
  active=false
  muted=false
  reaction:Reaction|null=null
  scene:Scene|null=null
  hand:Point|null=null
  private start=0
  private sceneStart=0
  private lastDecision=0
  private decision=''
  private ticket=0
  private clearSelection=()=>{}
  private reduced=matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(){
    for(const [key,label] of Object.entries(scenes)){
      const item=document.createElement('button')
      item.textContent=label
      item.id='mode-'+key
      item.ariaPressed='false'
      item.onclick=()=>{
        this.restore()
        const next=this.scene===key?null:key as Scene
        this.clearSelection()
        this.scene=next
        this.sceneStart=performance.now()
        this.decision=''
        this.lastDecision=0
        if(next==='audit'){ this.reaction='jit'; this.start=this.sceneStart }
        if(next) chime(next==='demo'?7:4)
        this.sync()
      }
      byId('modes').append(item)
    }
    button('cheer').onclick=()=>{
      const revoked=!this.muted
      this.clearSelection()
      this.muted=revoked
      this.sync()
      if(!revoked)chime(2)
    }
  }
  private restore(){ this.muted=false }
  private sync(){
    document.body.classList.toggle('no-cheer',this.muted)
    button('cheer').textContent=this.muted?'Restore holiday cheer':'Revoke all holiday cheer'
    button('cheer').ariaPressed=String(this.muted)
    for(const key in scenes)button('mode-'+key).ariaPressed=String(this.scene===key)
  }
  enable(enabled:boolean,clear:()=>void){
    this.active=enabled
    this.clearSelection=clear
    document.body.classList.toggle('chaos',enabled)
    byId('chaos-controls').hidden=!enabled
    this.trigger(null)
  }
  trigger(which:Reaction|null){
    this.restore()
    this.scene=null
    this.reaction=which
    this.start=performance.now()
    this.sync()
  }
  get santa(){return this.reaction==='jit'}
  get tiny(){return this.reaction==='least'}
  update(ms:number){
    if(this.santa && ms-this.start>=30000){
      if(this.scene==='audit')this.reaction=null
      else this.clearSelection()
    }
  }
  // Paint the review queue before compositing the person.
  background(c:C,ms:number){
    if(this.scene!=='review')return
    const t=this.reduced?0:(ms-this.sceneStart)/1000
    for(let i=0;i<28;i++){
      const x=(i%4)*335-48
      const y=((Math.floor(i/4)*124+t*105+i%4*39)%868)-100
      card(c,(i+Math.floor(t/3))%8,x,y)
    }
  }
  overlay(c:C,ms:number,face:Face|null,mirror:boolean,snow:boolean,live:boolean){
    c.save()
    this.paint(c,ms,face,mirror,snow,live)
    c.restore()
  }
  private paint(c:C,ms:number,face:Face|null,mirror:boolean,snow:boolean,live:boolean){
    if(this.muted){
      c.globalCompositeOperation='saturation'
      c.fillStyle='#888'
      c.fillRect(0,0,1280,720)
      c.globalCompositeOperation='source-over'
      rect(c,226,519,828,81,'#131724ef')
      text(c,'Christmas has been successfully deprovisioned.',640,560,32)
      return
    }
    const elapsed=(ms-this.start)/1000
    const t=this.reduced?0:ms/1000
    const r=this.reaction
    const index=Math.floor(ms/5800)
    const age=(ms-this.sceneStart)/1000
    if(snow){
      for(let i=0;i<26;i++){
        const x=(i*193)%1280, y=(i*157+t*(35+i))%770-25
        c.save()
        c.translate(x,y)
        c.rotate(.5*Math.sin(i+t))
        c.lineWidth=3
        c.strokeStyle='#ffffffa8'
        c.stroke(new Path2D([
          'M-10 0L-3 7L10 -8',
          'M-6 -1V-5A6 6 0 0 1 6 -5V-1M-9 -1H9V11H-9Z',
          'M-5 1A6 6 0 1 1 -4 1L-4 12H2M-4 7H0',
        ][i%3]))
        c.restore()
      }
    }
    if(r==='admin' && face){
      c.save()
      if(mirror)c.setTransform(-1,0,0,1,1280,0)
      crown(c,face)
      c.restore()
    }
    if(r==='grant'||r==='admin'){
      for(let i=0;i<95;i++){
        c.save()
        c.translate(i*131%1280,(i*87+t*(110+i))%760-20)
        c.rotate(i+t*2)
        rect(c,-5,-10,10,20,['#46ffb3','#ffd754','#bb8dff','#ff8fab'][i%4],2)
        c.restore()
      }
    }
    if(r==='deny'||r==='revoke'){
      const pulse=this.reduced?.26:.23+.1*Math.sin(elapsed*4)
      c.strokeStyle='rgba(255,30,60,'+pulse+')'
      c.lineWidth=62
      c.strokeRect(0,0,1280,720)
      if(r==='revoke'){
        for(let i=0;i<24;i++){
          const p=(i/24+(this.reduced?0:elapsed/3))%1
          c.globalAlpha=(1-p)*.46
          const x=640+Math.cos(i*7)*(180+400*p),y=620-p*480
          const fog=c.createRadialGradient(x,y,0,x,y,100)
          fog.addColorStop(0,'white')
          fog.addColorStop(1,'#a7acf300')
          c.fillStyle=fog
          c.fillRect(x-100,y-100,200,200)
          if(i%4===0)text(c,'− '+['ADMIN','WRITE','READ'][i%3],x,y,25)
        }
        c.globalAlpha=1
      }
    }
    if(this.scene==='demo'){
      const beam=c.createLinearGradient(0,0,0,720)
      beam.addColorStop(0,'#ffec80cd')
      beam.addColorStop(1,'#ffbf1311')
      c.fillStyle=beam
      c.fill(new Path2D('M535 0H745L1190 720H90Z'))
    }
    if(this.scene==='sales'){
      for(let i=0;i<6;i++){
        const x=i%2?1000:24,y=118+Math.floor(i/2)*144
        rect(c,x,y,256,122,'#22164be8')
        text(c,['SAML','SCIM','Tickets','Connectors','Demos','Synergy'][i],x+128,y+26,21)
        for(let j=0;j<10;j++){
          const h=15+48*Math.abs(Math.sin(j*11+i+t))
          rect(c,x+15+j*23,y+108-h,17,h,'#76fbc4',4)
        }
      }
    }
    let banner=''
    if(this.scene==='baton'){
      const x=this.hand?1280*(mirror?1-this.hand.x:this.hand.x):640
      const y=this.hand?720*this.hand.y:440
      const dir=x<640?-1:1
      if(this.hand && Math.abs(x-640)>275 && ms-this.lastDecision>1600 && !this.decision){
        this.decision=dir<0?'APPROVED':'DENIED'
        this.lastDecision=ms
        chime(dir<0?2:6)
      }
      if(this.decision && Math.abs(x-640)<190 && ms-this.lastDecision>600){
        this.ticket++
        this.decision=''
      }
      card(c,this.ticket,458,108)
      for(const side of [-1,1]){
        const left=side<0?18:1002
        rect(c,left,318,260,67,side<0?'#066443':'#b72143')
        text(c,side<0?'✓ APPROVE':'✕ DENY',left+130,351,29)
      }
      c.save()
      c.shadowColor='#b89eff'
      c.shadowBlur=22
      c.strokeStyle='white'
      c.lineWidth=11
      c.lineCap='round'
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(x+dir*62,y-157)
      c.stroke()
      c.restore()
      banner=this.decision?this.decision+' • Return to center':this.hand?'Wave left or right':'Show your hand to conduct'
    } else if(this.scene==='review'){
      banner='Review deadline • '+Math.max(0,30-Math.floor(age))+'s • 347 overdue'
      if(age>=30)banner='Deadline missed. See you next quarter!'
    } else if(this.scene==='demo') banner='The connector worked on the first try.'
    else if(this.scene==='sales') banner='Yes, we can do that.'
    else if(this.scene==='audit') banner='Checked twice. Auditor wants more evidence.'
    else if(r) banner=labels[r]+(r==='jit'?' • '+Math.ceil(30-elapsed)+'s':r==='admin'?' • 9,999 permissions':r==='least'?' • 1 pixel requested':'')
    const score=r==='admin'?1:r==='deny'?100:r==='grant'?42:87
    rect(c,432,18,416,57,'#241852ed')
    text(c,'C1   •   Holiday posture   '+score+'/100',640,47,25,'#efeaff')
    if(!this.scene || this.scene==='audit'){
      card(c,index,live?887:26,live?105:Math.round(720*.66))

    }
    if(banner){
      const alert=r==='deny'||r==='revoke'
      c.save()
      c.translate(live?640:836,live?604:589)
      if(r==='grant'||r==='deny')c.rotate(-.055)
      const w=live?810:735
      rect(c,-w/2,-43,w,86,alert?'#a91035f5':r==='grant'?'#006d4af7':'#312063f5')
      c.strokeStyle='#ffffffbc'
      c.lineWidth=2
      c.strokeRect(-w/2+9,-34,w-18,68)
      text(c,banner.toUpperCase(),0,1,34,'white',w-50)
      c.restore()
    }
  }
}

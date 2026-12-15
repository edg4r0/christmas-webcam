import { PoseFilter } from './vision/stabilize'
import { Reactions, globe, evergreen } from './reactions'
import { Party, dress } from './party'
import { scenery } from './scenery'
import { Verdict } from './vision/players'
import { drawGuest, type Guest } from './effects/guest'
import { drawCostume, type CostumeId } from './effects'
import type { Face, Tracking, Shoulders } from './vision'

const width = 1280
const height = 720

function layer() {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}

function cover(ctx: CanvasRenderingContext2D, image: HTMLImageElement | HTMLVideoElement) {
  const w = image instanceof HTMLVideoElement ? image.videoWidth : image.naturalWidth
  const h = image instanceof HTMLVideoElement ? image.videoHeight : image.naturalHeight
  if (!w || !h) return
  const scale = Math.max(width / w, height / h)
  ctx.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale)
}

function toPixels(face: Face): Face {
  const projected = { ...face }
  for (const key of Object.keys(projected) as (keyof Face)[]) {
    projected[key] = { x: face[key].x * width, y: face[key].y * height }
  }
  return projected
}

const flakes = Array.from({ length: 112 }, () => ({
  x: Math.random() * width, y: Math.random() * height,
  r: .8 + Math.random() ** 2 * 3.5, alpha: .36 + Math.random() * .58,
}))

export class Studio {
  private readonly output: CanvasRenderingContext2D
  private readonly mask = layer()
  private readonly subject = layer()
  readonly source = layer()
  hatHeight = 0
  maskFit = 0
  readonly party=new Party()
  private effects=new Reactions()
  private smoothing=new PoseFilter()
  private coats=layer()
  private poses=new Map<number,Shoulders>()
  private shoulders:Tracking['shoulders']=[]
  private players: Tracking['players'] = []
  private verdicts = new Map<number,Verdict>()
  private status = document.getElementById('players')!
  private judgeButton = document.getElementById('judge') as HTMLButtonElement
  private clearButton = document.getElementById('clear-verdict')!

  resetGame(){
    this.verdicts.clear()
    this.clearButton.hidden=true
    this.judgeButton.disabled = !this.players.length
  }

  judge(){
    for(const p of this.players){
      const verdict=new Verdict()
      verdict.play(performance.now())
      this.verdicts.set(p.id,verdict)
      this.clearButton.hidden=false
    }
    this.sparkle()
  }

  private badges(c:CanvasRenderingContext2D){
    const drawn:{x:number,y:number}[]=[]
    for(const {face,id} of this.players){
      const result=this.verdicts.get(id)
      if(!result?.label)continue
      const x=Math.max(112,Math.min(width-112,this.mirror?width-face.nose.x:face.nose.x))
      const h=Math.hypot(face.forehead.x-face.chin.x,face.forehead.y-face.chin.y)
      let y=Math.min(height-36,face.chin.y+h*.55)
      while(drawn.some(p=>Math.abs(x-p.x)<220&&Math.abs(y-p.y)<60))y-=62
      y=Math.max(35,y)
      drawn.push({x,y})
      c.save()
      c.translate(x,y)
      c.beginPath()
      c.roundRect(-105,-26,210,52,22)
      c.fillStyle=result.label==='IMPISH'?'#9d142b':'#07563d'
      c.fill()
      c.strokeStyle='#ffdc8b'
      c.lineWidth=3
      c.stroke()
      c.fillStyle='#fff8df'
      c.font='900 24px Nunito, sans-serif'
      c.textAlign='center'
      c.fillText(result.label,0,9)
      c.restore()
    }
  }
  private hasMatte = false
  private scene: HTMLImageElement | HTMLVideoElement | null
  private poster: HTMLImageElement
  private sceneLayer = layer()
  private cachedScene?: string
  private flareStart = -Infinity
  filter: CostumeId | Guest | null = null
  mirror = true
  snow = !matchMedia('(prefers-reduced-motion: reduce)').matches
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(canvas: HTMLCanvasElement, poster: HTMLImageElement) {
    this.output = canvas.getContext('2d', { alpha: false })!
    this.scene = this.poster = poster
  }

  get segment() { return Boolean(this.scene) }

  setScene(image: HTMLImageElement | HTMLVideoElement | null) {
    if(this.scene instanceof HTMLVideoElement && this.scene!==image)this.scene.pause()
    this.scene = image
    if (!image) this.hasMatte = false
    this.sparkle()
  }

  track(data: Tracking | null) {
    this.players=(data?.players??[]).map(p=>({...p,face:toPixels(p.face)}))
      .sort((a,b)=>Math.abs(a.face.chin.y-a.face.forehead.y)-Math.abs(b.face.chin.y-b.face.forehead.y))
    this.shoulders=data?.shoulders??[]
    this.party.update(this.players,this.mirror,performance.now())
    const count=this.players.length
    const text=count ? count+' of 3 faces · '+(this.party.individual?'individual looks':'shared filter') : 'Up to 3 faces · one shared filter'
    if(this.status.textContent!==text)this.status.textContent=text
    const judging=!this.party.inGame && (this.filter==='belsnickel' ||
      this.players.some(p=>this.party.look(p.id,this.filter)==='belsnickel'))
    document.getElementById('judgement')!.hidden=!judging
    this.judgeButton.disabled=!count||!judging
    const now=performance.now()
    const poses=[...this.shoulders]
    this.poses.clear()
    if(!data)this.smoothing.clear()
    this.smoothing.prune(now)
    if(!this.party.reactions||this.party.inGame||!data)this.effects.clear()
    for(const player of this.players){
      const {face,id}=player
      const distance=(p:Shoulders)=>Math.hypot(p.nose.x*width-face.nose.x,p.nose.y*height-face.nose.y)
      poses.sort((a,b)=>distance(a)-distance(b))
      const pose=poses.length&&distance(poses[0])<Math.hypot(face.chin.x-face.forehead.x,face.chin.y-face.forehead.y)*.65?poses.shift():undefined
      const smooth=this.smoothing.update(id,face,pose,now)
      if(smooth)this.poses.set(id,smooth)
      if(this.party.reactions&&!this.party.inGame)this.effects.update(player,pose,now,data?.hands)
    }
    for(const [id,v] of this.verdicts)if(!data||(!this.players.some(p=>p.id===id)&&v.until<now))this.verdicts.delete(id)
    if(judging)for(const p of this.players){
      const v=this.verdicts.get(p.id)??new Verdict()
      v.update(p.expression.brow,now)
      this.verdicts.set(p.id,v)
      if(v.label)this.clearButton.hidden=false
    }
    const mask = data?.mask
    this.hasMatte = !!mask
    if (mask) {
      if (this.mask.canvas.width !== mask.width) this.mask.canvas.width = mask.width
      if (this.mask.canvas.height !== mask.height) this.mask.canvas.height = mask.height
      this.mask.putImageData(mask, 0, 0)
    }
  }

  capture(video: HTMLVideoElement) { cover(this.source, video) }

  clear() {
    this.party.reset()
    this.track(null)
    for (const layer of [this.source, this.subject, this.mask]) {
      layer.clearRect(0, 0, layer.canvas.width, layer.canvas.height)
    }
    this.paint(false, performance.now())
  }

  sparkle() {
    if (!this.reducedMotion) this.flareStart = performance.now()
  }

  paint(live: boolean, ms: number) {
    const c = this.output
    const time = ms / 1000
    const backdrop = live ? this.scene : this.scene ?? this.poster
    if(backdrop instanceof HTMLVideoElement){
      c.fillStyle='#14385b'
      c.fillRect(0,0,width,height)
      if(backdrop.readyState>=2)cover(c,backdrop)
    } else if (backdrop?.naturalWidth) {
      if (this.cachedScene !== backdrop.src) {
        this.sceneLayer.fillStyle = '#112940'
        this.sceneLayer.fillRect(0, 0, width, height)
        cover(this.sceneLayer, backdrop)
        this.cachedScene = backdrop.src
      }
      c.drawImage(this.sceneLayer.canvas, 0, 0)
      if(this.party.motion)scenery(c,backdrop.parentElement?.dataset.scene,time)
    } else {
      c.fillStyle = '#14385b'
      c.fillRect(0, 0, width, height)
    }
    // Never expose the unmasked room while waiting for a replacement background.
    if (live && (!backdrop || this.hasMatte)) {
      let person = this.source
      if (backdrop) {
        person = this.subject
        person.drawImage(this.source.canvas, 0, 0)
        person.globalCompositeOperation = 'destination-in'
        person.drawImage(this.mask.canvas, 0, 0, width, height)
        person.globalCompositeOperation = 'source-over'
      }
      c.save()
      if (this.mirror) c.setTransform(-1, 0, 0, 1, width, 0)
      c.drawImage(person.canvas, 0, 0)
      if(this.party.coats||this.party.tree){
        const layer=this.coats
        layer.clearRect(0,0,width,height)
        for(const {face,id} of this.players){
          if(this.party.coats)dress(layer,face,this.party.look(id,this.filter),this.poses.get(id),this.party.knit)
          if(this.party.tree)evergreen(layer,face,this.party.motion?time:0)
        }
        // Cut out every live face after all bodies, including other people's sleeves.
        layer.save()
        layer.globalCompositeOperation='destination-out'
        for(const {face:f} of this.players){
          const h=Math.hypot(f.chin.x-f.forehead.x,f.chin.y-f.forehead.y)
          const w=Math.hypot(f.leftTemple.x-f.rightTemple.x,f.leftTemple.y-f.rightTemple.y)
          layer.beginPath()
          layer.ellipse((f.forehead.x+f.chin.x)/2,(f.forehead.y+f.chin.y)/2,
            Math.max(.44*h,.56*w),.56*h,Math.atan2(f.rightEye.y-f.leftEye.y,f.rightEye.x-f.leftEye.x),0,Math.PI*2)
          layer.fill()
        }
        layer.restore()
        c.drawImage(layer.canvas,0,0)
      }
      for(const {face,expression,id} of this.players) {
        const look=this.effects.surprise(id,ms)??this.party.look(id,this.filter)
        if (typeof look === 'string') drawCostume(c, look, face, this.reducedMotion ? 0 : time, expression, this.hatHeight, this.maskFit)
        else if(look) drawGuest(c, look, face)
      }
      if(this.party.reactions)this.effects.draw(c,ms,this.party.motion)
      c.restore()
      if(!this.party.inGame&&!document.getElementById('judgement')!.hidden)this.badges(c)
    }
    if (this.snow) {
      c.fillStyle = '#fff'
      for (const f of flakes) {
        const x = f.x + Math.sin(time * .85 + f.y) * 16
        const y = (f.y + time * (14 + f.r * 14)) % (height + 12) - 6
        c.beginPath()
        c.arc(x, y, f.r, 0, Math.PI * 2)
        c.globalAlpha = f.alpha
        c.fill()
      }
      c.globalAlpha = 1
    }
    if(this.party.globe)globe(c,time,this.party.motion)
    if(live)this.party.overlay(c,ms)
    const p = (ms - this.flareStart) / 800
    if (p >= 0 && p < 1) {
      c.fillStyle = '#ffe199'
      for (let i = 0; i < 26; i++) {
        const angle = i * 2.4, radius = (90 + (i % 5) * 35) * (1 + p * 2)
        c.save()
        c.translate(width / 2 + 1.4 * radius * Math.cos(angle), height / 2 + radius * Math.sin(angle))
        c.scale(1 - p, 1 - p)
        c.rotate(i + p)
        c.fill(new Path2D('M0 -16 Q2 -2 11 0 Q2 2 0 16 Q-2 2 -11 0 Q-2 -2 0 -16'))
        c.restore()
      }
    }
  }
}

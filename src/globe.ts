type C=CanvasRenderingContext2D
export function globe(c:C,time:number,motion:boolean,snow:number){
  c.save()
  c.translate(640,339)
  const outline=new Path2D()
  outline.ellipse(0,0,614,333,0,0,Math.PI*2)
  const glass=c.createRadialGradient(0,0,.62,0,0,1)
  glass.addColorStop(0,'#dcffff00');glass.addColorStop(.91,'#efffff35');glass.addColorStop(1,'#f1ffffbd')
  c.save();c.scale(614,333);c.fillStyle=glass;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore()
  c.strokeStyle='#defbffcc';c.lineWidth=6;c.stroke(outline)
  c.beginPath();c.ellipse(0,0,589,310,0,3.7,4.24);c.strokeStyle='#ffffffa8';c.lineWidth=11;c.stroke()
  c.clip(outline);c.fillStyle='#fff'
  for(let i=0;i<2*snow;i++){
    c.beginPath();c.arc((i*317)%1220-610+Math.sin((motion?time:0)+i)*18,(i*129+(motion?time*80:0))%700-350,1+i%4,0,7);c.fill()
  }
  c.restore()
  c.save()
  const base=c.createLinearGradient(400,650,880,650)
  base.addColorStop(0,'#551620');base.addColorStop(.5,'#bc3440');base.addColorStop(1,'#551620')
  c.fillStyle=base;c.strokeStyle='#ffdc94';c.lineWidth=4
  c.beginPath();c.roundRect(381,643,518,64,22);c.fill();c.stroke()
  c.font='900 30px Nunito, sans-serif';c.fillStyle='#fff0bd';c.textAlign='center';c.fillText('Merry Christmas',640,685)
  c.restore()
}

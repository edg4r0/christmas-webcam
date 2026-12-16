import { button, byId } from './ui'
import { download } from './local-images'

function save(blob:Blob,ext:string){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='JollyCam-'+Date.now()+'.'+ext
  a.click()
  window.setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

// Two crossfaded variable delay lines pitch-shift speech without changing clip length.
function voiceTrack(ctx:AudioContext,mic:MediaStream,style:string){
  const source=ctx.createMediaStreamSource(mic)
  const out=ctx.createMediaStreamDestination()
  if(style==='radio'){
    const band=ctx.createBiquadFilter()
    band.type='bandpass'
    band.frequency.value=1450
    band.Q.value=1.1
    source.connect(band).connect(out)
  }else if(style==='robot'||style==='shiver'){
    const osc=ctx.createOscillator(),depth=ctx.createGain(),gain=ctx.createGain()
    osc.frequency.value=style==='robot'?68:8
    gain.gain.value=style==='robot'?.18:.65
    depth.gain.value=style==='robot'?.8:.35
    osc.connect(depth).connect(gain.gain)
    source.connect(gain).connect(out)
    osc.start()
  }else if(style==='ghost'){
    const delay=ctx.createDelay(), feedback=ctx.createGain()
    delay.delayTime.value=.18;feedback.gain.value=.46
    source.connect(out);source.connect(delay).connect(feedback).connect(out)
    feedback.connect(delay)
  }else if(style==='natural')source.connect(out)
  else for(const offset of [0,.5]){
    const delay=ctx.createDelay(.2),gain=ctx.createGain()
    delay.delayTime.value=0;gain.gain.value=0
    source.connect(delay).connect(gain).connect(out)
    for(const param of [delay.delayTime,gain.gain]){
      const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*.12),ctx.sampleRate)
      const wave=buffer.getChannelData(0)
      for(let i=0;i<wave.length;i++){
        const t=(i/wave.length+offset)%1
        wave[i]=param===delay.delayTime ? .006+(style==='mouse'?(1-t)*.078:style==='elf'?(1-t)*.047:t*(style==='yeti'?.049:.028)):Math.sin(Math.PI*t)**2
      }
      const loop=ctx.createBufferSource()
      loop.buffer=buffer;loop.loop=true;loop.connect(param);loop.start()
    }
  }
  return out.stream.getAudioTracks()[0]
}

function souvenir(canvas:HTMLCanvasElement,kind:string){
  const card=document.createElement('canvas')
  card.width=1280;card.height=1000
  const c=card.getContext('2d')!
  c.fillStyle='#092f2a';c.fillRect(0,0,1280,1000)
  c.drawImage(canvas,0,0)
  const pick=(list:string[])=>list[Math.floor(Math.random()*list.length)]
  const charge=pick(['Grand theft gingerbread','Sleigh parking in a loading zone','Unlicensed use of jingle bells','Hiding the good wrapping paper','Eating the evidence'])
  const [heading,line,stamp]=kind==='review'?['ELF PERFORMANCE REVIEW',pick(['Exceeds cocoa consumption targets','Outstanding work in ribbon curling','Needs supervision near glitter']),pick(['PROMOTED','MORE TRAINING','BONUS COOKIE'])]:
    kind==='mug'?['NORTH POLE MUGSHOT',charge,'CASE #'+Math.floor(10000+Math.random()*90000)]:
    kind==='list'?['NORTH POLE SURVEILLANCE',pick(['Refilled the office candy jar','Regifted a fruitcake','Let the reindeer sleep in']),pick(['NAUGHTY','NICE','ON WATCH'])]:
    ['BELSNICKEL’S TRIBUNAL',charge,pick(['IMPISH','ADMIRABLE'])]
  c.strokeStyle='#ffdc94';c.lineWidth=3;c.strokeRect(17,17,1246,966)
  c.textAlign='center';c.fillStyle='#ffdc94';c.font='900 30px Nunito,sans-serif';c.fillText(heading,640,782)
  c.font='900 46px Nunito,sans-serif';c.fillStyle='white';c.fillText(line,640,852,1180)
  c.fillStyle='#b32038';c.beginPath();c.roundRect(440,887,400,64,24);c.fill()
  c.fillStyle='#fff4dc';c.font='900 29px Nunito,sans-serif';c.fillText(stamp,640,930)
  download(card,'JollyCam-'+kind)
}

export function setupRecording(canvas:HTMLCanvasElement){
  const record=button('record'),gif=button('gif'),card=button('print-card')
  const voice=byId<HTMLSelectElement>('voice'),status=byId('record-status')
  const gifStatus=byId('gif-status')
  let ready=false,busy=false,token=0,timer=0
  let recorder:MediaRecorder|undefined,worker:Worker|undefined
  let stream:MediaStream|undefined,mic:MediaStream|undefined,ctx:AudioContext|undefined
  function refresh(){
    record.disabled=!ready||!!worker||typeof MediaRecorder==='undefined'||!canvas.captureStream
    card.disabled=!ready
    gif.disabled=!ready||busy
    voice.disabled=busy
    record.textContent=busy&&!worker?'Stop rec':'Record'
    byId('record-note').textContent=busy?(worker?'Making GIF…':'Recording · '+(voice.value==='silent'?'Mic off':'Mic enabled')):''
    record.ariaPressed=String(busy&&!worker)
  }
  function stop(){
    token++
    clearInterval(timer)
    if(recorder?.state==='recording')recorder.stop()
    recorder=undefined
    if(worker)gifStatus.textContent='GIF stopped.'
    else if(busy)status.textContent='Recording stopped.'
    worker?.terminate();worker=undefined
    for(const s of [mic,stream])s?.getTracks().forEach(t=>t.stop())
    mic=stream=undefined
    void ctx?.close();ctx=undefined
    busy=false
    refresh()
  }
  card.onclick=()=>souvenir(canvas,byId<HTMLSelectElement>('souvenir').value)
  record.onclick=async()=>{
    if(busy)return stop()
    busy=true;refresh()
    const current=++token
    try{
      if(voice.value!=='silent'){
        status.textContent='Waiting for microphone permission…'
        ctx=new AudioContext()
        await ctx.resume()
        if(token!==current)return
        const audio=await navigator.mediaDevices.getUserMedia({audio:true})
        if(token!==current){audio.getTracks().forEach(t=>t.stop());return}
        mic=audio
      }
      stream=canvas.captureStream(24)
      if(ctx&&mic)stream.addTrack(voiceTrack(ctx,mic,voice.value))
      const chunks:Blob[]=[]
      const video=new MediaRecorder(stream)
      recorder=video
      video.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)}
      video.onstop=()=>{
        if(recorder===video)stop()
        if(chunks.length){
          const mime=chunks[0].type||video.mimeType
          save(new Blob(chunks,{type:mime}),mime.includes('mp4')?'mp4':'webm')
          if(!busy)status.textContent='Video downloaded. Microphone off.'
        }
      }
      video.onerror=()=>{stop();status.textContent='Video recording failed. Try a shorter clip.'}
      video.start(1000)
      const start=performance.now()
      status.textContent='Recording…'
      timer=window.setInterval(()=>{
        const seconds=Math.floor((performance.now()-start)/1000)
        status.textContent='Recording '+seconds+' / 60 s · '+(mic?'Mic on':'Silent')
        if(seconds>=60)stop()
      },250)
    }catch{
      if(current===token){stop();status.textContent='Could not record. Check microphone permission or choose Mic off.'}
    }
  }
  gif.onclick=()=>{
    const sample=document.createElement('canvas')
    sample.width=480;sample.height=270
    const c=sample.getContext('2d',{willReadFrequently:true})!
    worker=new Worker(new URL('./gif-worker.ts',import.meta.url),{type:'module'})
    busy=true;refresh()
    worker.onmessage=event=>{save(new Blob([event.data],{type:'image/gif'}),'gif');stop();gifStatus.textContent='GIF downloaded.'}
    worker.onerror=()=>{stop();gifStatus.textContent='Could not encode this GIF.'}
    let i=0
    gifStatus.textContent='Capturing a silent GIF…'
    timer=window.setInterval(()=>{
      c.drawImage(canvas,0,0,480,270)
      const frame=c.getImageData(0,0,480,270)
      worker?.postMessage(frame,[frame.data.buffer])
      if(++i===24){clearInterval(timer);gifStatus.textContent='Finishing GIF…';worker?.postMessage(null)}
    },125)
  }
  return {stop,available(value:boolean){ready=value;if(!value)voice.value='silent';if(!value&&busy)stop();else refresh()}}
}

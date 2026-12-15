import { GIFEncoder,quantize,applyPalette } from 'gifenc'
const gif=GIFEncoder()
let count=0
self.onmessage=({data}:{data:ImageData|null})=>{
  if(!data){
    gif.finish()
    postMessage(gif.bytes())
    return
  }
  const palette=quantize(data.data,128)
  gif.writeFrame(applyPalette(data.data,palette),data.width,data.height,{palette,delay:count++%2?130:120,repeat:0})
}

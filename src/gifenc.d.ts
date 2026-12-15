declare module 'gifenc' {
  type Palette=number[][]
  export function quantize(pixels:Uint8ClampedArray,count:number):Palette
  export function applyPalette(pixels:Uint8ClampedArray,palette:Palette):Uint8Array
  export function GIFEncoder():{
    writeFrame(index:Uint8Array,w:number,h:number,options:{palette:Palette,delay:number,repeat:number}):void
    finish():void
    bytes():Uint8Array
  }
}

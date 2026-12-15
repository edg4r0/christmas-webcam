import { toast } from './ui'
export function download(canvas: HTMLCanvasElement, prefix: string) {
  canvas.toBlob(blob => {
    if (!blob) return toast('Photo unavailable. Try again.')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = prefix + '-' + new Date().toISOString().replaceAll(':','-') + '.png'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  })
}

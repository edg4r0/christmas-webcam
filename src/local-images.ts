import { toast } from './ui'

// Decode a single still locally. Cap the working resolution of user artwork
// so a full cast of high-resolution phone photos won't exhaust GPU memory.
export async function readPicture(file: File, limit: number) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 20e6) {
    throw new Error('Choose a JPEG, PNG or WebP image under 20 MB.')
  }
  const bitmap = await createImageBitmap(file)
  try {
    const factor = Math.min(1, limit / Math.max(bitmap.width, bitmap.height))
    const image = document.createElement('canvas')
    image.width = Math.max(1, Math.round(bitmap.width * factor))
    image.height = Math.max(1, Math.round(bitmap.height * factor))
    image.getContext('2d')!.drawImage(bitmap, 0, 0, image.width, image.height)
    return image
  } finally {
    bitmap.close()
  }
}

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

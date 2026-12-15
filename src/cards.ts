import { byId, button } from './ui'
import { drawCard, type MovieId } from './movie-card'
import { readPicture, download } from './local-images'

export function setupCards(output: HTMLCanvasElement, live: () => boolean, show: (page:string) => void) {
  const preview = byId<HTMLCanvasElement>('card')
  const ctx = preview.getContext('2d')!
  const snapshot = document.createElement('canvas')
  snapshot.width = output.width
  snapshot.height = output.height
  const photo = snapshot.getContext('2d')!
  const info = byId('card-info')
  const file = byId<HTMLInputElement>('card-file')
  const options = document.querySelectorAll<HTMLButtonElement>('[data-movie]')
  let id: MovieId = 'grinch'
  let revision = 0

  function render() {
    for (const option of options) option.ariaPressed = String(option.dataset.movie === id)
    drawCard(ctx, snapshot, id)
  }

  function capture() {
    revision++
    photo.drawImage(output, 0, 0)
    button('card-retake').hidden = !live()
    info.textContent = live()
      ? 'Snapshot captured. The card stays out of your live video.'
      : 'Use a photo from your device or start your camera for a selfie.'
    render()
  }

  for (const option of options) {
    option.onclick = () => {
      id = option.dataset.movie as MovieId
      render()
    }
  }
  button('movie').onclick = () => {
    show('movie-editor')
    capture()
    const current = revision
    document.fonts.ready.then(() => { if (current === revision) render() })
  }
  button('card-retake').onclick = () => {
    if (live()) capture()
    else info.textContent = 'Camera stopped. Use a photo or restart the camera.'
  }
  button('card-choose').onclick = () => file.click()
  file.onchange = async () => {
    const input = file.files?.[0]
    if (!input) return
    file.value = ''
    const current = ++revision
    try {
      const image = await readPicture(input, 2000)
      if (current !== revision) return
      const w = snapshot.width, h = snapshot.height
      const factor = Math.max(w / image.width, h / image.height)
      photo.fillStyle = '#f6ecd2'
      photo.fillRect(0,0,w,h)
      photo.drawImage(image, (w - image.width * factor)/2, (h - image.height * factor)/2,
        image.width * factor, image.height * factor)
      info.textContent = 'Your picture stays on your device.'
      render()
    } catch {
      if (current === revision) info.textContent = 'Choose a valid PNG, WebP or JPEG under 20 MB.'
    }
  }
  button('card-download').onclick = () => download(preview, 'JollyCam-' + id)
  byId('dialog').addEventListener('close', () => {
    revision++
    photo.clearRect(0, 0, snapshot.width, snapshot.height)
    ctx.clearRect(0, 0, preview.width, preview.height)
  })
}

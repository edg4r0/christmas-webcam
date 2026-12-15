// Only the optional Python server marks its own page. Hosted builds never
// probe local ports or open a socket to a separately running program.
function serverNonce() {
  if (location.origin !== 'http://127.0.0.1:8765') return
  return document.querySelector<HTMLMetaElement>('meta[name="jollycam-bridge"]')?.content
}

export async function hasBridge(): Promise<boolean> {
  return Boolean(serverNonce())
}

export class VirtualCamera {
  private cancel?: () => void
  private readonly onError: (message: string) => void

  constructor(onError: (message: string) => void) {
    this.onError = onError
  }

  stop() {
    this.cancel?.()
  }

  async start(canvas: HTMLCanvasElement): Promise<string> {
    const nonce = serverNonce()
    if (!nonce) throw new Error('Open JollyCam from the local Python server.')
    if (this.cancel) throw new Error('Virtual camera is already running.')
    if (canvas.width !== 1280 || canvas.height !== 720) {
      throw new Error('The virtual camera needs a 1280 × 720 canvas.')
    }

    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://' + location.host + '/bridge/feed')
      let ready = false
      let closed = false
      let nextFrame: number
      let timeout: number

      const finish = (message?: string) => {
        if (closed) return
        closed = true
        clearTimeout(nextFrame)
        clearTimeout(timeout)
        this.cancel = undefined
        ws.close()
        if (!ready) reject(message ? new Error(message) : new DOMException('Stopped', 'AbortError'))
        else if (message) this.onError(message)
      }
      this.cancel = () => finish()

      // Never queue frames. Acknowledging the last frame schedules the next.
      let due = 0
      const pump = () => {
        due = performance.now() + 1000 / 30
        timeout = window.setTimeout(() => finish('Virtual camera timed out.'), 10_000)
        try {
          canvas.toBlob(frame => {
            if (closed) return
            if (!frame || frame.type !== 'image/jpeg') {
              finish('Could not encode the virtual camera image.')
              return
            }
            ws.send(frame)
          }, 'image/jpeg', 0.9)
        } catch {
          finish('Could not read the virtual camera image.')
        }
      }

      timeout = window.setTimeout(() => finish('Virtual camera timed out.'), 10_000)
      ws.onclose = () => finish('Lost the connection to the local camera server.')
      ws.onmessage = ({ data }) => {
        if (closed) return
        clearTimeout(timeout)
        if (data === 'busy') return finish('Another JollyCam tab is using the virtual camera.')
        if (data === 'failed') {
          return finish('Check that a virtual camera is installed and available. See the terminal for details.')
        }
        if (!ready) {
          try {
            const reply = JSON.parse(data)
            if (reply.nonce === nonce && typeof reply.device === 'string') {
              ready = true
              resolve(reply.device)
              pump()
              return
            }
          } catch { /* Invalid server reply. Send no frames. */ }
          return finish('The local server changed. Reload JollyCam to reconnect.')
        }
        if (data !== 'ok') return finish('Unexpected camera server response.')
        nextFrame = window.setTimeout(pump, Math.max(0, due - performance.now()))
      }
    })
  }
}

import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import http from 'node:http'

// Install a fixed revision locally, so no requests to Google occur in the app.
const files = [
  ['pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
    '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a'],
  ['face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'],
  ['hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'],
  ['image_segmenter/selfie_segmenter_landscape/float16/1/selfie_segmenter_landscape.tflite',
    '490e9ea734313e0de10fa0cd9e3c6133e36ea4db2b7a49bde9ef019f72796b8e'],
]
const target = new URL('../public/models/', import.meta.url)
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
await mkdir(target, { recursive: true })
http.setGlobalProxyFromEnv?.()

for (const [path, digest] of files) {
  const name = path.split('/').at(-1)
  const file = new URL(name, target)
  try {
    if (sha256(await readFile(file)) === digest) continue
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  console.log('Downloading', name)
  const response = await fetch('https://storage.googleapis.com/mediapipe-models/' + path,
    { signal: AbortSignal.timeout(90_000) })
  if (!response.ok) throw new Error(name + ' download failed (HTTP ' + response.status + ')')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (sha256(bytes) !== digest) throw new Error(name + ' checksum mismatch')
  await writeFile(file, bytes)
}

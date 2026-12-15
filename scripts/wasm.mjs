import { copyFile, mkdir } from 'node:fs/promises'

const destination = new URL('../public/wasm/', import.meta.url)
const source = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url)
await mkdir(destination, { recursive: true })
for (const name of ['vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm']) {
  await copyFile(new URL(name, source), new URL(name, destination))
}

// Ship the license notices next to the bundled app and its local runtime.
const notices = new URL('../public/licenses/', import.meta.url)
await mkdir(notices, { recursive: true })
for (const dependency of ['@fontsource-variable/nunito', '@fontsource/lobster-two',
  '@fontsource/fredoka-one', 'lucide', '@mediapipe/tasks-vision']) {
  const dir = new URL('../node_modules/' + dependency + '/', import.meta.url)
  const name = dependency.split('/').at(-1)
  await copyFile(new URL('LICENSE', dir), new URL(name + '.txt', notices))
}
await copyFile(new URL('../NOTICE', source), new URL('mediapipe-notice.txt', notices))
await copyFile(new URL('../node_modules/gifenc/LICENSE.md', import.meta.url), new URL('gifenc.txt', notices))

import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('local tracking, photo export, clean window and camera release', async ({ page, context, baseURL }) => {
  const errors: string[] = []
  context.on('request', request => {
    if (new URL(request.url()).origin !== baseURL) errors.push(request.url())
  })
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    const media = navigator.mediaDevices
    const get = media.getUserMedia.bind(media)
    media.getUserMedia = async options => {
      const feed = await get(options)
      Object.assign(window, { feed })
      return feed
    }
  })
  await page.goto('/')
  await expect(page.locator('#photo')).toBeDisabled()
  await page.keyboard.press('2')
  await expect(page.locator('[data-id=reindeer]')).toHaveAttribute('aria-pressed', 'true')
  await page.click('[data-scene=cabin]')
  await page.click('#start')
  // Chromium's test-pattern camera contains no face. This message follows
  // a real inference pass through all three locally served models.
  await expect(page.locator('#activity')).toHaveText('Move your face into view')
  const download = page.waitForEvent('download')
  await page.click('#photo')
  const png = await readFile(await (await download).path())
  expect(png.toString('ascii', 1, 4)).toEqual('PNG')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1280,720])
  await page.click('#calls')
  const popup = page.waitForEvent('popup')
  await page.click('#popout')
  const clean = await popup
  await expect(clean).toHaveTitle('JollyCam Output')
  await expect(clean.locator('canvas')).toBeVisible()
  await expect(clean.locator('button')).toHaveCount(0)
  await page.click('#stop')
  await expect.poll(() => clean.isClosed()).toBe(true)
  const tracks = await page.evaluate(() =>
    (window as Window & { feed: MediaStream }).feed.getTracks().map(t => [t.kind, t.readyState]))
  expect(tracks).toEqual([['video','ended']])
  expect(errors).toEqual([])
})

test('permission denial leaves the studio usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError') }
  })
  await page.click('#start')
  await expect(page.locator('#toast')).toContainText('browser’s site settings')
  await expect(page.locator('#start')).toBeEnabled()
  await page.click('#guide')
  await expect(page.locator('#signs div')).toHaveCount(6)
  await page.keyboard.press('Escape')
  await page.setInputFiles('#file', 'public/cabin.png')
  await expect(page.locator('[data-scene=upload]')).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

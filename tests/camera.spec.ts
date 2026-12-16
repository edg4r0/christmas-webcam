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
  expect(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/hands/')))).toBe(false)
  await expect(page.locator('#photo')).toBeDisabled()
  await page.keyboard.press('2')
  await expect(page.locator('[data-id=reindeer]')).toHaveAttribute('aria-pressed', 'true')
  await page.click('#video-tab')
  await page.click('[data-scene=cabin]')
  await page.click('#start')
  // Chromium's test-pattern camera contains no face. This message follows
  // a real inference pass through the face and segmentation models.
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
  await expect(page.locator('#guide,#gestures,#signs')).toHaveCount(0)
  await page.click('#video-tab')
  await expect(page.locator('#choose-video')).toBeVisible()
  await expect(page.locator('#ai,#idea')).toHaveCount(0)
  await page.evaluate(async()=>{
    const dt=new DataTransfer()
    dt.items.add(new File([await (await fetch('./cabin.png')).blob()],'scene.png',{type:'image/png'}))
    document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt}))
  })
  await expect(page.locator('[data-scene=upload]')).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('character filters support keyboard shortcuts', async ({ page }) => {
  await page.goto('/?pack=characters')
  await expect(page.locator('#characters')).toHaveAttribute('aria-pressed', 'true')
  const names = ['Grumpy Yeti','Tinker Elf','Scrooge','Nutcracker','Jack Frost','Sugar Plum']
  await page.click('#reset')
  for (const [i, name] of names.entries()) {
    await page.keyboard.press(String(i + 1))
    await expect(page.locator('.filter[aria-pressed=true]')).toHaveAccessibleName(name)
  }
  await page.click('#characters')
  await expect(page.locator('[data-id=party]')).toHaveAttribute('aria-pressed','true')
  await page.keyboard.press('0')
  await expect(page.locator('.filter[aria-pressed=true]')).toHaveCount(0)
})

test('video background loops silently and can pause or switch scenes',async({page})=>{
  await page.goto('/')
  await page.click('#video-tab')
  await expect(page.locator('#ai,#idea')).toHaveCount(0)
  const picker=page.waitForEvent('filechooser')
  await page.click('#choose-video')
  await (await picker).setFiles('tests/loop.webm')
  await expect(page.locator('#movie-info')).toHaveText('loop.webm')
  const video=page.locator('[data-scene=upload] video')
  await expect(video).toHaveJSProperty('muted',true)
  await expect(video).toHaveJSProperty('loop',true)
  await expect(video).toHaveJSProperty('paused',false)
  await page.click('#pause-video')
  await expect(video).toHaveJSProperty('paused',true)
  await page.click('#pause-video')
  await page.click('[data-scene=train]')
  await expect(video).toHaveJSProperty('paused',true)
  await page.click('[data-scene=upload]')
  await expect(video).toHaveJSProperty('paused',false)
  await page.click('#collapse')
  await expect(page.locator('.dock')).toBeHidden()
  await page.click('#effects-tab')
  await expect(page.locator('#filters')).toBeVisible()
})

test('worker failure shows local preview, camera-only option and retry', async ({ page }) => {
  await page.route('**/worker-*.js', route => route.abort())
  await page.goto('/')
  await page.click('#start')
  await expect(page.locator('#retry')).toBeVisible()
  await expect(page.locator('#stage video')).toBeVisible()
  await expect(page.locator('#photo')).toBeDisabled()
  await page.click('#plain')
  await expect(page.locator('#stage video')).toBeHidden()
  await expect(page.locator('#photo')).toBeEnabled()
  await page.unroute('**/worker-*.js')
  await page.click('#retry')
  await expect(page.locator('#activity')).toHaveText('Move your face into view')
  await page.click('#stop')
  await expect(page.locator('#recovery')).toBeHidden()
})

test('mask shortcuts, hat adjustment and scene exports', async ({ page }) => {
  await page.goto('/?pack=masks')
  await expect(page.locator('#masks')).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.active-set span')).toHaveText(['Santa Claus','Mrs. Claus','E. Scrooge','Nutcracker','Jacob Marley','Yule Spirit'])
  await expect(page.locator('#fit-label')).toHaveText('Mask size')
  await page.locator('#height').fill('15')
  await page.click('#reset')
  for (const tile of await page.locator('.active-set').all()) {
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed','true')
    await expect(tile.locator('kbd')).toBeVisible()
  }
  await page.click('#video-tab')
  for (const name of ['london','train','workshop']) {
    const scene = page.locator('[data-scene='+name+']')
    await scene.click()
    expect(await scene.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.getContext('2d')!.drawImage(img,0,0)
      return canvas.toDataURL().startsWith('data:image/png')
    })).toBe(true)
  }
  await page.click('#effects-tab')
  await page.click('#characters')
  await page.click('[data-id=fairy]')
  await expect(page.locator('#fit-label')).toHaveText('Hat height')
  await expect(page.locator('#height')).toHaveValue('0')
  await page.locator('#height').fill('10')
  await page.click('#center-hat')
  await expect(page.locator('#height')).toHaveValue('0')
})

test('mask sizing keeps a separate setting from hats', async ({ page }) => {
  await page.goto('/?pack=masks')
  await page.locator('#height').fill('12')
  await page.click('#characters')
  await page.locator('#height').fill('8')
  await page.click('#masks')
  await expect(page.locator('#height')).toHaveValue('12')
  await page.click('#center-hat')
  await page.click('#characters')
  await expect(page.locator('#height')).toHaveValue('8')
})

test('Legends has six loaded portrait tiles with matching shortcuts', async ({page})=>{
  await page.goto('/?pack=legends')
  await expect(page.locator('.active-set span')).toHaveText(['Belsnickel','Snow Queen','Toymaker Elf','St. Nicholas','Sugar Plum','Old Man Winter'])
  await expect.poll(()=>page.locator('.filter canvas').evaluateAll(tiles=>tiles.every(tile=>
    (tile as HTMLCanvasElement).getContext('2d')!.getImageData(100,100,1,1).data[3]>0
  ))).toBe(true)
  await page.keyboard.press('6')
  await expect(page.locator('.filter[aria-pressed=true]')).toHaveAccessibleName('Old Man Winter')
  await expect(page.locator('#fit-label')).toHaveText('Mask size')
})

test('Belsnickel game is scoped to the selected filter and needs a player',async({page})=>{
  await page.goto('/?pack=legends')
  await expect(page.locator('#judgement')).toBeVisible()
  await expect(page.locator('#judge')).toBeDisabled()
  await expect(page.locator('#players')).toHaveCount(0)
  await page.keyboard.press('2')
  await expect(page.locator('#judgement')).toBeHidden()
  await page.keyboard.press('1')
  await expect(page.locator('#judgement')).toBeVisible()
  await page.click('#reset')
  await expect(page.locator('#judgement')).toBeHidden()
})

test('wardrobe resets with multiple tracked faces', async ({page})=>{
  await page.route('**/worker-*.js',route=>route.fulfill({contentType:'text/javascript',body:`
    onmessage=({data})=>{
      if('base' in data){postMessage('ready');return}
      data.frame.close()
      const players=[.25,.5,.75].map((x,id)=>{
        const p=(dx,y)=>({x:x+dx,y})
        return {id,face:{forehead:p(0,.3),chin:p(0,.58),leftTemple:p(-.07,.43),rightTemple:p(.07,.43),
          nose:p(0,.47),mouth:p(0,.51),leftEye:p(-.03,.4),rightEye:p(.03,.4)},
          expression:{jaw:.8,smile:id===1?.9:0,blinkL:.9,blinkR:.9,gazeX:0,gazeY:0,brow:.8}}
      })
      postMessage({players,shoulders:[],mask:null})
    }
  `}))
  await page.goto('/?pack=legends')
  await page.click('#video-tab')
  await page.click('[data-scene=none]')
  await page.click('#effects-tab')
  await page.click('[data-fx=costumes]')
  await page.click('[data-coat="8"]')
  await page.click('#outfits')
  await page.click('#start')
  await expect(page.locator('#assignments,#individual,#knit,#players')).toHaveCount(0)
  await expect(page.locator('.wool')).toHaveCount(9)
  await page.click('#reset')
  await expect(page.locator('.wool[aria-pressed=true]')).toHaveCount(0)
  await expect(page.locator('#outfits')).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('#play,#party-tab,#react,#tree')).toHaveCount(0)
  await page.click('#stop')
})

test('party controls fit a narrow phone and respect reduced motion',async({page})=>{
  await page.setViewportSize({width:360,height:740})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await page.click('#video-tab')
  await expect(page.locator('#cinema')).toHaveCount(0)
  await page.click('#effects-tab')
  await page.click('[data-fx=costumes]')
  await page.click('[data-coat="8"]')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('sleeves follow each wrist independently and exports work locally',async({page})=>{
  test.setTimeout(105000)
  await page.route('**/worker-*.js',route=>route.fulfill({contentType:'text/javascript',body:`
    let raised=false
    new BroadcastChannel('arm-test').onmessage=()=>{raised=true}
    onmessage=({data})=>{
      if('base' in data){postMessage('ready');return}
      data.frame.close()
      const face={nose:{x:.5,y:.36},chin:{x:.5,y:.44},forehead:{x:.5,y:.23},
        leftTemple:{x:.45,y:.35},rightTemple:{x:.55,y:.35},leftEye:{x:.477,y:.32},
        rightEye:{x:.523,y:.32},mouth:{x:.5,y:.39}}
      const pose={nose:{x:.5,y:.24},left:{x:.38,y:.52},right:{x:.62,y:.52},
        leftArm:{elbow:{x:.29,y:.52},wrist:{x:.29,y:raised ? .25 : .79}},
        rightArm:{elbow:{x:.71,y:.52},wrist:{x:.71,y:.25}}}
      postMessage({players:[{id:1,face,expression:{brow:0,smile:0,jaw:0,blinkL:0,blinkR:0,gazeX:0,gazeY:0}}],
        mask:new ImageData(2,2),shoulders:[pose]})
    }
  `}))
  await page.goto('/?pack=tales')
  await expect(page.locator('.active-set span')).toHaveText(['Krampus','Father Christmas','Christmas Past','Caroler','Haunted Toy','Mall Santa'])
  for(const name of ['sleigh','airport','office','morning']){
    const image=page.locator('[data-scene='+name+'] img')
    await image.evaluate((i:HTMLImageElement)=>i.decode())
  }
  await page.click('#video-tab')
  await page.click('#mirror')
  await page.click('[data-scene=cabin]')
  await page.keyboard.press('s')
  await page.click('#effects-tab')
  await page.click('[data-fx=costumes]')
  await page.click('#outfits')
  await page.click('#start')
  await expect(page.locator('#stop')).toBeEnabled()
  await page.waitForTimeout(1200)
  const samples=()=>page.locator('#output').evaluate((canvas:HTMLCanvasElement)=>{
    const c=canvas.getContext('2d')!
    return [.29,.71].map(x=>Array.from(c.getImageData(x*1280,238,8,8).data).join())
  })
  const down=await samples()
  await page.evaluate(()=>new BroadcastChannel('arm-test').postMessage('raise'))
  await expect.poll(async()=>(await samples())[0]).not.toBe(down[0])
  expect((await samples())[1]).toBe(down[1])
  await page.click('[data-fx=voices]')
  await expect(page.locator('#gif')).toBeHidden()
  await page.click('[data-fx=keepsakes]')
  await expect(page.locator('#voice')).toBeHidden()
  await expect(page.locator('#print-card')).toBeEnabled()
  const gif=page.waitForEvent('download')
  await page.click('#gif')
  const bytes=await readFile(await (await gif).path())
  expect(bytes.toString('ascii',0,6)).toBe('GIF89a')
  await expect(page.locator('#voice')).toHaveValue('silent')
  await page.click('#record')
  await page.waitForTimeout(1400)
  const video=page.waitForEvent('download')
  await page.click('#record')
  expect((await readFile(await (await video).path())).length).toBeGreaterThan(1000)
  await page.click('#stop')
})

test('extra controls reset on a phone and video defaults to a silent microphone',async({page})=>{
  await page.setViewportSize({width:360,height:780})
  await page.goto('/?pack=tales')
  await page.click('#effects-tab')
  await page.click('[data-fx=costumes]')
  await page.click('[data-fx=voices]')
  await expect(page.locator('#voice option')).toHaveCount(10)
  await expect(page.locator('#voice')).toHaveValue('silent')
  await expect(page.locator('#record')).toBeDisabled()
  await page.click('[data-fx=costumes]')
  await page.click('[data-coat="12"]')
  await page.click('#video-tab')
  await page.fill('#snow','74')
  await expect(page.locator('#amount')).toHaveText('74%')
  await page.click('#globe')
  await expect(page.locator('[data-coat="12"]')).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await page.click('#reset')
  for(const id of ['globe','outfits'])await expect(page.locator('#'+id)).toHaveAttribute('aria-pressed','false')
})

test('a raised sleeve leaves the face clear',async({page})=>{
  await page.route('**/worker-*.js',route=>route.fulfill({contentType:'text/javascript',body:`
    onmessage=({data})=>{
      if('base' in data){postMessage('ready');return}
      data.frame.close()
      const face={nose:{x:.5,y:.36},chin:{x:.5,y:.44},forehead:{x:.5,y:.23},
        leftTemple:{x:.45,y:.35},rightTemple:{x:.55,y:.35},leftEye:{x:.477,y:.32},
        rightEye:{x:.523,y:.32},mouth:{x:.5,y:.39}}
      const pose={nose:{x:.5,y:.24},left:{x:.38,y:.52},right:{x:.62,y:.52},
        leftArm:{elbow:{x:.29,y:.52},wrist:{x:.29,y:.79}},
        rightArm:{elbow:{x:.60,y:.49},wrist:{x:.45,y:.24}}}
      postMessage({players:[{id:1,face,expression:{brow:0,smile:0,jaw:0,blinkL:0,blinkR:0,gazeX:0,gazeY:0}}],
        mask:new ImageData(2,2),shoulders:[pose]})
    }
  `}))
  await page.goto('/')
  await page.click('#reset')
  await page.click('#video-tab')
  await page.click('#mirror')
  await page.click('[data-scene=cabin]')
  await page.keyboard.press('s')
  await page.click('#start')
  await expect(page.locator('#stop')).toBeEnabled()
  const sample=()=>page.locator('#output').evaluate((canvas:HTMLCanvasElement)=>{
    const ctx=canvas.getContext('2d')!
    return [[640,236],[758,352]].map(([x,y])=>Array.from(ctx.getImageData(x,y,10,10).data))
  })
  const before=await sample()
  await page.click('#effects-tab')
  await page.click('[data-fx=costumes]')
  await page.click('#outfits')
  await expect.poll(async()=>(await sample())[1]).not.toEqual(before[1])
  expect((await sample())[0]).toEqual(before[0])
})

test('camera access unlocks names, releases probe and selects the exact camera',async({page})=>{
  await page.addInitScript(()=>{
    const media=navigator.mediaDevices
    const get=media.getUserMedia.bind(media)
    let allowed=false
    media.enumerateDevices=async()=>['Integrated','Tiny 2 Virtual'].map((label,i)=>({
      kind:'videoinput',label:allowed?label:'',deviceId:allowed?'cam'+i:''
    } as MediaDeviceInfo))
    media.getUserMedia=async options=>{
      const stream=await get({video:true})
      if(!allowed)Object.assign(window,{probe:stream})
      allowed=true
      Object.assign(window,{constraints:options})
      return stream
    }
  })
  await page.goto('/')
  await page.click('#video-tab')
  await page.click('#video-camera')
  await page.click('#discover')
  await expect(page.locator('#devices option')).toHaveText(['Browser default','Integrated','Tiny 2 Virtual'])
  expect(await page.evaluate(()=>(window as any).probe.active)).toBe(false)
  await page.selectOption('#devices','cam1')
  await page.click('#apply')
  await expect(page.locator('#connection')).toHaveText('Camera on')
  expect(await page.evaluate(()=>(window as any).constraints.video.deviceId.exact)).toBe('cam1')
  await page.click('#stop')
  await page.click('#camera-choice')
  await expect(page.locator('#devices')).toHaveValue('cam1')
})

test('browse 50 looks and switch outfits independently',async({page})=>{
  await page.setViewportSize({width:360,height:780})
  await page.goto('/')
  const looks=new Set<string>()
  for(const name of ['characters','masks']){
    await page.click('#'+name)
    const tiles=page.locator('.filter')
    for(const value of await tiles.evaluateAll(items=>items.map(el=>el.getAttribute('data-id')!)))looks.add(value)
    for(const i of name==="masks"?[0,6,8,14,20]:[0,6,12,18]){
      await tiles.nth(i).click()
      if(name==="masks"&&i===6){await page.keyboard.press("2");await expect(tiles.nth(7)).toHaveAttribute("aria-pressed","true");continue}
      await page.keyboard.press('3')
      await expect(tiles.nth(i+2)).toHaveAttribute('aria-pressed','true')
      await page.keyboard.press('1')
    }
    expect(await page.locator('#filters').evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  }
  expect(looks.size).toBe(50)
  await page.click('[data-fx=costumes]')
  await page.fill('#coat-size','110')
  await page.fill('#coat-lift','-12')
  await expect(page.locator('#coat-value')).toHaveText('110%')
  await expect(page.locator('#lift-value')).toHaveText('-12')
  await page.click('#restore-fit')
  await expect(page.locator('#coat-size')).toHaveValue('100')
  await expect(page.locator('#coat-lift')).toHaveValue('0')
  for(const tile of await page.locator('[data-coat]').all()){
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('#wardrobe [aria-pressed=true]')).toHaveCount(1)
  }
  await page.click('#reset')
  await expect(page.locator('#wardrobe [aria-pressed=true]')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360)
})

test('Video contains the snow controls, scene motion and nine overlays',async({page})=>{
  await page.goto('/')
  await expect(page.locator('.packs button')).toHaveText(['Characters','Masks'])
  await expect(page.locator('#cast,#edit-cast')).toHaveCount(0)
  await expect(page.locator('[data-coat]')).toHaveCount(17)
  await page.click('#video-tab')
  await expect(page.locator('#snow')).toBeVisible()
  await page.fill('#snow','0')
  for(const scene of ['mansion','tower','curl','felt','mall','carol']){
    const tile=page.locator('[data-scene='+scene+']')
    await tile.locator('img').evaluate((img:HTMLImageElement)=>img.decode())
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed','true')
  }
  for(const overlay of ['gold','ribbon','embers','bokeh','aurora','meteors','bulbs','peppermint','frost']){
    await page.selectOption('#atmosphere',overlay)
  }
})

test('snow globe frames the scene even with snow off and keepsakes has its own tab',async({page})=>{
  await page.goto('/')
  await page.click('#video-tab')
  await page.fill('#snow','0')
  await page.click('#globe')
  // Gold evergreen inlay on the pedestal below the glass.
  await expect.poll(()=>page.locator('#output').evaluate((el:HTMLCanvasElement)=>{
    const data=el.getContext('2d')!.getImageData(600,610,60,15).data
    let gold=0
    for(let i=0;i<data.length;i+=4)if(data[i]>155&&data[i]>data[i+2]*1.5)gold++
    return gold
  })).toBeGreaterThan(30)
  await page.click('#effects-tab')
  await page.click('[data-fx=keepsakes]')
  await expect(page.locator('#gif')).toBeVisible()
  await expect(page.locator('#print-card')).toBeVisible()
  await expect(page.locator('#voice')).toBeHidden()
})

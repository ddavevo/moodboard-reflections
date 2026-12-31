import { expect, test } from '@playwright/test'
import { emptyWeek } from '../../../../app/_lib/store.ts'

test('completed collection keeps ungrouped references, failed images and a responsive takeaway', async ({page}) => {
  const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'
  const week = emptyWeek('2026-12-14')
  week.completedAt = '2026-12-20T12:00:00.000Z'
  week.weeklyTakeaway = { text: 'Soft edges and saturated colors.\n\nLight makes the shapes feel almost weightless.', concepts: [] }
  week.pins = [1,2,3,4,5,6,7].map(id => ({
    id, arena_block_id: id, type: 'Image', title: 'Study ' + id,
    source_url: 'https://example.org/' + id, image_url: 'https://example.com/' + id, active: true,
    created_at: week.start, category_id: null, priorityRank: null,
    draft: { observation: 'Observation ' + id, contributingFactors: 'Soft light' }
  }))
  week.pinGroups = [[1,2,3],[4,5,6]].map((ids,i) => ({
    uid: 'g'+i, name: ['Light','Shapes'][i], icon: i, priorityRank: i+1,
    pinIds: ids, prioritizedPinIds: ids
  }))
  await page.route('https://example.com/*', route => route.request().url().endsWith('/7') ? route.abort() :
    route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="coral"/></svg>'}))
  await page.goto(origin+'/?week='+week.start)
  await page.getByRole('button',{name:'Profile'}).click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  await page.locator('input[type=file]').setInputFiles({name:'week.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,weeks:[week]}))})
  await page.getByRole('button', {name: 'Replace all weeks'}).click()
  await page.getByRole('link',{name:'Summary',exact:true}).click()
  const summary = page.getByRole('region',{name:'Reflection summary'})
  const takeaway = summary.locator('.summary-takeaway')
  await expect(summary.getByRole('listitem')).toHaveCount(7)
  await expect(summary.getByText('Study 7').filter({ visible: true })).toBeVisible()
  await expect(summary.getByRole('img')).toHaveCount(6)
  await expect(takeaway).toHaveCSS('position','sticky')
  await summary.getByRole('button',{name:'By group'}).click()
  await expect(summary.getByRole('heading',{name:/Ungrouped/})).toBeVisible()
  await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight))
  await expect(takeaway).toBeInViewport()
  const group = summary.getByRole('button',{name:/Shapes/})
  await group.focus()
  const collectionScroll = await page.evaluate(() => window.scrollY)
  await group.press('Enter')
  const enlarge = summary.getByRole('button',{name:'Enlarge Study 6'})
  await enlarge.focus()
  const rowScroll = await page.evaluate(() => window.scrollY)
  await enlarge.press('Enter')
  const closeup = summary.getByRole('region',{name:'Pin closeup'})
  await expect(closeup.getByRole('img',{name:'Study 6'})).toBeVisible()
  await expect(closeup.getByRole('link')).toHaveAttribute('href','https://example.org/6')
  await expect(takeaway).toBeInViewport()
  await expect(closeup.getByRole('button',{name:'Back to notes'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(enlarge).toBeFocused()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(rowScroll)
  await page.keyboard.press('Escape')
  await expect(group).toBeFocused()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(collectionScroll)
  await page.setViewportSize({width:390,height:844})
  await summary.getByRole('button',{name:'Open Study 4'}).click()
  await summary.getByRole('button',{name:'Enlarge Study 4'}).click()
  await expect(closeup).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await closeup.getByRole('button',{name:'Back to notes'}).click()
  await expect(summary.getByRole('button',{name:'Enlarge Study 4'})).toBeFocused()
  await summary.getByRole('button',{name:'Close'}).click()
  await expect(summary.getByRole('button',{name:'Open Study 4'})).toBeFocused()
  await expect(takeaway).toHaveCSS('position','static')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await summary.getByRole('button',{name:'Open Study 7'}).click()
  await expect(summary.getByText('Observation 7')).toBeVisible()
  await expect(summary.locator('.summary-row .placeholder')).toBeVisible()
  await expect(summary.getByRole('button',{name:/Enlarge/})).toHaveCount(0)
  await summary.getByRole('button',{name:'Close'}).click()
  await expect(summary.getByRole('button',{name:'By group'})).toHaveAttribute('aria-pressed','true')
  await summary.getByRole('button',{name:'All pins'}).click()
  await expect(summary.getByRole('list')).toHaveCount(1)
})

test('linked phrases preview and select saved reflections across both collection views', async ({page}) => {
  const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'
  const week = emptyWeek('2026-12-14')
  week.completedAt = '2026-12-20T12:00:00.000Z'
  const shared = {kind:'pin' as const, pinId:2}
  week.weeklyTakeaway = {
    text: 'Soft edges\n\nand color together',
    concepts: [{reflection:shared, name:'Glow'},
      {reflection:{kind:'group',groupUid:'a'}, name:'Contrast'}],
    linkedPhrases: [
      {id:'a', start:0, end:10, wordingMode:'custom', reflections:[shared]},
      {id:'b', start:16, end:21, reflections:[{kind:'group',groupUid:'a'}, {kind:'pin',pinId:3}]},
      {id:'c', start:22, end:30, reflections:[{kind:'group',groupUid:'a'}, {kind:'group',groupUid:'b'}]}
    ]
  }
  week.pins = [1,2,3,4].map(id => ({
    id, arena_block_id:id, type:'Text', title:'Study '+id, source_url:null, image_url:id === 2 ? 'https://example.com/shared' : null,
    active:true, created_at:week.start, category_id:null, priorityRank:null,
    draft:{observation:'Observation '+id, contributingFactors:'Soft light'}
  }))
  week.pinGroups = [[1,2],[2,3,4]].map((ids,i) => ({
    uid:['a','b'][i], name:['Light','Shapes'][i], icon:i*9, priorityRank:i+1,
    pinIds:ids, prioritizedPinIds:ids
  }))
  await page.route('https://example.com/shared', route => route.fulfill({
    contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"/>'
  }))
  week.groupReflections = {
    a:{observation:'Warm tones',differences:'Scale'},
    b:{observation:'Motion',differences:'Angles'}
  }
  await page.goto(origin+'/?week='+week.start)
  await page.getByRole('button',{name:'Profile'}).click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  await page.locator('input[type=file]').setInputFiles({name:'week.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,weeks:[week]}))})
  await page.getByRole('button', {name: 'Replace all weeks'}).click()
  await page.getByRole('link',{name:'Summary',exact:true}).click()
  const summary = page.getByRole('region',{name:'Reflection summary'})
  const button = (name:string) => summary.getByRole('button',{name,exact:true})
  const pin = button('Soft edges')
  const mixed = button('color')
  const matches = summary.locator('[data-highlighted=true]')
  await expect(pin.locator('.mark')).toHaveCount(0)
  await expect(pin).toHaveCSS('background-image',/linear-gradient/)
  await expect(mixed.locator('.mark')).toHaveCount(1)
  await expect(mixed.locator('.mark')).toBeVisible()
  await expect(mixed.locator('.mark')).toHaveCSS('background-color','rgb(36, 100, 207)')
  await expect(mixed).toHaveAttribute('title','Pin and group · Light')
  await mixed.hover()
  await expect(matches).toHaveCount(3)
  await expect(summary.locator('[data-highlighted=false]')).toHaveText('Study 4')
  await summary.getByRole('heading',{name:'My takeaway'}).hover()
  await expect(matches).toHaveCount(0)
  await button('By group').click()
  await pin.hover()
  await expect(matches).toHaveText(['Study 2','Study 2'])
  await pin.click()
  await expect(pin).toHaveAttribute('aria-pressed','true')
  await expect(summary.getByRole('article')).toHaveCount(2)
  const sharedRow = button('Enlarge Study 2').last()
  await sharedRow.click()
  await button('Back to notes').click()
  await expect(sharedRow).toBeFocused()
  await expect(pin).toHaveAttribute('aria-pressed','true')
  await expect(summary.getByText('1 pin')).toBeVisible()
  await expect(summary.getByText('Glow')).toHaveCount(2)
  await expect(summary.getByText('Observation 2')).toHaveCount(2)
  await expect(summary.getByText('Warm tones')).toHaveCount(0)
  await mixed.click()
  await expect(summary.getByText('Warm tones')).toBeVisible()
  await expect(summary.getByText('Motion')).toHaveCount(0)
  await expect(summary.getByRole('article')).toHaveCount(3)
  await mixed.click()
  await expect(button('By group')).toHaveAttribute('aria-pressed','true')
  await page.mouse.move(0,0)
  await page.keyboard.press('Shift+Tab')
  await expect(pin).toBeFocused()
  await expect(matches).toHaveCount(2)
  await page.keyboard.press('Enter')
  await expect(summary.getByText('Observation 2')).toHaveCount(2)
  await page.keyboard.press('Space')
  await expect(button('By group')).toBeVisible()
  await button('together').click()
  const rows = summary.locator('.summary-rows')
  await expect(rows.getByRole('article')).toHaveCount(5)
  await expect(summary.getByText('4 pins')).toBeVisible()
  await expect(rows.locator('section').first()).toContainText('Contrast')
  await expect(rows.locator('section').last()).toContainText('Motion')
  await button('All pins').click()
  await expect(button('together')).toHaveAttribute('aria-pressed','true')
  await expect(rows.getByRole('article')).toHaveCount(4)
  await expect(rows.getByText('Observation 2')).toHaveCount(1)
  await expect(rows.locator('h4').nth(1).locator('.mark')).toHaveCount(2)
  await expect(rows.locator('h4').nth(1).locator('.mark').last()).toBeVisible()
  await expect(rows.locator('dd')).toHaveText(['Warm tones','Scale','Motion','Angles',
    'Observation 1','Soft light','Observation 2','Soft light','Observation 3','Soft light','Observation 4','Soft light'])
  await page.setViewportSize({width:390,height:844})
  await button('By group').click()
  await expect(rows.getByRole('article')).toHaveCount(5)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await expect(summary.locator('[contenteditable=true]')).toHaveCount(0)
})

test('long reflections remain readable by keyboard and review leaves the saved week unchanged', async ({page}) => {
  const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'
  const week = emptyWeek('2026-12-14')
  week.completedAt = '2026-12-20T12:00:00.000Z'
  const intro = 'Soft colour and light.\n\n'.repeat(25)
  week.weeklyTakeaway = {text:intro+'Texture', concepts:[], linkedPhrases:[
    {id:'end',start:intro.length,end:intro.length+7,reflections:[{kind:'pin',pinId:1}]}
  ]}
  week.pins = [{id:1,arena_block_id:1,title:'Study',source_url:null,image_url:null,type:'Text',
    active:true,created_at:week.start,category_id:null,priorityRank:null,
    draft:{observation:'Texture'.repeat(60),contributingFactors:'Detail\n\nLight'}}]
  week.pinGroups = [{uid:'a',name:'Paper',icon:3,priorityRank:1,pinIds:[1],prioritizedPinIds:[1]}]
  await page.goto(origin+'/?week='+week.start)
  const button = (name:string) => page.getByRole('button',{name,exact:true})
  await button('Profile').click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  // Restore updates the live query before it navigates to the latest week.
  const restored = page.waitForEvent('framenavigated', frame => frame === page.mainFrame())
  await page.locator('input[type=file]').setInputFiles({name:'week.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,weeks:[week]}))})
  await page.getByRole('button', {name: 'Replace all weeks'}).click()
  await restored
  const takeaway = page.getByRole('region',{name:'My takeaway'})
  await expect(takeaway).toBeVisible()
  const savedWeek = () => page.evaluate(start => new Promise((resolve,reject) => {
    const open = indexedDB.open('friday-reflection')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const read = db.transaction('weeks','readonly').objectStore('weeks').get(start)
      read.onsuccess = () => resolve(read.result)
      read.onerror = () => reject(read.error)
      db.close()
    }
  }),week.start)
  const before = await savedWeek()
  expect(before).toMatchObject({weeklyTakeaway:week.weeklyTakeaway})
  await takeaway.focus()
  await page.keyboard.press('End')
  await expect.poll(() => takeaway.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(button('Texture')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('article')).toContainText('Detail')
  await button('Profile').click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('article')).toBeVisible()
  for (const width of [1024,768,390,320]) {
    await page.setViewportSize({width,height:800})
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await button('Close').click()
  await expect(button('Texture')).toBeFocused()
  await button('By group').click()
  await expect(page.locator('.summary-group .mark')).toBeVisible()
  await button('Open Study').click()
  await page.keyboard.press('Escape')
  await expect(button('Open Study')).toBeFocused()
  expect(await savedWeek()).toEqual(before)
})

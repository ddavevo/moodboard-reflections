import {test,expect,type Page,type Locator} from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

for (const retry of [false,true]) test('overlapping groups share a single annotation'+(retry?' after storage retry':''),async ({page:p})=>{
 test.setTimeout(120000)
 await p.setViewportSize({width:905,height:719})
 const weeks=['2026-12-21','2026-12-14','2026-12-07']
 await p.goto(origin+'/reflection/simulate')
 await expect(p.getByRole('region',{name:'Visual sorting'})).toBeAttached()
 await p.evaluate(starts=>new Promise<void>((resolve,reject)=>{
   const request=indexedDB.open('friday-reflection')
   request.onsuccess=()=>{
     const tx=request.result.transaction('weeks','readwrite')
     starts.forEach((start,i)=>tx.objectStore('weeks').put({
       start,savedScreen:null,completedAt:null,weeklyTakeaway:'',categories:[],
       pins:[{id:1,arena_block_id:i+1,title:'Pin '+i,type:'Text',active:true,
         created_at:start,source_url:i===0?'https://example.org/pin':null,image_url:null,category_id:null,priorityRank:null}]
     }))
     tx.oncomplete=()=>resolve()
     tx.onabort=()=>reject(tx.error)
   }
   request.onerror=()=>reject(request.error)
 }),weeks)
 await p.goto(origin+'/reflection/simulate?week='+weeks.join('&week='))
 await expect(p.getByText('3 weeks combined')).toBeVisible()
 const f=p.getByRole('region',{name:'Visual sorting'})
 const btn=(s:Page | Locator,name:string)=>s.getByRole('button',{name,exact:true})
 await expect(p.locator('iframe[title="Visual sorting"]')).toHaveCount(0)
 const pin=f.locator('[data-pin]').first()
 if(!retry){
   await expect(f.getByText(/Review groups/)).toHaveCount(0)
   await p.context().route('https://example.org/**',route=>route.fulfill({body:'Source'}))
   for(const mode of ['Grid','Canvas']){
     await btn(f,mode).click()
     const link=f.locator('.pin a')
     await expect(link).toHaveCount(1)
     const opened=p.waitForEvent('popup')
     await link.click()
     const tab=await opened
     await expect(tab).toHaveURL('https://example.org/pin')
     await tab.close()
     await expect(f.locator('.pin.sel')).toHaveCount(0)
   }
 }
 const history=f.getByRole('group',{name:'Board history'})
 const undo=btn(history,'Undo'),redo=btn(history,'Redo')
 await expect(undo).toBeDisabled()
 await expect(redo).toBeDisabled()
 for(let i=0;i<2;i++){
   await pin.click()
   await expect(pin).toHaveClass(/sel/)
   await f.getByRole('heading',{name:'What caught your eye?'}).click()
   await expect(f.locator('.pin.sel')).toHaveCount(0)
   await pin.click()
   if(i){
     await expect(pin).toHaveCSS('outline-width','3px')
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','true')
     await expect(f.locator('.tray')).toBeVisible()
     const clickOutside=()=>f.locator('#board').click({position:{x:3,y:3}})
     await clickOutside()
     await expect(f.locator('.pin.sel')).toHaveCount(0)
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','true')
     await expect(f.locator('.tray')).toBeVisible()
     await clickOutside()
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','false')
     await expect(f.locator('.tray')).toHaveCount(0)
     await f.locator('.chip').click()
     await pin.click()
   }
   const actions=f.getByRole('group',{name:'Board actions'})
   await expect(btn(f,'Continue')).toBeDisabled()
   if(i) {
     await expect(undo).toBeEnabled()
     const picker=f.getByRole('group',{name:'Choose a group'})
     await btn(actions,'Add to group').click()
     await expect(picker.getByRole('button')).toBeDisabled()
     await expect(f.locator('dialog[open]')).toHaveCount(0)
     await p.keyboard.press('Escape')
     await expect(picker).toBeHidden()
     await expect(pin).toHaveClass(/sel/)
     await f.locator('[data-pin]').nth(1).click()
     await btn(actions,'Add to group').click()
     await picker.getByRole('button').click()
     await expect(picker).toBeHidden()
     await expect(f.locator('.chip .total')).toHaveText('2')
     await undo.click()
     await pin.click()
   }
   await btn(actions,'Group selection').click()
   if(!i){
     await undo.click()
     await expect(f.locator('.chip')).toHaveCount(0)
     await redo.click()
     await expect(f.locator('.chip')).toHaveCount(1)
     await expect(redo).toBeDisabled()
     await f.locator('#board').click({position:{x:3,y:3}})
     await expect(f.locator('.tray')).toHaveCount(0)
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','false')
     await f.locator('.chip').click()
     await expect(pin).toHaveCSS('outline-style','none')
   }
 }
 await btn(f,'Continue').click()
 await btn(f,'Keep sorting').click()
 await btn(f,'Continue').click()
 await btn(f,'Continue anyway').click()
 await expect(f).toBeHidden()
 await p.keyboard.press('Control+z')
 const cards=p.locator('button[aria-pressed]:visible')
 for(let i=0;i<2;i++){
 await cards.nth(i).click()
 await expect(btn(p,'Next')).toBeDisabled()
 await p.getByPlaceholder('What connects these pins?').nth(i).fill(['Motion','Rhythm'][i])
 }
 await btn(p,'Back').click()
 await expect(f.locator('.chip').first()).toContainText('Motion')
 await btn(f,'Continue').click()
 await btn(f,'Continue anyway').click()
 await btn(p,'Next').click()
 for(let i=0;i<2;i++){
 await p.locator('[name=pick]').first().click()
 await btn(p,'Next').click()
 }
 await expect(p.getByText(/Pin 1 of 1/)).toBeVisible()
 await expect(p.getByRole('heading',{name:'Motion · Rhythm'})).toBeVisible()
 for (const field of await p.locator('main textarea').all()) await field.fill('Test observation')
 await p.getByLabel('No',{exact:true}).check()
 await btn(p,'Next').click()
 await p.locator('main textarea').fill('I noticed recurring shapes')
 if (retry) {
   await p.evaluate(()=>{
     Object.defineProperty(sessionStorage,'setItem',{configurable:true,value:()=>{throw new Error('Full')}})
   })
   await btn(p,'Complete week').click()
   await expect(p.getByText('I noticed recurring shapes',{exact:true})).toBeVisible()
   await p.evaluate(()=>Reflect.deleteProperty(sessionStorage,'setItem'))
   await btn(p,'Retry opening on board').click()
 } else await btn(p,'Complete week').click()
 await expect(p).toHaveURL(/result=completed/,{timeout:15000})
 await expect(p.getByRole('heading',{name:'3 weeks combined'})).toBeVisible()
 await expect(p.getByRole('link',{name:'Summary',exact:true})).toHaveAttribute('aria-current','page')
 await expect(p.getByText('I noticed recurring shapes',{exact:true})).toBeVisible()
 const summary=await p.evaluate(()=>{
   const key=Object.keys(sessionStorage).find(k=>k.startsWith('simulation:'))!
   return JSON.parse(sessionStorage.getItem(key)!)
 })
 expect(summary.reflectionState.pinReflections).toHaveLength(1)
 expect(summary.reflectionState.prioritizedGroups).toHaveLength(2)
 expect(summary.pins).toHaveLength(3)
})

test('canvas movement, group actions and undo survive React updates',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(origin+'/reflection/simulate')
  const board=page.getByRole('region',{name:'Visual sorting'})
  const button=(name:string)=>board.getByRole('button',{name,exact:true})
  const pin=board.locator('[data-pin]').first()
  await expect(pin).toBeVisible()
  const box=(await pin.boundingBox())!
  await page.mouse.move(box.x+50,box.y+50)
  await page.mouse.down()
  await page.mouse.move(box.x+85,box.y+75,{steps:4})
  await page.mouse.up()
  await expect(pin).toHaveCSS('left','67px')
  await button('Undo').click()
  await expect(pin).toHaveCSS('left','32px')
  await pin.click()
  await page.keyboard.press('g')
  await button('Change group icon').click()
  await button('Purple').click()
  await button('Save icon').click()
  await expect(board.locator('.chip .mark')).toHaveAttribute('aria-label','Purple square')
  await board.locator('.more').click()
  await button('Rename').click()
  const input=board.getByLabel('Group name')
  await expect(input).toBeFocused()
  await input.fill('Palette')
  await input.press('Enter')
  await expect(board.locator('.chip')).toContainText('Palette')
  await board.locator('[data-pin]').nth(1).dragTo(board.locator('.chip'))
  await expect(board.locator('.chip .total')).toHaveText('2')
  await board.locator('.membership').first().hover()
  await button('Remove from Palette').click()
  await expect(board.locator('.chip .total')).toHaveText('1')
  await board.locator('.more').click()
  await button('Remove group…').click()
  await button('Remove group').click()
  await expect(board.locator('.chip')).toHaveCount(0)
  await button('Undo').click()
  await expect(board.locator('.chip')).toContainText('Palette')
  expect(errors).toEqual([])
})

test.describe('phone sorting',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}})
  test('tap pins and open membership without selecting the pin',async({page})=>{
    await page.goto(origin+'/reflection/simulate')
    const board=page.locator('#board')
    const pin=board.locator('[data-pin]').first()
    await expect(pin).toBeVisible()
    await page.getByRole('button',{name:'Grid',exact:true}).tap()
    await pin.tap()
    await expect(pin).toHaveClass(/sel/)
    await page.getByRole('button',{name:'Group selection',exact:true}).tap()
    for(const mode of ['Grid','Canvas']){
      await page.getByRole('button',{name:mode,exact:true}).tap()
      await pin.locator('.membership').tap()
      await expect(board.locator('#membershipTip')).toBeVisible()
      await expect(pin).not.toHaveClass(/sel/)
    }
  })

  test('swiping empty canvas pans the pins together',async({page,browserName})=>{
    test.skip(browserName!=='chromium','Touch swipes use CDP')
    await page.goto(origin+'/reflection/simulate')
    const board=page.locator('#board.free')
    const pins=board.locator('[data-pin]')
    await expect(pins.first()).toBeVisible()
    const rect=(await board.boundingBox())!
    const session=await page.context().newCDPSession(page)
    const start={x:rect.x+12,y:rect.y+120}
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]})
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...start,x:start.x+45}]})
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await expect(pins.first()).toHaveCSS('left','77px')
    await expect(board.locator('.sel')).toHaveCount(0)
  })
})

test('grid selects a rectangle and moves the selected pins together',async ({page})=>{
  await page.setViewportSize({width:1079,height:699})
  await page.goto(origin+'/reflection/simulate')
  await page.getByRole('button',{name:'Grid',exact:true}).click()
  const pins=page.locator('#board [data-pin]')
  await expect(pins.nth(2)).toBeVisible()
  const first=(await pins.first().boundingBox())!
  const second=(await pins.nth(1).boundingBox())!
  const third=(await pins.nth(2).boundingBox())!
  const mouse=page.mouse
  await mouse.move(first.x-6,first.y+6)
  await mouse.down()
  await mouse.move(second.x+25,second.y+35,{steps:6})
  await mouse.up()
  await expect(page.locator('#board .sel')).toHaveCount(2)
  await mouse.move(first.x+30,first.y+40)
  await mouse.down()
  await mouse.move(third.x+third.width-30,third.y+40,{steps:6})
  await mouse.up()
  const order=()=>pins.evaluateAll(items=>items.slice(0,3).map(item=>item.getAttribute('data-pin')))
  await expect.poll(order).toEqual(['2','0','1'])
  await page.getByRole('button',{name:'Undo',exact:true}).click()
  await expect.poll(order).toEqual(['0','1','2'])
})

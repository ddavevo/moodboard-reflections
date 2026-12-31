import {test,expect} from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

test('Canvas movement, group actions and undo survive React updates',async({page})=>{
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

test('Grid selects a rectangle and moves the selected pins together',async ({page})=>{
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

test('Fit shows a keyboard hint that Escape dismisses', async ({page}) => {
  await page.goto(origin + '/reflection/simulate')
  const fit = page.getByRole('button', {name: 'Fit', exact: true})
  await fit.focus()
  await expect(page.getByRole('tooltip')).toHaveText('Fit pins to view')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
  await expect(fit).toBeFocused()
})

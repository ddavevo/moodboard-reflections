import {test,expect,type Page,type FrameLocator} from '@playwright/test'

test('overlapping groups share a single annotation',async ({page:p})=>{
 test.setTimeout(120000)
 await p.goto('http://127.0.0.1:3000/reflection/simulate')
 const f=p.frameLocator('iframe[title="Visual sorting"]')
 const btn=(s:Page | FrameLocator,name:string)=>s.getByRole('button',{name,exact:true})
 const pin=f.locator('[data-pin]').first()
 for(let i=0;i<2;i++){
 await pin.click()
 await btn(f,'Group selection').click()
 }
 await btn(f,'Continue').click()
 await btn(f,'Keep sorting').click()
 await btn(f,'Continue').click()
 await btn(f,'Continue anyway').click()
 const cards=p.locator('button[aria-pressed]')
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
 await btn(p,'Complete week').click()
 await p.waitForURL(/result=completed/)
 await expect(p.getByRole('link',{name:'Summary',exact:true})).toHaveAttribute('aria-current','page')
 await expect(p.getByText('I noticed recurring shapes',{exact:true})).toBeVisible()
 const summary=await p.evaluate(()=>{
   const key=Object.keys(sessionStorage).find(k=>k.startsWith('simulation:'))!
   return JSON.parse(sessionStorage.getItem(key)!)
 })
 expect(summary.state.notes).toHaveLength(1)
 expect(summary.state.top).toHaveLength(2)
 expect(summary.pins).toHaveLength(3)
})

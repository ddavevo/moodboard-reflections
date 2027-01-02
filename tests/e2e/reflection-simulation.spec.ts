import {test,expect,type Page,type Locator} from '@playwright/test'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

for (const retry of [false,true]) test('a pin prioritized in two groups has one pin reflection'+(retry?' after storage retry':''),async ({page:p})=>{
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
 await p.goto(origin+'/reflection/simulate')
 const choices=p.getByRole('checkbox')
 await expect(choices).toHaveCount(3)
 await expect(choices.first()).toBeChecked()
 await choices.nth(1).click()
 await choices.nth(2).press('Space')
 await p.getByRole('button',{name:'Start simulation'}).click()
 await expect(p).toHaveURL(origin+'/reflection/simulate?week='+weeks.join('&week='))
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
     await expect(f.locator('.pin[data-selected="true"]')).toHaveCount(0)
   }
 }
 const history=f.getByRole('group',{name:'Board history'})
 const undo=btn(history,'Undo'),redo=btn(history,'Redo')
 await expect(undo).toBeDisabled()
 await expect(redo).toBeDisabled()
 for(let i=0;i<2;i++){
   await pin.click()
   await expect(pin).toHaveAttribute('data-selected','true')
   await f.locator('[aria-current=step]').click()
   await expect(f.locator('.pin[data-selected="true"]')).toHaveCount(0)
   await pin.click()
   if(i){
     await expect(pin).toHaveCSS('outline-width','3px')
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','true')
     await expect(f.locator('.tray')).toBeVisible()
     const clickOutside=()=>f.locator('#board').click({position:{x:3,y:3}})
     await clickOutside()
     await expect(f.locator('.pin[data-selected="true"]')).toHaveCount(0)
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','true')
     await expect(f.locator('.tray')).toBeVisible()
     await clickOutside()
     await expect(f.locator('.chip')).toHaveAttribute('aria-pressed','false')
     await expect(f.locator('.tray')).toHaveCount(0)
     await f.locator('.chip').click()
     await expect(pin).toHaveAttribute('data-selected','true')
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
     await expect(pin).toHaveAttribute('data-selected','true')
     await f.locator('[data-pin]').nth(1).click()
     await btn(actions,'Add to group').click()
     await picker.getByRole('button').click()
     await expect(picker).toBeHidden()
     await expect(f.locator('.chip .total')).toHaveText('2')
     await undo.click()
     await pin.click()
   }
   await btn(actions,'Create new group').click()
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
     await expect(btn(f,'Continue')).toBeDisabled()
     await f.locator('[aria-current=step]').click()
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
 }
 await expect(cards.first()).not.toContainText(/Group \d+/)
 await expect(p.getByLabel('Group name')).toHaveCount(0)
 await expect(btn(p,'Next')).toBeEnabled()
 await btn(p,'Back').click()
 await expect(f.locator('.chip').first()).toBeVisible()
 await btn(f,'Continue').click()
 await btn(f,'Continue anyway').click()
 await btn(p,'Next').click()
 for(let i=0;i<2;i++){
 await p.locator('[name=pick]').first().click()
 await btn(p,'Next').click()
 }
 await expect(p.getByText(/Pin 1 of 2/)).toBeVisible()
 const names = p.locator('.binder').getByLabel('Group name')
 await expect(names.first()).toHaveValue('')
 await expect(names.first()).toHaveAttribute('placeholder','Name this group')
 await names.first().fill('Motion')
 await names.last().fill('Rhythm')
 await names.last().press('Enter')
 await expect(p.getByRole('heading',{name:'Motion · Rhythm'})).toBeVisible()
 for (let i=0;i<2;i++) {
   await expect(p.getByText('Pin '+(i+1)+' of 2',{exact:false})).toBeVisible()
   for (const field of await p.locator('main textarea').all()) {
     if (i === 0) await field.fill('Test observation')
     else await expect(field).toHaveValue('Test observation')
   }
   await btn(p,'Next').click()
 }
 const reflections = p.getByRole('complementary',{name:'Your reflections'}).locator('details')
 await expect(reflections).toHaveCount(1)
 await expect(reflections).toContainText('Motion · Rhythm')
 await reflections.locator('summary').click()
 await reflections.getByLabel('Concept name (optional)').fill('Pulse')
 await p.locator('#answer').fill('I noticed recurring shapes')
 await p.locator('#answer').evaluate(e=>getSelection()!.setBaseAndExtent(e.firstChild!,10,e.firstChild!,26))
 await btn(p,'Link text').click()
 await p.getByRole('button',{name:/Pulse/}).click()
 await btn(p,'Link selection').click()
 if (retry) {
   await p.evaluate(()=>{
     Object.defineProperty(sessionStorage,'setItem',{configurable:true,value:()=>{throw new Error('Full')}})
   })
   await btn(p,'Complete week').click()
   await expect(p.locator('.summary-takeaway')).toContainText('I noticed recurring shapes')
   await p.evaluate(()=>Reflect.deleteProperty(sessionStorage,'setItem'))
   await btn(p,'Retry opening on board').click()
 } else await btn(p,'Complete week').click()
 await expect(p).toHaveURL(/result=completed/,{timeout:15000})
 await expect(p.getByRole('heading',{name:'3 weeks combined'})).toBeVisible()
 await expect(p.getByRole('link',{name:'Summary',exact:true})).toHaveAttribute('aria-current','page')
 await expect(p.locator('.summary-takeaway')).toContainText('I noticed recurring shapes')
 const summary=await p.evaluate(()=>{
   const key=Object.keys(sessionStorage).find(k=>k.startsWith('simulation:'))!
   return JSON.parse(sessionStorage.getItem(key)!)
 })
 expect(summary.reflectionState.pinReflections).toHaveLength(1)
 expect(summary.reflectionState.prioritizedGroups).toHaveLength(2)
 expect(summary.weeklyTakeaway.concepts).toEqual([{reflection:{kind:'pin',pinId:1},name:'Pulse'}])
 expect(summary.weeklyTakeaway.linkedPhrases).toEqual([
   {id:expect.any(String),wordingMode:'custom',start:10,end:26,reflections:[{kind:'pin',pinId:1}]}
 ])
 expect(summary.pins).toHaveLength(3)
 const weekStart = new URL(p.url()).searchParams.get('week')
 await p.getByRole('link',{name:'Board',exact:true}).click()
 await expect(p.getByRole('link',{name:'Board',exact:true})).toHaveAttribute('aria-current','page')
 await expect(p.getByRole('heading',{name:'3 weeks combined'})).toBeVisible()
 await p.goto(origin+'/reflection?week='+weekStart+'&simulation=true&review=true')
 await expect(p.locator('.summary-takeaway')).toContainText('I noticed recurring shapes')
})

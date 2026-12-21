import { chromium, expect } from '@playwright/test'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { emptyWeek, sorting } from '../app/_lib/store.ts'

const profile = mkdtempSync(join(tmpdir(),'friday-test-'))
const origin = 'http://127.0.0.1:3015'
const start = '2026-12-14'
let context, page
async function open() {
  context = await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true})
  page = context.pages()[0]
  page.setDefaultTimeout(6000)
  await page.route('**/*',route=>route.request().url().startsWith(origin+'/') ? route.continue() : route.abort())
  page.on('dialog',dialog=>dialog.accept())
  page.on('pageerror',error=>console.error(error.message))
  await page.goto(origin+'/?week='+start)
}
const click = name=>page.getByRole('button',{name,exact:true}).click()
async function restore(data) {
  await click('Data & backup')
  await page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await page.locator('dialog').waitFor({state:'hidden'})
}
try {
  await open()
  const week = emptyWeek(start)
  week.pins.push({id:1,arena_block_id:1,type:'Text',title:'Sample',source_url:null,image_url:null,created_at:start,active:true,category_id:null,rank:null})
  await restore({version:1,weeks:[week]})
  await click('Start reflection')
  await page.getByLabel('New category').fill('Color')
  await click('Create & assign')
  await click('Next')
  for (let i=0;i<2;i++) {
    await page.locator('.narrow button[aria-pressed=false]').click()
    await click('Next')
  }
  for(let i=0;i<3;i++) await page.locator('textarea').nth(i).fill('Answer '+i)
  await page.getByLabel('No',{exact:true}).check()
  await click('Exit')
  await page.getByText('Resume reflection').waitFor()
  await context.close()
  await open()
  await click('Resume reflection')
  await expect(page.locator('textarea').first()).toHaveValue('Answer 0')
  await click('Next')
  await page.locator('#answer').fill('Takeaway')
  await click('Complete week')
  await page.getByText('Review reflection').waitFor()
  await click('Data & backup')
  const pending = page.waitForEvent('download')
  await click('Export JSON')
  const data = JSON.parse(readFileSync(await (await pending).path(),'utf8'))
  await click('Clear local data')
  await page.getByText('Start reflection').waitFor()
  await restore(data)
  await page.getByText('Summary',{exact:true}).click()
  await page.getByText('Takeaway',{exact:true}).waitFor()
  console.log('Full workflow, restart, clear, restore passed')
  if(process.argv[2]) {
    const original = JSON.parse(readFileSync(process.argv[2],'utf8'))
    await restore(original)
    await click('Resume reflection')
    const latest = original.weeks.find(w=>w.start===start)
    await page.locator(sorting(latest).position>=0 ? '.sorting' : '#annotation').waitFor()
    await page.goto(origin+'/?week='+start)
    await click('Data & backup')
    const exported = page.waitForEvent('download')
    await click('Export JSON')
    const roundTrip = JSON.parse(readFileSync(await (await exported).path(),'utf8'))
    expect(roundTrip).toEqual(original)
    await page.goto(origin+'/?week=2026-12-07')
    await page.getByText('Review reflection').click()
    await page.locator('.sorting').waitFor()
    console.log('Legacy migration passed')
  }
} finally {
  await context?.close()
}

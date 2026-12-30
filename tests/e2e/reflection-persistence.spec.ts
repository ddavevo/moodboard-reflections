import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { emptyWeek } from '../../app/_lib/store.ts'

test('a saved reflection survives a browser restart and backup restore', async ({}, testInfo) => {
  test.setTimeout(90000)
  const profile = testInfo.outputPath('profile')
  const errors: string[] = []
  const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'
  const start = '2026-12-14'
  let context: BrowserContext | undefined
  let page: Page
  async function openBoard() {
    context = await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true})
    const page = context.pages()[0]
    page.setDefaultTimeout(6000)
    await page.route('**/*',route=>route.request().url().startsWith(origin+'/') ? route.continue() : route.abort())
    page.on('dialog',dialog=>dialog.accept())
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(origin+'/?week='+start)
    return page
  }
  const click = (name: string)=>page.getByRole('button',{name,exact:true}).click()
  async function restore(data: unknown) {
    await click('Data & backup')
    await page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
    await page.locator('dialog').waitFor({state:'hidden'})
  }
  try {
    page = await openBoard()
    const week = emptyWeek(start)
    week.pins.push({id:1,arena_block_id:1,type:'Text',title:'Sample',source_url:null,image_url:null,created_at:start,active:true,category_id:null,priorityRank:null})
    await restore({version:2,weeks:[week]})
    await click('Start reflection')
    await page.locator('[data-pin]').click()
    const next = page.getByRole('button',{name:'Continue',exact:true})
    await expect(next).toBeVisible()
    await expect(next).toBeDisabled()
    await click('Group selection')
    await expect(next).toBeEnabled()
    await page.getByLabel('Group name').fill('Color')
    await page.getByLabel('Group name').press('Enter')
    await click('Grid')
    await expect(page.locator('header [role=status]')).toHaveText('Saved')
    await click('Exit')
    await click('Resume reflection')
    await expect(page.locator('#board')).toHaveClass(/grid/)
    await expect(page.locator('.chip')).toContainText('Color')
    await click('Continue')
    await page.locator('main button[aria-pressed=false]').click()
    await click('Next')
    await page.locator('.narrow button[aria-pressed=false]').click()
    await click('Next')
    await expect(page.locator('main textarea')).toHaveCount(2)
    const observation = page.getByLabel('What stands out to you?')
    await observation.fill('Answer 0')
    await observation.press('Enter')
    await observation.pressSequentially('Second line')
    await expect(page.getByRole('button',{name:'Next'})).toBeDisabled()
    await page.getByLabel('What factors contribute to that?').fill('Contrast')
    await click('Exit')
    await page.getByText('Resume reflection').waitFor()
    await page.context().close()
    page = await openBoard()
    await click('Resume reflection')
    await expect(page.locator('main textarea').first()).toHaveValue('Answer 0\nSecond line')
    await expect(page.getByLabel('What factors contribute to that?')).toHaveValue('Contrast')
    await click('Next')
    const card = page.locator('.reflection-list summary')
    const name = page.getByLabel('Concept name (optional)')
    await card.click()
    await name.fill('Chroma')
    await name.press('Enter')
    await expect(page.getByRole('status')).toHaveText('Saved')
    await expect(page.getByRole('button',{name:'Complete week'})).toBeDisabled()
    await page.reload()
    await expect(card).toContainText('Chroma')
    await card.click()
    await name.clear()
    await click('Back')
    await click('Next')
    await expect(card).not.toContainText('Chroma')
    await card.click()
    await name.fill('Color contrast')
    await click('Exit')
    await click('Resume reflection')
    await expect(card).toContainText('Color contrast')
    await click('Insert Color contrast')
    await page.locator('#answer mark').dblclick()
    await page.getByLabel('Phrase wording').fill('Takeaway')
    await click('Complete week')
    const summary = page.getByRole('region',{name:'Reflection summary'})
    await expect(summary).toBeVisible()
    await click('Data & backup')
    const pending = page.waitForEvent('download')
    await click('Export JSON')
    const data = JSON.parse(readFileSync(await (await pending).path(),'utf8'))
    expect(data.weeks[0].weeklyTakeaway).toEqual({text:'Takeaway',linkedPhrases:[
      {id:expect.any(String),wordingMode:'custom',start:0,end:8,reflections:[{kind:'pin',pinId:1}]}
    ],concepts:[
      {reflection:{kind:'pin',pinId:1},name:'Color contrast'}
    ]})
    await click('Clear local data')
    await page.getByText('Start reflection').waitFor()
    await restore(data)
    await expect(summary).toBeVisible()
    await summary.getByRole('button',{name:'Takeaway', exact:true}).click()
    await expect(summary.getByText('Color contrast')).toBeVisible()
    await expect(summary.getByText('Contrast',{exact:true})).toBeVisible()
    await expect(summary.getByText('Answer 0 Second line')).toBeVisible()
    await expect(name).toHaveCount(0)
    await expect(page.getByLabel('Phrase wording')).toHaveCount(0)
    await expect(page.getByRole('button',{name:'Unlink'})).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await context?.close()
  }
})

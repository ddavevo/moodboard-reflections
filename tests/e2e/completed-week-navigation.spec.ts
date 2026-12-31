import { expect, test } from '@playwright/test'
import { emptyWeek } from '../../app/_lib/store.ts'

test('completed weeks open Summary and keep an explicit Board choice across week navigation', async ({page}) => {
  test.setTimeout(90000)
  const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'
  const weeks = ['2026-12-07','2026-12-14','2026-12-21'].map((start, i) => {
    const week = emptyWeek(start)
    week.pins = [{id:1, arena_block_id:1, title:'Sample', source_url:null, image_url:null,
      type:'Text', active:true, created_at:start, category_id:null, priorityRank:null,
      draft:{observation:'Contrast', contributingFactors:'Light'}}]
    if (i > 0) {
      week.completedAt = start+'T12:00:00.000Z'
      week.weeklyTakeaway = { text:'Week '+i, concepts:[] }
    } else week.savedScreen = 'sort'
    return week
  })
  const weekUrl = origin+'/?week='+weeks[1].start
  await page.goto(weekUrl)
  await page.getByRole('button',{name:'Profile'}).click()
  await page.getByRole('menuitem', {name: 'Manage data'}).click()
  await page.locator('input[type=file]').setInputFiles({name:'weeks.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,weeks}))})
  await page.getByRole('button', {name: 'Replace all weeks'}).click()
  const summary = page.getByRole('region',{name:'Reflection summary'})
  const link = (name:string) => page.getByRole('link',{name,exact:true})
  // Backup restore opens the most recent week.
  await expect(summary).toContainText('Week 2')
  await link('Previous week').click()
  await expect(summary).toContainText('Week 1')
  await expect(link('Review reflection')).toHaveCount(0)
  await page.getByRole('button',{name:'Open Sample'}).click()
  await link('Next week').click()
  await expect(summary).toContainText('Week 2')
  await expect(summary.getByRole('listitem')).toHaveCount(1)
  await link('Board').click()
  await link('Previous week').click()
  await expect(page).toHaveURL(weekUrl+'&view=board')
  await expect(link('Board')).toHaveAttribute('aria-current','page')
  await page.getByRole('button', {name: 'Browse weeks'}).click()
  await page.getByRole('combobox', {name: 'Jump to a saved week'}).click()
  await page.locator(`[role="option"][data-week="${weeks[2].start}"]`).click()
  await expect(page).toHaveURL(origin+'/?week='+weeks[2].start+'&view=board')
  await link('Summary').click()
  await expect(summary).toContainText('Week 2')
  for (const query of ['', '&review=true']) {
    await page.goto(origin+'/reflection?week='+weeks[1].start+query)
    await expect(page).toHaveURL(weekUrl+'&view=summary')
    await expect(summary).toContainText('Week 1')
  }
  await link('Previous week').click()
  await expect(page.getByRole('button',{name:'Resume reflection'})).toBeVisible()
  await expect(summary).toHaveCount(0)
  await page.goto(origin+'/reflection?week='+weeks[0].start+'&review=true')
  await expect(page.getByRole('button',{name:'Resume reflection'})).toBeVisible()
})

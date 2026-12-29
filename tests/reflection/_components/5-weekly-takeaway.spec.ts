import { test, expect } from '@playwright/test'
import { emptyWeek } from '../../../app/_lib/store.ts'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3000'

test('weekly writing keeps blank lines, selection, undo and phrase offsets across saves', async ({page, browserName}) => {
  test.setTimeout(60000)
  const week = emptyWeek('2026-12-14')
  week.pins = [{ id:1, arena_block_id:1, title:'Reference', source_url:null, image_url:null, type:'Text',
    active:true, created_at:week.start, category_id:null, priorityRank:null,
    draft:{observation:'Contrast',contributingFactors:'Scale'} }]
  week.pinGroups = [{ uid:'g', name:'Type', icon:0, priorityRank:1, pinIds:[1], prioritizedPinIds:[1] }]
  week.savedScreen = 'takeaway'
  week.weeklyTakeaway = { text:'Try scale.', concepts:[], linkedPhrases:[
    { id:'a', start:4, end:9, reflections:[{kind:'pin',pinId:1}] }
  ] }
  await page.goto(origin+'/?week='+week.start)
  page.on('dialog',dialog=>dialog.accept())
  const click = (name:string)=>page.getByRole('button',{name,exact:true}).click()
  await click('Data & backup')
  await page.locator('input[type=file]').setInputFiles({name:'week.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,weeks:[week]}))})
  await click('Resume reflection')
  const editor = page.locator('#answer')
  const phrase = editor.locator('mark')
  await expect(phrase).toHaveText('scale')
  await editor.focus()
  await editor.evaluate(e => getSelection()!.collapse(e.firstChild, 0))
  await page.keyboard.type('A')
  await expect(page.getByRole('status')).toHaveText('Saved')
  await page.keyboard.type('B')
  await expect(editor).toHaveText('ABTry scale.')
  await editor.evaluate(e => getSelection()!.collapse(e.lastChild, 1))
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.insertText('🌿 café')
  await expect(editor).toHaveText('ABTry scale.\n\n🌿 café')
  await page.keyboard.press('Enter')
  await click('Exit')
  await click('Resume reflection')
  await expect(phrase).toHaveText('scale')
  expect(await editor.textContent()).toBe('ABTry scale.\n\n🌿 café\n')
  await editor.evaluate(e => getSelection()!.collapse(e.firstChild, 0))
  await page.keyboard.type('Test')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(editor).toHaveText(/^ABTry/)
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(editor).toHaveText(/^TestABTry/)
  await editor.fill('')
  await expect(page.getByRole('button',{name:'Complete week'})).toBeDisabled()
  if (browserName === 'chromium') {
    await page.context().grantPermissions(['clipboard-read','clipboard-write'])
    await page.evaluate(async () => navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob(['<b>Free</b> writing'], {type:'text/html'}),
      'text/plain': new Blob(['Free writing'], {type:'text/plain'})
    })]))
    await editor.press('ControlOrMeta+v')
    await expect(editor).toHaveText('Free writing')
    await expect(editor.locator('b')).toHaveCount(0)
  } else await editor.fill('Free writing')
  await click('Back')
  await click('Next')
  await expect(editor).toHaveText('Free writing')
  await expect(phrase).toHaveCount(0)
})

test('insert, edit, inspect and unlink independent phrases', async ({page, browserName}) => {
  test.setTimeout(60000)
  const week = emptyWeek('2026-12-14')
  week.pins = [{ id:1, arena_block_id:1, title:'Reference', source_url:null, image_url:null, type:'Text',
    active:true, created_at:week.start, category_id:null, priorityRank:null,
    draft:{observation:'A small shift in the layout feels alive',contributingFactors:'Scale'} }]
  week.pinGroups = [{ uid:'g', name:'Type', icon:0, priorityRank:1, pinIds:[1], prioritizedPinIds:[1] }]
  week.savedScreen = 'takeaway'
  await page.goto(origin+'/?week='+week.start)
  page.on('dialog',dialog=>dialog.accept())
  const click = (name:string)=>page.getByRole('button',{name,exact:true}).click()
  await click('Data & backup')
  await page.locator('input[type=file]').setInputFiles({name:'week.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({version:2,weeks:[week]}))})
  await click('Resume reflection')
  const editor = page.locator('#answer')
  const cards = page.locator('.reflection-card summary')
  const blocks = editor.locator('mark')
  if (browserName === 'chromium') await cards.dragTo(editor)
  else await click('Insert A small shift in the…')
  await expect(blocks).toHaveText('A small shift in the…')
  await cards.click()
  await page.getByLabel('Concept name (optional)').fill('Movement')
  await click('Insert Movement')
  await expect(blocks).toHaveText(['A small shift in the…','Movement'])
  await blocks.first().dblclick()
  const wording = page.getByLabel('Phrase wording')
  await wording.fill('Playful rhythm')
  await wording.press('Enter')
  await expect(blocks).toHaveText(['Playful rhythm','Movement'])
  await blocks.last().dblclick()
  await wording.fill('Discard')
  await wording.press('Escape')
  await expect(blocks.last()).toHaveText('Movement')
  await click('Exit')
  await click('Resume reflection')
  await expect(blocks).toHaveText(['Playful rhythm','Movement'])
  await blocks.first().click()
  await expect(page.getByText('Supporting reflections')).toBeVisible()
  await expect(page.getByText('Scale',{exact:true})).toBeVisible()
  await click('Unlink')
  await expect(editor).toHaveText('Playful rhythm Movement')
  await expect(blocks).toHaveText('Movement')
  await blocks.press('F2')
  await wording.fill('my own words')
  await click('Exit')
  await click('Resume reflection')
  await expect(blocks).toHaveText('my own words')
  await expect(cards).toContainText('Movement')
  await editor.fill('Try today.')
  await editor.focus()
  await editor.evaluate(e => getSelection()!.collapse(e.firstChild, 4))
  await editor.press('ArrowRight')
  await editor.press('ArrowLeft')
  await click('Insert Movement')
  expect(await editor.textContent()).toBe('Try Movement today.')
  await page.keyboard.type('!')
  expect(await editor.textContent()).toBe('Try Movement! today.')
  await blocks.dblclick()
  await wording.press('Backspace')
  await wording.press('Enter')
  await expect(blocks).toHaveCount(0)
  await expect(editor).toHaveText('Try ! today.')
})

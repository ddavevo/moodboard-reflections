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

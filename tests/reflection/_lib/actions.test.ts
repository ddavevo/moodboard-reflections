import assert from 'node:assert/strict'
import test from 'node:test'
import 'fake-indexeddb/auto'
import { db, emptyWeek } from '../../../app/_lib/store.ts'
import { blank } from '../../../app/_lib/annotation.ts'
import { completeReflection, navigateReflection, savePinReflection, saveWeeklyTakeaway } from '../../../app/reflection/_lib/actions.ts'

test('only complete answers unlock the takeaway and late autosaves cannot overwrite them', async () => {
  const start = '2026-12-14'
  const screen = 'annotate:1'
  const week = emptyWeek(start)
  week.pins = [{
    id: 1, arena_block_id: 1, active: true, type: 'Text', title: 'Pattern',
    created_at: start, source_url: null, image_url: null, category_id: null, priorityRank: null
  }]
  week.pinGroups = [{ uid: 'color', name: 'Color', icon: 0, pinIds: [1], prioritizedPinIds: [1], priorityRank: 1 }]
  week.savedScreen = screen
  await db.weeks.put(week)
  const next = new FormData()
  next.set('direction', 'next')
  await navigateReflection(start, screen, next)
  assert.equal((await db.weeks.get(start))?.savedScreen, screen)
  assert.equal(await saveWeeklyTakeaway(start, { text: 'Too early', concepts: [] }), false)

  const draft = {
    creative_language: 'Contrast', why_effective: 'Clear hierarchy',
    how_to_expand: 'Try other colors', integrate: 0 as const, integrate_specifics: 'Old answer'
  }
  assert.equal(await savePinReflection(start, screen, draft), true)
  await navigateReflection(start, screen, next)
  assert.equal((await db.weeks.get(start))?.savedScreen, 'takeaway')
  assert.equal(await savePinReflection(start, screen, blank), false)
  assert.ok(await completeReflection(start, { text: '   ', concepts: [] }))
  assert.equal((await db.weeks.get(start))?.completedAt, null)
  assert.equal(await completeReflection(start, { text: 'Use contrast', concepts: [] }), null)
  const saved = await db.weeks.get(start)
  assert.ok(saved?.completedAt)
  assert.deepEqual(saved.weeklyTakeaway, { text: 'Use contrast', concepts: [] })
  assert.deepEqual(saved.pins[0].draft, { ...draft, integrate_specifics: '' })
})

test('group drafts survive backup and reordering while stale writes and incomplete takeaways are blocked', async () => {
  const { saveGroupReflection } = await import('../../../app/reflection/_lib/actions.ts')
  const { getReflectionState, restore, updateWeek } = await import('../../../app/_lib/store.ts')
  const start = '2026-12-21'
  const week = emptyWeek(start)
  week.pins = [1,2].map(id=>({id, arena_block_id:id, type:'Text', title:null, created_at:start,
    source_url:null, image_url:null, active:true, category_id:null, priorityRank:null,
    draft:{observation:'Color', contributingFactors:'Light'}}))
  week.pinGroups = ['a','b'].map((uid,i)=>({uid,name:uid,icon:i,priorityRank:i+1,pinIds:[1,2],prioritizedPinIds:[1,2]}))
  const a = 'group-reflection:a'
  const b = 'group-reflection:b'
  week.savedScreen = a
  await db.weeks.put(week)
  const next = new FormData()
  next.set('direction','next')
  const first = {observation:'Rhythm\nRepeats',differences:'Spacing'}
  assert.equal(await saveGroupReflection(start,a,first),true)
  await navigateReflection(start,a,next)
  for (const key of ['annotate:1:b','annotate:2:b']) {
    assert.equal((await db.weeks.get(start))?.savedScreen,key)
    await navigateReflection(start,key,next)
  }
  assert.equal((await db.weeks.get(start))?.savedScreen,b)
  assert.equal(await saveGroupReflection(start,a,{...first,observation:'Late'}),false)
  const partial = {observation:'Light',differences:'  '}
  await saveGroupReflection(start,b,partial)
  await navigateReflection(start,b,next)
  assert.equal((await db.weeks.get(start))?.savedScreen,b)
  await updateWeek(start, record=>{
    record.pinGroups!.reverse()[0].name = 'Renamed'
    record.savedScreen = 'takeaway'
  })
  await restore(JSON.parse(JSON.stringify({version:2,weeks:[await db.weeks.get(start)]})))
  const saved = (await db.weeks.get(start))!
  assert.deepEqual(saved.groupReflections,{a:first,b:partial})
  assert.equal(getReflectionState(saved).currentScreen,b)
  assert.ok(await completeReflection(start, { text: 'Too early', concepts: [] }))
  assert.equal(await saveGroupReflection(start,b,{...partial,differences:'Shadow'}),true)
  await navigateReflection(start,b,next)
  assert.equal((await db.weeks.get(start))?.savedScreen,'takeaway')
})

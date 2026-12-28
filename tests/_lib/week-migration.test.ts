import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { db, emptyWeek, restore, getReflectionState } from '../../app/_lib/store.ts'
import { backup } from '../../app/_lib/history.ts'

test('version 1 storage and JSON preserve group order, shared pins, drafts and progress', async () => {
  const start = '2026-12-14'
  const original = {
    start, saved: 'annotate:2', completedAt: null, takeaway: 'Try color',
    categories: [{ id: 1, name: 'Miscellaneous', is_misc: 1, rank: null }],
    pins: [1, 2].map(id => ({
      id, arena_block_id: id, type: 'Text', title: null, source_url: null, image_url: null,
      created_at: start, active: true, category_id: null, rank: null,
      draft: { why_effective: '', how_to_expand: '', integrate: null, integrate_specifics: '', creative_language: 'Answer ' + id }
    })),
    visual: [
      { uid: 'a', name: 'Color', icon: 0, ids: [1, 2], picks: [2, 1], rank: 1 },
      { uid: 'b', name: 'Shape', icon: 1, ids: [2], picks: [2], rank: 2 }
    ]
  }
  await db.delete()
  const old = new Dexie('friday-reflection')
  old.version(1).stores({ weeks: 'start', metadata: 'key' })
  await old.table('weeks').add(original)
  old.close()
  await db.open()

  const migrated = await db.weeks.get(start)
  assert.ok(migrated?.pinGroups)
  assert.equal(migrated.weeklyTakeaway, original.takeaway)
  assert.equal(migrated.savedScreen, original.saved)
  assert.deepEqual(migrated.pinGroups.map(group => group.prioritizedPinIds), [[2, 1], [2]])
  const { pinReflections } = getReflectionState(migrated)
  assert.deepEqual(pinReflections.map(item => item.pin.id), [2, 1])
  assert.deepEqual(pinReflections[0].draft, original.pins[1].draft)
  assert.equal(pinReflections[0].category, 'Color · Shape')

  await restore({ version: 1, weeks: [original] })
  assert.deepEqual(await db.weeks.get(start), migrated)
  const exported = backup.parse({ version: 2, weeks: [migrated] })
  await restore(JSON.parse(JSON.stringify(exported)))
  assert.deepEqual(await db.weeks.get(start), migrated)
  original.visual[0].picks = [3]
  await assert.rejects(restore({ version: 1, weeks: [original] }))
  assert.deepEqual(await db.weeks.get(start), migrated)
})

test('completed category-based summaries retain prioritized pins without rewriting the week',()=>{
  const week=emptyWeek('2026-12-14')
  week.completedAt=new Date().toISOString()
  week.categories.push({id:2,name:'Color',priorityRank:1,is_misc:0})
  week.pins.push({id:3,arena_block_id:3,active:true,type:'Text',title:'Sample',
    created_at:week.start,source_url:null,image_url:null,category_id:2,priorityRank:1})
  const reflectionState=getReflectionState(week)
  assert.equal(reflectionState.pinReflections[0].category,'Color')
  assert.equal(reflectionState.pinReflections[0].pin.id,3)
  assert.equal(week.pinGroups,undefined)
})

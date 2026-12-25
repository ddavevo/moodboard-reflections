import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { db, restore, getReflectionState } from '../app/_lib/store.ts'
import { backup } from '../app/_lib/history.ts'
import { blank } from '../app/_lib/annotation.ts'

test('version 1 storage and JSON preserve group order, shared pins, drafts and progress', async () => {
  const start = '2026-12-14'
  const original = {
    start, saved: 'annotate:2', completedAt: null, takeaway: 'Try color',
    categories: [{ id: 1, name: 'Miscellaneous', is_misc: 1, rank: null }],
    pins: [1, 2].map(id => ({
      id, arena_block_id: id, type: 'Text', title: null, source_url: null, image_url: null,
      created_at: start, active: true, category_id: null, rank: null,
      draft: { ...blank, creative_language: 'Answer ' + id }
    })),
    visual: [
      { uid: 'a', name: 'Color', icon: 0, ids: [1, 2], picks: [2, 1], rank: 1 },
      { uid: 'b', name: 'Shape', icon: 1, ids: [2], picks: [2], rank: 2 }
    ]
  }
  // Playwright can collect all test files in one process. Start the simulated
  // upgrade with a fresh fake IndexedDB even if another test already opened v2.
  await db.delete()
  const old = new Dexie('friday-reflection')
  old.version(1).stores({ weeks: 'start', metadata: 'key' })
  await old.weeks.add(original)
  old.close()
  await db.open()

  const migrated = await db.weeks.get(start)
  assert.equal(migrated.weeklyTakeaway, original.takeaway)
  assert.equal(migrated.savedScreen, original.saved)
  assert.deepEqual(migrated.pinGroups.map(group => group.prioritizedPinIds), [[2, 1], [2]])
  const { pinReflections } = getReflectionState(migrated)
  assert.deepEqual(pinReflections.map(item => item.pin.id), [2, 1])
  assert.equal(pinReflections[0].draft.creative_language, 'Answer 2')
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

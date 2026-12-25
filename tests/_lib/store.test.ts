import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import 'fake-indexeddb/auto'
import { emptyWeek, updateWeek, db } from '../../app/_lib/store.ts'


describe('Week storage', () => {

  it('New week starts with no pins', () => {
    const week = emptyWeek('2022-04-04');
    assert.equal(week.pins.length, 0);
  });

  it('Saving preserves data', async () => {
    const week = emptyWeek('2022-04-04');
    const pin = {
      arena_block_id: 123,
      type: 'Image',
      title: 'My test pin',
      source_url: null,
      image_url: null,
      created_at: '2022-04-04',
      id: 456,
      active: true,
      category_id: null,
      priorityRank: null
    };
    week.pins.push(pin);

    await db.weeks.put(week);
    const result = await db.weeks.get(week.start);
    assert.deepEqual(result, week);
  });

  it('updateWeek() changes only the requested week', async () => {
    const firstWeek = emptyWeek('2022-05-02')
    const secondWeek = emptyWeek('2022-05-09')
    await db.weeks.bulkPut([firstWeek, secondWeek])

    await updateWeek(secondWeek.start, week => {
      week.weeklyTakeaway = 'Explore typography'
    })

    assert.deepEqual(await db.weeks.get(firstWeek.start), firstWeek)
    assert.deepEqual(await db.weeks.get(secondWeek.start), {
      ...secondWeek, weeklyTakeaway: 'Explore typography'
    })
  })
})

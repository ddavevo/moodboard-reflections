// node --test tests/_lib/store.test.ts
// node --test tests/_lib/*
// npm test

/*
- [ • ] A new week starts with no pins.
- [ • ] Saving a week preserves its data.
- [ • ] Updating one week leaves another week unchanged.
- [ ] Reimporting pins preserves existing reflections.
*/

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import 'fake-indexeddb/auto'
import { blank } from '../../app/_lib/annotation.ts'
import { emptyWeek, updateWeek, importWeek, db } from '../../app/_lib/store.ts'


describe('Fetching dates', () => {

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

  it('updateWeek() leaves other weeks unchanged', async () => {
    const week1 = emptyWeek('2022-04-04');
    const week2 = emptyWeek('2022-04-11');
    const pin = {
      arena_block_id: 123,
      type: 'Image',
      title: 'My test pin',
      source_url: null,
      image_url: null,
      created_at: '2022-04-11',
      id: 456,
      active: true,
      category_id: null,
      priorityRank: null
    };

    await updateWeek(week2.start, week => {
      week.pins.push(pin);
    });

    await db.weeks.put(week1);
    await db.weeks.put(week2);
    const result1 = await db.weeks.get(week1.start);
    const result2 = await db.weeks.get(week2.start);

    assert.deepEqual(result1, week1);
    assert.deepEqual(result2, week2);

  })

  it('importWeek() preserves existing relfections', async () => {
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

    await importWeek(week.start, [pin]);

    const draft = {
      ...blank,
      creative_language: 'I love the typography'
    };

    await updateWeek(week.start, week => {
      week.pins[0].draft = draft;
    });

    await importWeek(week.start, [pin]);
    const result = await db.weeks.get(week.start);

    assert.deepEqual(result?.pins[0].draft, draft);
  });
});

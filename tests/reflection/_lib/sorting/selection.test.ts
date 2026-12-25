import assert from 'node:assert/strict'
import test from 'node:test'
import { reorder, toggle } from '../../../../app/reflection/_lib/sorting/selection.ts'

test('toggling a pin preserves the order of other selected pins', () => {
  const selected = [2, 0]
  assert.deepEqual(toggle(selected, 2), [0])
  assert.deepEqual(toggle(selected, 1), [2, 0, 1])
  assert.deepEqual(selected, [2, 0])
})

test('reordering moves a pin before its neighbor or to the end without duplicates', () => {
  const members = [2, 1, 0]
  assert.deepEqual(reorder(members, 0, 2), [0, 2, 1])
  assert.deepEqual(reorder(members, 2, 0), [1, 2, 0])
  assert.deepEqual(reorder(members, 1), [2, 0, 1])
  assert.deepEqual(reorder(members, 1, 1), [2, 1, 0])
  assert.deepEqual(members, [2, 1, 0])
})

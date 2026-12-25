import assert from 'node:assert/strict'
import test from 'node:test'
import { isValidSelection } from '../../app/_lib/selection.ts'

test('group and pin priorities require three choices when available', () => {
  for (const [available, allowed] of [[0, []], [1, [1]], [2, [1, 2]], [3, [3]], [5, [3]]] as const) {
    const counts = [0, 1, 2, 3, 4, 5].filter(count => isValidSelection(count, available))
    assert.deepEqual(counts, allowed, `available: ${available}`)
  }
})

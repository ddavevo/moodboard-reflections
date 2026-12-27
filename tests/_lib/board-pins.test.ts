import assert from 'node:assert/strict'
import test from 'node:test'
import { getBoardPins } from '../../app/_lib/board-pins.ts'

function pin(id: number, source_url: string | null) {
  return { id, arena_block_id: id, type: 'Link', title: 'Same title', source_url, image_url: null, created_at: '' }
}

test('a prioritized copy of the same X post appears once at the first position', () => {
  const first = pin(1, 'https://twitter.com/example/status/123?s=20')
  const other = pin(2, 'https://x.com/example/status/124')
  const copy = pin(3, 'https://x.com/example/status/123')
  assert.deepEqual(getBoardPins([first, other, copy], new Set([3])), [copy, other])
})

test('tracking parameters do not duplicate links and distinct content stays visible', () => {
  const first = pin(1, 'https://example.com/?id=1')
  const copy = pin(2, first.source_url + '&utm_source=test')
  const other = pin(3, 'https://example.com/?id=2')
  const pins = [first, other, pin(4, null), pin(5, null)]
  assert.deepEqual(getBoardPins([...pins, copy], new Set()), pins)
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { getGroupPrioritiesAndReflections } from '../../../app/_lib/store.ts'
import { getSummaryReflections } from '../../../app/reflection/_lib/reflection-summary.ts'

const pins = [1, 2, 3, 4].map(id => ({
  id, arena_block_id: id, type: 'Link', title: null, image_url: null,
  source_url: 'https://example.com', created_at: '', active: true, category_id: null,
  priorityRank: null, draft: { observation: String(id), contributingFactors: 'Color' }
}))
const groups = [['a', [2, 1]], ['b', [3, 2]]] as const
const collective = { observation: 'Texture', differences: 'Scale' }
const { binder } = getGroupPrioritiesAndReflections(pins, groups.map(([uid, ids], i) => ({
  uid, name: uid, icon: i, priorityRank: i + 1, pinIds: [...ids], prioritizedPinIds: [...ids]
})), { a: collective, b: collective }, true)
const a = { kind: 'group', groupUid: 'a' } as const
const b = { kind: 'group', groupUid: 'b' } as const
const shared = { kind: 'pin', pinId: 2 } as const

test('the collection preserves priority order, shared memberships and ungrouped answers without links', () => {
  const { sections, pinReflections } = getSummaryReflections(binder)
  assert.deepEqual(sections.map(section => section.items.map(item => item.pin.id)), [[2, 1], [3, 2], [4]])
  assert.deepEqual(pinReflections.map(item => item.pin.id), [2, 1, 3, 4])
})

test('a shared pin keeps both contexts without selecting either group reflection', () => {
  const { sections, pinReflections } = getSummaryReflections(binder, [shared])
  assert.deepEqual(sections.map(section => [section.uid, section.collective]), [['a', null], ['b', null]])
  assert.equal(pinReflections.length, 1)
  assert.deepEqual(pinReflections[0].draft, pins[1].draft)
})

test('a mixed linked phrase expands only the requested group and individual pins', () => {
  const { sections, pinReflections } = getSummaryReflections(binder, [a, { kind: 'pin', pinId: 3 }])
  assert.deepEqual(sections.map(section => section.collective?.uid), ['a', undefined])
  assert.deepEqual(pinReflections.map(item => item.pin.id), [2, 1, 3])
  assert.deepEqual(getSummaryReflections(binder, [b]).sections.map(section => section.uid), ['b'])
})

test('overlapping links keep both collective answers and count each pin once', () => {
  const { sections, pinReflections } = getSummaryReflections(binder, [b, shared, a])
  assert.deepEqual(sections.map(section => section.collective?.uid), ['a', 'b'])
  assert.deepEqual(pinReflections.map(item => item.pin.id), [2, 1, 3])
})

test('a missing reference does not expand the collection or hide a linked ungrouped pin', () => {
  const { sections } = getSummaryReflections(binder, [{ kind: 'pin', pinId: 99 }, { kind: 'pin', pinId: 4 }])
  assert.deepEqual(sections.map(section => section.name), ['Ungrouped'])
})

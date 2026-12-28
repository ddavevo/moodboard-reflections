import test from 'node:test'
import assert from 'node:assert/strict'
import { annotation, blank, isReflectionComplete } from '../../app/_lib/annotation.ts'

test('both pin answers require text and preserve line breaks through backup validation', () => {
  const draft = { observation: 'Layers\nwithin layers', contributingFactors: '  Contrast  ' }
  assert.equal(isReflectionComplete(blank), false)
  assert.equal(isReflectionComplete({ ...draft, observation: '  ' }), false)
  assert.equal(isReflectionComplete({ ...draft, contributingFactors: '\n' }), false)
  assert.equal(isReflectionComplete(draft), true)
  assert.deepEqual(annotation.parse(draft), draft)
  assert.equal(annotation.safeParse({ observation: 'Incomplete record' }).success, false)
})

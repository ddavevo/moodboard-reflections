import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cn } from '../../app/_lib/utils.ts'

test('compact button padding overrides the shared control spacing', () => {
  assert.equal(cn('px-control-x py-control', 'px-0 py-0.5'), 'px-0 py-0.5')
  assert.equal(cn('px-control-x py-control', 'p-3.5'), 'p-3.5')
})

test('theme sizes, colors and shadows can be overridden independently', () => {
  assert.equal(cn('text-sm text-primary', 'text-note'), 'text-primary text-note')
  assert.equal(cn('text-header text-muted-foreground', 'text-primary'), 'text-header text-primary')
  assert.equal(cn('rounded-field shadow-(--shadow-menu)', 'shadow-none rounded-xl'), 'shadow-none rounded-xl')
})

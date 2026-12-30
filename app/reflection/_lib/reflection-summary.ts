/**
 * Completed reflection selection
 *
 * Inputs: The Step 4 binder and optional references from a linked phrase, group or pin.
 * Outputs: Ordered sections for By group and unique pin reflections for All pins.
 * State and storage: Pure calculation. Leaves the saved week and binder unchanged.
 * Used by: ReflectionSummary.
 */
import type { ReflectionReference } from '../../_lib/history.ts'
import type { Binder } from './takeaway.ts'

export function getSummaryReflections(binder: Binder, reflections?: ReflectionReference[]) {
  const groupUids = new Set<string>()
  const pinIds = new Set<number>()
  for (const reflection of reflections ?? []) {
    if (reflection.kind === 'group') groupUids.add(reflection.groupUid)
    else pinIds.add(reflection.pinId)
  }

  // A pin link keeps each group context without selecting the group's answers.
  const sections = binder.flatMap(section => {
    if (!reflections || groupUids.has(section.uid)) return [section]
    const items = section.items.filter(item => pinIds.has(item.pin.id))
    return items.length ? [{ ...section, items, collective: null }] : []
  })
  const seen = new Set<number>()
  const pinReflections = sections.flatMap(section => section.items).filter(({ pin }) => {
    if (seen.has(pin.id)) return false
    seen.add(pin.id)
    return true
  })
  return { sections, pinReflections }
}

/**
 * Step 2 — PrioritizeGroups
 *
 * Lets the user choose which ones to explore.
 *
 * Receives:
 * - groups: Pin groups in display order. pins: Active items for their previews.
 * - onToggleGroupPriority: Optional choice handler.
 *
 * Manages:
 * - hasReachedLimit is calculated from group ranks. The parent owns the choices.
 *
 * Sends out:
 * - onToggleGroupPriority receives a one-based group number.
 *
 * Saves through:
 * - Reflection uses togglePriority(). ReflectionPractice works on local groups.
 *
 * Used by:
 * - Reflection and ReflectionPractice. GroupChoice renders one group and its pins
 *   for this list and ApplicationExamples. No state, refs or saves. It forwards clicks.
 */
import { colors } from '../../_lib/sorting/icons'
import { Button } from '@/app/_components/ui/button'
import { PinPreview } from '@/app/_components/pin-preview'
import type { Group } from '@/app/_lib/history'
import type { getReflectionState } from '@/app/_lib/store'

type Pins = ReturnType<typeof getReflectionState>['pins']

export function PrioritizeGroups({ groups, pins, onToggleGroupPriority }: {
  groups: Group[], pins: Pins,
  onToggleGroupPriority?: (id: number) => void
}) {
  const hasReachedLimit = groups.filter(pinGroup => pinGroup.priorityRank).length >= 3
  return <section data-slot="prioritize-groups" className="my-auto py-10">
    <p>Step 2 of 5</p>
    <h1 data-slot="group-priority-title" className="my-3 text-group-title text-balance">Choose {['', 'one group', 'one or two groups', 'three groups'][Math.min(groups.length, 3)]}</h1>
    {onToggleGroupPriority && <p>Select again to undo.</p>}
    <div data-slot="group-priority-options" className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {groups.map((pinGroup, i) => <div key={pinGroup.uid}>
        <GroupChoice pinGroup={pinGroup} pins={pins}
          disabled={!onToggleGroupPriority || hasReachedLimit && !pinGroup.priorityRank}
          onClick={() => onToggleGroupPriority?.(i + 1)} />
      </div>)}
    </div>
  </section>
}

export function GroupChoice({ pinGroup, pins, disabled, onClick }: {
  pinGroup: Group, pins: Pins, disabled?: boolean, onClick?: () => void
}) {
  return (
    <Button data-slot="group-priority-choice" size="lg" variant="secondary" className="w-full" aria-pressed={!!pinGroup.priorityRank} disabled={disabled}
      onClick={onClick}>
      <span className="text-subheading" style={{ color: colors[pinGroup.icon >> 3] }}>{'■▲◆●✚⬢★◐'[pinGroup.icon % 8]}</span>
      {pinGroup.priorityRank && ' ✓'} {pinGroup.name.trim() && pinGroup.name.trim() + ' ·'} {pinGroup.pinIds.length} {pinGroup.pinIds.length === 1 ? 'pin' : 'pins'}
      <span className="mt-2 grid grid-cols-3 gap-1">
        {pinGroup.pinIds.slice(0, 3).map(id => {
          const pin = pins.find(pinRecord => pinRecord.id === id)!
          return <span className="truncate" key={id}><PinPreview src={pin.image_url} title={pin.title || pin.type} /></span>
        })}
      </span>
    </Button>
  )
}

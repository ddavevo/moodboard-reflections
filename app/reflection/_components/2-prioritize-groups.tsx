/**
 * Step 2 — PrioritizeGroups
 *
 * Lets the user name groups and choose which ones to explore.
 *
 * Receives:
 * - groups: Pin groups in display order. pins: Active items for their previews.
 * - onToggleGroupPriority: Optional choice handler. onRenameGroup: Handler for editing a group name.
 *
 * Manages:
 * - hasReachedLimit is calculated from group ranks. The parent owns the choices.
 *
 * Sends out:
 * - onToggleGroupPriority receives a one-based group number. onRenameGroup receives the stable uid and name.
 *
 * Saves through:
 * - Reflection uses togglePriority() and updateWeek(). ReflectionReviewAndPractice works on local groups.
 *
 * Used by:
 * - Reflection and ReflectionReviewAndPractice
 */
import { PinPreview } from '../../_components/pin-preview'
import type { Group } from '../../_lib/history'
import type { getReflectionState } from '../../_lib/store'

type Pins = ReturnType<typeof getReflectionState>['pins']

export function PrioritizeGroups({ groups, pins, onToggleGroupPriority, onRenameGroup }: {
  groups: Group[], pins: Pins,
  onToggleGroupPriority?: (id: number) => void, onRenameGroup: (uid: string, name: string) => void
}) {
  const colors = ['#2464cf', '#8645c4', '#d45517', '#398142', '#c9336b', '#00837c', '#ab7507', '#494ba6']
  const hasReachedLimit = groups.filter(pinGroup => pinGroup.priorityRank).length >= 3
  return <section className="my-auto py-10">
    <p>Step 2 of 5</p>
    <h1 className="my-3">Choose {['', 'one group', 'one or two groups', 'three groups'][Math.min(groups.length, 3)]}</h1>
    {onToggleGroupPriority && <p>Name each prioritized group before continuing. Select again to undo.</p>}
    <div className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {groups.map((pinGroup, i) => <div key={pinGroup.uid}>
        <button className="secondary w-full" aria-pressed={!!pinGroup.priorityRank} disabled={!onToggleGroupPriority || hasReachedLimit && !pinGroup.priorityRank}
          onClick={() => onToggleGroupPriority?.(i + 1)}>
          <span style={{ color: colors[pinGroup.icon >> 3], fontSize: 20 }}>{'■▲◆●✚⬢★◐'[pinGroup.icon % 8]}</span>
          {pinGroup.priorityRank && ' ✓ ' + pinGroup.priorityRank} {pinGroup.name} · {pinGroup.pinIds.length} {pinGroup.pinIds.length === 1 ? 'pin' : 'pins'}
          <span className="mt-2 grid grid-cols-3 gap-1">
            {pinGroup.pinIds.slice(0, 3).map(id => {
              const pin = pins.find(pinRecord => pinRecord.id === id)!
              return <span className="truncate" key={id}><PinPreview src={pin.image_url} title={pin.title || pin.type} /></span>
            })}
          </span>
        </button>
        {onToggleGroupPriority && pinGroup.priorityRank && <label className="mt-2 block">Group name
          <input className="block w-full rounded border p-2" required defaultValue={pinGroup.name}
            onChange={e => onRenameGroup(pinGroup.uid, e.target.value)} placeholder="What connects these pins?" />
        </label>}
      </div>)}
    </div>
  </section>
}

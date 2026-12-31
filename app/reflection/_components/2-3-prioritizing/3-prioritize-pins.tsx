/**
 * Step 3 — PrioritizePins
 *
 * Shows the choices for the current group or the available groups.
 *
 * Receives:
 * - reflectionState: groups and prioritizedGroups describe the groups. currentGroup and currentGroupIndex locate the current one.
 * - reflectionState.prioritizedItems and reflectionState.prioritizationLimit describe the choices and limit.
 * - onTogglePinPriority: Optional form handler. readOnly: Whether to disable edits.
 *
 * Manages:
 * - hasReachedLimit compares the prioritizedItems count with the limit.
 *
 * Sends out:
 * - Calls onTogglePinPriority with FormData containing the chosen item's ID under pick.
 *
 * Saves through:
 * - Reflection forwards the form to togglePriority() in actions.ts. ReflectionPractice handles choices locally.
 *
 * Used by:
 * - Reflection and ReflectionPractice
 */
import { Button } from '@/app/_components/ui/button'
import type { getReflectionState } from '@/app/_lib/store'
import { PinPreview } from '@/app/_components/pin-preview'

type Props = {
  reflectionState: Pick<ReturnType<typeof getReflectionState>,
    'groups' | 'currentGroup' | 'currentGroupIndex' | 'prioritizedItems' |
    'prioritizationLimit' | 'prioritizedGroups'>
  onTogglePinPriority?: (data: FormData) => void
  readOnly?: boolean
}

export function PrioritizePins({ reflectionState, onTogglePinPriority, readOnly = false }: Props) {
  const {
    groups, currentGroup, currentGroupIndex, prioritizedItems, prioritizationLimit, prioritizedGroups
  } = reflectionState
  const hasReachedLimit = prioritizedItems.length === prioritizationLimit
  const count = ['zero','one','one or two','three'][prioritizationLimit]
  const heading = currentGroup
    ? `Choose ${count} ${prioritizationLimit === 1 ? 'pin' : 'pins'} from ${currentGroup.name}`
    : prioritizationLimit === 1 ? 'Choose one group' : `Choose ${count} groups`
  return <section data-slot="prioritize-pins" className="narrow my-auto py-10 [&_.placeholder]:text-[19px]">
    <p>{currentGroup ? `Step 3 of 5 · Group ${currentGroupIndex+1} of ${prioritizedGroups.length}` : 'Step 2 of 5'}</p>
    <h1 data-slot="pin-priority-title" className="my-3 text-[clamp(36px,4vw,54px)] text-balance wrap-anywhere">{prioritizationLimit ? heading : 'Sort at least one pin outside Miscellaneous'}</h1>
    {!prioritizationLimit ? <p>Go back and assign a pin to a new or existing group to continue.</p> : readOnly ? null :
      <p>{currentGroup ? 'Prioritize the pins you want to reflect on.' : 'Miscellaneous and empty groups are excluded.'} Select again to undo.</p>}
    <form data-slot="pin-priority-options" action={onTogglePinPriority} className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {currentGroup ? currentGroup.pins.map(pin => {
        const src = pin.image_url
        const title = pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
        return <Button data-slot="pin-priority-choice" key={pin.id} variant="choice" name="pick" value={pin.id}
          aria-pressed={!!pin.priorityRank} disabled={readOnly || hasReachedLimit && !pin.priorityRank}>
          <PinPreview src={src} title={title}/>
          <span className="mt-2 block truncate">{pin.priorityRank && '✓ '}{src && title}</span>
        </Button>
      }) : groups.map(c =>
        <Button data-slot="priority-group-option" key={c.id} variant="choice" name="pick" value={c.id}
          aria-pressed={!!c.priorityRank} disabled={readOnly || hasReachedLimit && !c.priorityRank}>
          <span className="block text-lg">{c.priorityRank && '✓ '}{c.name}</span>
          {c.pins.length} {c.pins.length===1?'pin':'pins'}
        </Button>)}
    </form>
  </section>
}

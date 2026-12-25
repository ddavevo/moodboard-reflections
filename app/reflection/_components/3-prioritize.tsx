/**
 * Step 3 — Prioritize
 *
 * Shows the choices for the current group or the available groups.
 *
 * Receives:
 * - state: groups and top describe the groups. group and groupIndex locate the current one.
 * - state.selected and state.maximum describe the choices and limit.
 * - submit: Optional form handler. readOnly: Whether to disable edits.
 *
 * Manages:
 * - full compares the selected count with the limit.
 *
 * Sends out:
 * - Calls submit with FormData containing the chosen item's ID under pick.
 *
 * Saves through:
 * - Reflection forwards the form to pick() in actions.ts. Walkthrough handles choices locally.
 *
 * Used by:
 * - Reflection and Walkthrough
 */
import type { sorting } from '../../_lib/store'
import { Preview } from '../../_components/preview'

export function Prioritize({state,submit,readOnly=false}:{submit?:(data:FormData)=>void,readOnly?:boolean,state:Pick<ReturnType<typeof sorting>,'groups'|'group'|'groupIndex'|'selected'|'maximum'|'top'>}) {
  const {groups,group,groupIndex,selected,maximum,top} = state
  const full = selected.length === maximum
  const count = ['zero','one','one or two','three'][maximum]
  const heading = group
    ? `Choose ${count} ${maximum === 1 ? 'pin' : 'pins'} from ${group.name}`
    : maximum === 1 ? 'Choose one category' : `Choose ${count} categories`
  return <section className="narrow my-auto py-10">
    <p>{group ? `Step 3 of 5 · Group ${groupIndex+1} of ${top.length}` : 'Step 2 of 5'}</p>
    <h1 className="my-3">{maximum ? heading : 'Sort at least one pin outside Miscellaneous'}</h1>
    {!maximum ? <p>Go back and assign a pin to a new or existing category to continue.</p> : readOnly ? null :
      <p>{group ? 'Select the pins you want to reflect on.' : 'Miscellaneous and empty categories are excluded.'} Select again to undo.</p>}
    <form action={submit} className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {group ? group.pins.map(pin => {
        const src = pin.image_url
        const title = pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
        return <button key={pin.id} className="secondary" name="pick" value={pin.id}
          aria-pressed={!!pin.rank} disabled={readOnly || full && !pin.rank}>
          <Preview src={src} title={title}/>
          <span className="mt-2 block truncate">{pin.rank && `✓ ${pin.rank}`}{pin.rank && src && ' · '}{src && title}</span>
        </button>
      }) : groups.map(c =>
        <button key={c.id} className="secondary" name="pick" value={c.id}
          aria-pressed={!!c.rank} disabled={readOnly || full && !c.rank}>
          <span className="block text-lg">{c.rank && `✓ ${c.rank} · `}{c.name}</span>
          {c.pins.length} {c.pins.length===1?'pin':'pins'}
        </button>)}
    </form>
  </section>
}

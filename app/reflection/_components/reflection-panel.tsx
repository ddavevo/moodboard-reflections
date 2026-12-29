/**
 * ReflectionPanel — Step 5 reading companion
 *
 * Shows Step 4 answers in binder order beside the weekly writing space.
 *
 * Receives:
 * - destinations: Pin visits and group reflections from the current binder.
 *
 * Manages:
 * - query filters the cards. Native details elements manage expansion. No refs.
 *
 * Sends out:
 * - Read-only cards with pin previews and both answers. No callbacks.
 *
 * Saves through:
 * - Nothing. Search and expansion are local to this screen.
 *
 * Used by:
 * - Reflection and ReflectionReviewAndPractice through TakeawayFields.
 */
import { Fragment, useState } from 'react'
import { PinPreview } from '../../_components/pin-preview'
import type { getReflectionState } from '../../_lib/store'

type Destinations = ReturnType<typeof getReflectionState>['destinations']

export function ReflectionPanel({ destinations }: { destinations: Destinations }) {
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  // Shared pins have several binder visits but only one reflection.
  const reflections = destinations.filter(item => !item.repeated).map(item => {
    const group = item.kind === 'group'
    const pins = group ? item.items.map(entry => entry.pin) : [item.pin]
    const context = group ? item.name : item.category
    const answers = group ? [
      ['What do you notice when looking at these together?', item.draft.observation],
      ['How do these references approach it differently?', item.draft.differences]
    ] : 'observation' in item.draft ? [
      ['What stands out to you?', item.draft.observation],
      ['What factors contribute to that?', item.draft.contributingFactors]
    ] : [
      ['Creative language or decision', item.draft.creative_language],
      ['Why it works or doesn’t', item.draft.why_effective],
      ['How to expand or improve it', item.draft.how_to_expand],
      ['Integrate into my work?', item.draft.integrate ? item.draft.integrate_specifics : 'No']
    ]
    return { key: item.key, group, context, pins, answers }
  }).filter(({context, pins, answers}) =>
    [context, ...answers.map(([, answer]) => answer), ...pins.map(pin => pin.title)]
      .some(value => value?.toLowerCase().includes(search)))

  return <aside className="reflection-panel" aria-label="Your reflections">
    <div className="flex items-center justify-between">
      <h2>Your reflections</h2>
      <span className="text-stone-600" aria-live="polite">{reflections.length} {reflections.length === 1 ? 'reflection' : 'reflections'}</span>
    </div>
    <input type="search" aria-label="Search reflections" placeholder="Search reflections"
      className="w-full bg-white" value={query} onChange={event => setQuery(event.target.value)}
      onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} />
    <div className="reflection-list">
      {!reflections.length && <p>{search ? 'No matching reflections. Try another search.' : 'No reflections this week.'}</p>}
      {reflections.map(({key, group, context, pins, answers}) =>
        <details key={key}>
          <summary>
            <span className="reflection-previews">
              {pins.map(pin => <span key={pin.id}>
                <PinPreview src={pin.image_url} title={pin.title || pin.type} />
              </span>)}
            </span>
            <span>
              <span className="block text-xs text-stone-600">{group ? 'Group' : 'Pin'} · {context}</span>
              <span className="reflection-excerpt">{answers[0][1]}</span>
            </span>
          </summary>
          <dl>
            {answers.map(([question, answer]) => <Fragment key={question}>
              <dt>{question}</dt>
              <dd>{answer}</dd>
            </Fragment>)}
          </dl>
        </details>)}
    </div>
  </aside>
}

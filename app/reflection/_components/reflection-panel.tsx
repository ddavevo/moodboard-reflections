/**
 * ReflectionPanel — Step 5 reading companion
 *
 * Shows Step 4 answers in binder order beside the weekly writing space.
 *
 * Receives:
 * - concepts: Optional names for the week. busy locks edits and readOnly hides controls.
 * - destinations: Pin visits and group reflections from the current binder.
 *
 * Manages:
 * - query filters cards. editingKey keeps a search match visible during renaming. Native details elements manage expansion. No refs.
 *
 * Sends out:
 * - onChangeConcepts returns the updated names without changing Step 4 answers.
 *
 * Saves through:
 * - TakeawayFields forwards changes to the weekly draft or temporary practice state.
 *
 * Used by:
 * - Reflection and ReflectionReviewAndPractice through TakeawayFields.
 */
import { Fragment, useState } from 'react'
import { PinPreview } from '../../_components/pin-preview'
import { reflectionKey, type ReflectionReference, type TakeawayDraft } from '../../_lib/history'
import type { getReflectionState } from '../../_lib/store'

export type Destinations = ReturnType<typeof getReflectionState>['destinations']

type Concepts = TakeawayDraft['concepts']

export function ReflectionPanel({ destinations, concepts, busy, readOnly, onChangeConcepts }: {
  destinations: Destinations
  concepts: Concepts
  busy: boolean
  readOnly: boolean
  onChangeConcepts: (concepts: Concepts) => void
}) {
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const names = new Map(concepts.map(({ reflection, name }) => [reflectionKey(reflection), name]))

  function changeConceptName(reflection: ReflectionReference, name: string) {
    const remaining = concepts.filter(item => reflectionKey(item.reflection) !== reflectionKey(reflection))
    onChangeConcepts(name.trim() ? [...remaining, { reflection, name }] : remaining)
  }

  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  // Shared pins have several binder visits but only one reflection.
  const reflections = destinations.filter(item => !item.repeated).map(item => {
    const group = item.kind === 'group'
    const reflection: ReflectionReference = group
      ? { kind: 'group', groupUid: item.uid }
      : { kind: 'pin', pinId: item.pin.id }
    const key = reflectionKey(reflection)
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
    return { key, reflection, name: names.get(key) ?? '', group, context, pins, answers }
  }).filter(({key, name, context, pins, answers}) =>
    key === editingKey || [name, context, ...answers.map(([, answer]) => answer), ...pins.map(pin => pin.title)]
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
      {reflections.map(({key, reflection, name, group, context, pins, answers}) =>
        <details key={key}>
          <summary>
            <span className="reflection-previews">
              {pins.map(pin => <span key={pin.id}>
                <PinPreview src={pin.image_url} title={pin.title || pin.type} />
              </span>)}
            </span>
            <span>
              <span className="block text-xs text-stone-600">{group ? 'Group' : 'Pin'} · {context}</span>
              {name && <strong className="mt-1 block">{name}</strong>}
              <span className="reflection-excerpt">{answers[0][1]}</span>
              {!readOnly && !name && <span className="concept-hint">+ Name concept</span>}
            </span>
          </summary>
          {!readOnly && <label className="block px-4 pt-4 text-xs text-stone-600">
            Concept name (optional)
            <input className="mt-1 block w-full bg-white text-stone-900" autoComplete="off"
              value={name} disabled={busy} placeholder="Name this concept"
              onFocus={() => setEditingKey(key)}
              onBlur={() => setEditingKey(null)}
              onChange={event => changeConceptName(reflection, event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
              }} />
          </label>}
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

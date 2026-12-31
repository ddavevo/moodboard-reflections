/**
 * ReflectionRows — Saved answers beside their visual references
 *
 * Receives: Selected sections, unique pinReflections, the full binder for shared
 * memberships, weekly concepts, the byGroup view and the directly opened group UID.
 * State and refs: None. The parent owns selection and navigation.
 * Output: onEnlarge sends the pin and its triggering button to ReflectionSummary.
 * Group reflections followed by individual pin reflections and source links.
 * Save path: None. Reads the completed week without editing it.
 * Used by: ReflectionSummary.
 */
import { PinPreview } from '../../../_components/pin-preview'
import { reflectionKey, type TakeawayDraft } from '../../../_lib/history'
import type { Binder } from '../../_lib/takeaway'
import { Mark } from '../mark'

type Section = Binder[number]
type PinReflection = Section['items'][number]

export function ReflectionRows({ sections, pinReflections, binder, concepts, byGroup, selectedGroupUid, onEnlarge }: {
  sections: Binder
  pinReflections: PinReflection[]
  binder: Binder
  concepts: TakeawayDraft['concepts']
  byGroup: boolean
  selectedGroupUid?: string
  onEnlarge: (pin: PinReflection['pin'], button: HTMLButtonElement) => void
}) {
  const names = new Map(concepts.map(({ reflection, name }) => [reflectionKey(reflection), name]))

  function groupReflection({ uid, name, icon, collective }: Section) {
    const label = name || 'Unnamed group'
    const concept = collective && names.get(reflectionKey({ kind: 'group', groupUid: uid }))
    return <div data-slot="summary-group-answers" className="summary-collective" key={uid}>
      <h3>{icon !== null && <Mark icon={icon} />}{label}</h3>
      {concept && concept !== label && <div data-slot="summary-concept" className="summary-concept">{concept}</div>}
      {collective && <dl>
        <dt>What do you notice when looking at these together?</dt><dd>{collective.draft.observation}</dd>
        <dt>How do these references approach it differently?</dt><dd>{collective.draft.differences}</dd>
      </dl>}
    </div>
  }

  function pinReflection({ pin, draft }: PinReflection) {
    const title = pin.title?.trim() || pin.type
    const concept = names.get(reflectionKey({ kind: 'pin', pinId: pin.id }))
    const groups = binder.filter(section => section.items.some(item => item.pin.id === pin.id))
    return <article data-slot="summary-pin-row" key={pin.id} className="summary-row">
      <figure>
        <PinPreview src={pin.image_url} title={title} onEnlarge={button => onEnlarge(pin, button)} />
        {pin.source_url && <a href={pin.source_url} rel="noreferrer" target="_blank">
          {new URL(pin.source_url).hostname} ↗
        </a>}
      </figure>
      <div>
        <h4>{!byGroup && groups.map(({ uid, icon, name }) => icon !== null &&
          <span key={uid} title={name || 'Unnamed group'}><Mark icon={icon} /></span>)}
          <span className="summary-title">{title}</span>
        </h4>
        {concept && concept !== title && <div data-slot="summary-concept" className="summary-concept">{concept}</div>}
        {'observation' in draft ? <dl>
          <dt>What stands out to you?</dt><dd>{draft.observation}</dd>
          <dt>What factors contribute to that?</dt><dd>{draft.contributingFactors}</dd>
        </dl> : <dl>
          <dt>Creative language or decision</dt><dd>{draft.creative_language}</dd>
          <dt>Why it works or doesn’t</dt><dd>{draft.why_effective}</dd>
          <dt>How to expand or improve it</dt><dd>{draft.how_to_expand}</dd>
          <dt>Integrate into my work?</dt><dd>{draft.integrate ? 'Yes — '+draft.integrate_specifics : 'No'}</dd>
        </dl>}
      </div>
    </article>
  }

  return <div data-slot="summary-rows" className="summary-rows">
    {byGroup ? sections.map(section => <section key={section.uid}>
      {groupReflection(section)}
      {section.items.map(pinReflection)}
    </section>) : <>
      {sections.filter(section => section.collective || section.uid === selectedGroupUid).map(groupReflection)}
      {pinReflections.map(pinReflection)}
    </>}
  </div>
}

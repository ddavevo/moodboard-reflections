/**
 * ReflectionSummary — Completed reflection
 *
 * Brings the week's takeaway, chosen groups and answers together.
 *
 * Receives:
 * - reflectionState: prioritizedGroups contains ranked groups and pinReflections contains one reflection per chosen pin.
 * - weeklyTakeaway: The weekly text from the saved record or practice run.
 *
 * Sends out:
 * - Renders the recap, group reflections by UID and individual pins including ungrouped drafts.
 *
 * Used by:
 * - WeeklyBoard and ReflectionReviewAndPractice
 */
import type { getReflectionState } from '../../_lib/store'
import { PinPreview } from '../../_components/pin-preview'

export function ReflectionSummary({reflectionState,weeklyTakeaway}:{
  reflectionState:Pick<ReturnType<typeof getReflectionState>,'pinReflections'|'prioritizedGroups'|'groupReflections'>, weeklyTakeaway:string
}) {
  const sections = reflectionState.prioritizedGroups.map(group => ({
    ...group, notes: reflectionState.pinReflections.filter(note => group.prioritizedPinIds.includes(note.pin.id)),
    collective: group.prioritizedPinIds.length >= 2 ? reflectionState.groupReflections?.[group.uid] : undefined
  }))
  const ungrouped = reflectionState.pinReflections.filter(note => note.pin.category_id === 0)
  return <section className="recap py-10">
    <h2>My takeaway</h2>
    <div className="whitespace-pre-wrap text-xl leading-relaxed">{weeklyTakeaway}</div>
    {reflectionState.pinReflections.some(({draft}) => 'integrate' in draft) && <>
    <h2>What I want to integrate</h2>
    <ul className="space-y-3">
      {reflectionState.pinReflections.map(({pin,category,draft})=>'integrate' in draft &&
        <li key={pin.id} className="grid gap-1 sm:grid-cols-2">
          <a href={'#pin-'+pin.id} className="underline underline-offset-4">{category} · {pin.title || pin.type}</a>
          <span className="whitespace-pre-wrap">{draft.integrate ? 'Yes — '+draft.integrate_specifics : 'No'}</span>
        </li>)}
    </ul>
    </>}
    {[...sections, ...(ungrouped.length ? [{id:0, name:'Ungrouped', notes:ungrouped, collective:undefined}] : [])].map(category=><section key={category.id}>
      <h2>{category.name}</h2>
      {category.collective && <dl className="whitespace-pre-wrap mb-6">
        <dt>What do you notice when looking at these together?</dt><dd>{category.collective.observation}</dd>
        <dt>How do these references approach it differently?</dt><dd>{category.collective.differences}</dd>
      </dl>}
      {category.notes.map(({pin,draft})=>{
        const src = pin.image_url
        const title = pin.title || pin.type
        return <article key={pin.id} id={pin.category_id===category.id?'pin-'+pin.id:undefined} className="grid gap-7 border-t border-stone-200 py-7 sm:grid-cols-2">
          <figure>
            <PinPreview src={src} title={title}/>
            {src && <figcaption className="mt-3">{title}</figcaption>}
            {pin.source_url && <a href={pin.source_url} rel="noreferrer" target="_blank" className="underline">{new URL(pin.source_url).hostname} ↗</a>}
          </figure>
          {'observation' in draft ? <dl className="whitespace-pre-wrap">
            <dt>What stands out to you?</dt><dd>{draft.observation}</dd>
            <dt>What factors contribute to that?</dt><dd>{draft.contributingFactors}</dd>
          </dl> : <dl>
            <dt>Creative language or decision</dt><dd>{draft.creative_language}</dd>
            <dt>Why it works or doesn’t</dt><dd>{draft.why_effective}</dd>
            <dt>How to expand or improve it</dt><dd>{draft.how_to_expand}</dd>
            <dt>Integrate into my work?</dt><dd>{draft.integrate ? 'Yes — '+draft.integrate_specifics : 'No'}</dd>
          </dl>}
        </article>
      })}
    </section>)}
  </section>
}

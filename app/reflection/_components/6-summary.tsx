/**
 * Summary — Completed reflection
 *
 * Brings the week's takeaway, chosen groups and answers together.
 *
 * Receives:
 * - state: top contains ranked groups and notes contains one reflection per chosen pin.
 * - takeaway: The weekly text from the saved record or practice run.
 *
 * Sends out:
 * - Renders the recap and links to individual pins.
 *
 * Used by:
 * - Board and Walkthrough
 */
import type { sorting } from '../../_lib/store'
import { Preview } from '../../_components/preview'

export function Summary({state,takeaway}:{
  state:Pick<ReturnType<typeof sorting>,'notes'|'top'>, takeaway:string
}) {
  return <section className="recap py-10">
    <h2>My takeaway</h2>
    <div className="whitespace-pre-wrap text-xl leading-relaxed">{takeaway}</div>
    <h2>What I want to integrate</h2>
    <ul className="space-y-3">
      {state.notes.map(({pin,category,draft})=>
        <li key={pin.id} className="grid gap-1 sm:grid-cols-2">
          <a href={'#pin-'+pin.id} className="underline underline-offset-4">{category} · {pin.title || pin.type}</a>
          <span className="whitespace-pre-wrap">{draft.integrate ? 'Yes — '+draft.integrate_specifics : 'No'}</span>
        </li>)}
    </ul>
    {state.top.map(category=><section key={category.id}>
      <h2>{category.name}</h2>
      {state.notes.filter(n=>category.pins.some(p=>p.id===n.pin.id && p.rank)).map(({pin,draft})=>{
        const src = pin.image_url
        const title = pin.title || pin.type
        return <article key={pin.id} id={pin.category_id===category.id?'pin-'+pin.id:undefined} className="grid gap-7 border-t border-stone-200 py-7 sm:grid-cols-2">
          <figure>
            <Preview src={src} title={title}/>
            {src && <figcaption className="mt-3">{title}</figcaption>}
            {pin.source_url && <a href={pin.source_url} rel="noreferrer" target="_blank" className="underline">{new URL(pin.source_url).hostname} ↗</a>}
          </figure>
          <dl>
            <dt>Creative language or decision</dt><dd>{draft.creative_language}</dd>
            <dt>Why it works or doesn’t</dt><dd>{draft.why_effective}</dd>
            <dt>How to expand or improve it</dt><dd>{draft.how_to_expand}</dd>
            <dt>Integrate into my work?</dt><dd>{draft.integrate ? 'Yes — '+draft.integrate_specifics : 'No'}</dd>
          </dl>
        </article>
      })}
    </section>)}
  </section>
}

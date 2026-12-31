/**
 * ReflectionBinder and GroupFields — Step 4 navigation and comparison
 *
 * Inputs: Ordered sections with group icons, active bookmark and draft, navigation and edit callbacks.
 * State: The nav ref keeps the active row visible. Each thumbnail tracks load failure. GroupFields tracks the enlarged reference.
 * Outputs: Destination keys, group names and group answers. The parent owns autosave or practice state.
 * Used by: ReflectOnPin and ReflectionPractice.
 */
import { Input } from '@/app/_components/ui/input'
import { Textarea } from '@/app/_components/ui/textarea'
import { Button } from '@/app/_components/ui/button'
import { useEffect, useRef, useState } from 'react'
import { Mark } from '../mark'
import { PinPreview } from '../../../_components/pin-preview'
import type { GroupReflectionDraft } from '../../../_lib/annotation'
import type { getReflectionState } from '../../../_lib/store'

type State = ReturnType<typeof getReflectionState>
export type Destination = State['destinations'][number]
type PinEntry = Extract<Destination, {kind:'pin'}>

function title(pin: PinEntry['pin']) {
  return pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
}

function Thumbnail({pin}: {pin: PinEntry['pin']}) {
  const [failed, setFailed] = useState(false)
  if (pin.image_url && !failed) return <img alt="" src={pin.image_url} onError={() => setFailed(true)} />
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-label={pin.type}>
    {pin.source_url ? <path d="M10 14l4-4M8 11l-2 2a4 4 0 005 6l3-3M16 13l2-2a4 4 0 00-5-6l-3 3"/> :
      <path d="M5 3h10l4 4v14H5z M9 11h6M9 15h6"/>}
  </svg>
}

export function ReflectionBinder({binder, active, disabled, onJump, onRenameGroup}: {
  binder: State['binder'], active: string, disabled: boolean, onJump: (key:string)=>void
  onRenameGroup: (uid:string, name:string)=>void
}) {
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
  }, [active])
  function row(item: Destination) {
    const label = item.kind === 'pin' ? title(item.pin) : 'Reflect on group'
    return <Button data-slot="binder-entry" type="button" variant="secondary" key={item.key} title={label}
      aria-current={item.key === active ? 'step' : undefined} disabled={disabled} onClick={()=>onJump(item.key)}>
      {item.kind === 'pin' ? <Thumbnail pin={item.pin}/> : <span aria-hidden>↳</span>}
      <span className="truncate">{label}</span>
      <span aria-label={item.complete ? 'Complete' : 'Incomplete'}>{item.complete ? '✓' : '○'}</span>
    </Button>
  }
  return <nav data-slot="reflection-binder" ref={nav} className="binder" aria-label="Reflection binder">
    {binder.map(section=><section key={section.uid}>
      <h2 className="mb-2 flex items-center gap-2 font-semibold wrap-anywhere">
        {section.icon != null && <Mark icon={section.icon}/>}
        {section.icon == null ? <span>{section.name}</span> :
          <Input data-slot="binder-group-name" className="flex-1"
            aria-label="Group name" placeholder="Name this group" defaultValue={section.groupName}
            disabled={disabled} onChange={e=>onRenameGroup(section.uid, e.target.value)}
            onKeyDown={e=>{
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}/>}
      </h2>
      {section.items.map(row)}
      {section.collective && row(section.collective)}
    </section>)}
  </nav>
}

export function GroupFields({item, draft, disabled, onEdit}: {
  item: Extract<Destination, {kind:'group'}>, draft: GroupReflectionDraft,
  disabled: boolean, onEdit: (draft: GroupReflectionDraft)=>void
}) {
  const [expanded, setExpanded] = useState<number | null>(null)
  return <div className="py-6">
    <p>Step 4 of 5 · Collective reflection</p>
    <h1 data-slot="group-reflection-title" className="mt-2 mb-6">{item.name}</h1>
    <div data-slot="group-comparison" className="comparison">
      <section aria-label="References and individual reflections">
        {item.items.map(({pin,draft: note})=>{
          const enlarged = expanded === pin.id
          return <article data-slot="group-reference" data-expanded={enlarged} key={pin.id}>
            <div data-slot="group-reference-preview">
              <Button data-slot="resize-reference" type="button" variant="secondary" aria-label={'Resize reference ' + title(pin)}
                aria-expanded={enlarged} onClick={()=>setExpanded(enlarged ? null : pin.id)}>
                <PinPreview src={pin.image_url} title={title(pin)}/>
              </Button>
              {pin.source_url && <a className="underline" href={pin.source_url} target="_blank" rel="noreferrer">Open source ↗</a>}
            </div>
            <dl data-slot="group-reference-notes">
              {'observation' in note ? <>
                <dt>What stands out</dt><dd>{note.observation || 'No note yet'}</dd>
                <dt>Contributing factors</dt><dd>{note.contributingFactors || 'No note yet'}</dd>
              </> : <>
                <dt>Creative decision</dt><dd>{note.creative_language}</dd>
                <dt>Effectiveness</dt><dd>{note.why_effective}</dd>
                <dt>How to expand</dt><dd>{note.how_to_expand}</dd>
                <dt>Integration</dt><dd>{note.integrate === 1 ? note.integrate_specifics : note.integrate === 0 ? 'No' : '—'}</dd>
              </>}
            </dl>
          </article>
        })}
      </section>
      <fieldset data-slot="group-answers" disabled={disabled} className="grid min-w-0 gap-5">
        <label>What do you notice when looking at these together?
          <Textarea data-slot="group-answer" className="mt-1.5" required rows={6} value={draft.observation} onChange={e=>onEdit({...draft, observation:e.target.value})}/>
        </label>
        <label>How do these references approach it differently?
          <Textarea data-slot="group-answer" className="mt-1.5" required rows={6} value={draft.differences} onChange={e=>onEdit({...draft, differences:e.target.value})}/>
        </label>
      </fieldset>
    </div>
  </div>
}

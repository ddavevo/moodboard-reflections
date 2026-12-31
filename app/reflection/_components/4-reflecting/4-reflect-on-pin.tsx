/**
 * Step 4 — ReflectOnPin
 *
 * Collects one pin or group draft. The binder lists every destination and flushes edits before jumps.
 *
 * Receives:
 * - weekStart: Monday identifying the week. item: Current destination. binder: Ordered sections.
 * - number and total: Position and length of the pin sequence. ReflectFields receives a preview URL or null.
 * - ReflectFields takes item, number, total and src plus draft, onEdit and leaving from its
 *   parent.
 *
 * Manages:
 * - draft holds answers. status reports saves and leaving guards navigation.
 * - groupNamesRef holds pending renames by UID. timerRef delays writes and revisionRef keeps stale responses from changing the status.
 *
 * Sends out:
 * - ReflectFields calls onEdit with changed answers. ReflectOnPin saves before moving or exiting.
 *
 * Saves through:
 * - updateWeek() saves group names. savePinReflection() or saveGroupReflection() writes answers and moveReflection() changes the bookmark in actions.ts.
 *
 * Used by:
 * - PinQuestion renders a prompt and answer for ReflectFields and ApplicationExamples.
 *   It forwards text edits when supplied and has no state, refs or saves.
 * - Reflection renders ReflectOnPin. ReflectionPractice also uses ReflectFields.
 */
'use client'

import { Textarea } from '@/app/_components/ui/textarea'
import './reflection-binder.css'
import { Button } from '@/app/_components/ui/button'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { isGroupReflectionComplete, isReflectionComplete, type Annotation, type GroupReflectionDraft } from '@/app/_lib/annotation'
import { getWeekGroups, updateWeek, type getReflectionState } from '@/app/_lib/store'
import { PinPreview } from '@/app/_components/pin-preview'
import { GroupFields, ReflectionBinder, type Destination } from './reflection-binder'
import { moveReflection, saveGroupReflection, savePinReflection } from '../../_lib/actions'

const prompts = {
  observation: 'What stands out to you?',
  contributingFactors: 'What factors contribute to that?',
} as const

const legacyQuestions = [
  ['creative_language','What is the creative language or decision?'],
  ['why_effective','Why is it effective or not effective?'],
  ['how_to_expand','How could the idea be expanded or improved?']
] as const

type Props = {
  weekStart:string
  item:ReturnType<typeof getReflectionState>['pinReflections'][number]
  number:number
  total:number
  src:string|null
}

export function ReflectOnPin({weekStart,item,number,total,binder}: Omit<Props,'item'|'src'> & {
  item: Destination, binder: ReturnType<typeof getReflectionState>['binder']
}) {
  const {key} = item
  const [draft,setDraft] = useState(item.draft)
  const complete = 'differences' in draft ? isGroupReflectionComplete(draft) : isReflectionComplete(draft)
  const [status,setStatus] = useState('Autosave on')
  const [leaving,setLeaving] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const groupNamesRef = useRef(new Map<string, string>())
  const revisionRef = useRef(0)
  useEffect(() => () => clearTimeout(timerRef.current), [])

  // Use the revision to keep an older response from overwriting newer feedback.
  async function persist(value:Annotation | GroupReflectionDraft) {
    const saveRevision = ++revisionRef.current
    try {
      const names = new Map(groupNamesRef.current)
      if (names.size) {
        await updateWeek(weekStart, week => {
          week.pinGroups ??= getWeekGroups(week)
          for (const group of week.pinGroups) group.name = names.get(group.uid) ?? group.name
        })
        for (const [uid, name] of names) {
          if (groupNamesRef.current.get(uid) === name) groupNamesRef.current.delete(uid)
        }
      }
      const ok = 'differences' in value ? await saveGroupReflection(weekStart,key,value)
        : await savePinReflection(weekStart,key,value)
      if (saveRevision === revisionRef.current) setStatus(ok ? 'Saved' : 'Session changed. Reload to resume.')
      return ok
    } catch {
      if (saveRevision === revisionRef.current) setStatus('Save failed. Retry before leaving.')
      return false
    }
  }

  function onEdit(value:Annotation | GroupReflectionDraft) {
    setDraft(value)
    setStatus('Saving…')
    revisionRef.current++
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => persist(value),300)
  }

  async function navigate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    await move(button?.value)
  }

  async function move(direction?: string, target?: string) {
    if (target === key || !direction || leaving || (direction === 'next' && !complete)) return
    setLeaving(true)
    clearTimeout(timerRef.current)
    // Flush the most recent keystroke before changing destinations or exiting.
    if (!await persist(draft)) return setLeaving(false)
    if (direction === 'exit') {
      window.location.assign('/?week='+weekStart)
      return
    }
    const data = new FormData()
    data.set('direction',direction)
    if (target) data.set('target',target)
    try {
      // Keep the old form disabled until the live query mounts the new destination.
      if (await moveReflection(weekStart,key,data)) return
      setStatus('Session changed. Reload to resume.')
    } catch {
      setStatus('Navigation failed. Try again.')
    }
    setLeaving(false)
  }

  return <form data-slot="reflection-form" id="annotation" onSubmit={navigate} className="annotation binder-layout mt-6">
    <ReflectionBinder binder={binder} active={key} disabled={leaving} onJump={target=>move('jump',target)}
      onRenameGroup={(uid, name)=>{
        groupNamesRef.current.set(uid, name)
        onEdit(draft)
      }}/>
    <div className="min-w-0">
    {item.kind === 'group' && 'differences' in draft
      ? <GroupFields item={item} draft={draft} disabled={leaving} onEdit={onEdit}/>
      : item.kind === 'pin' && !('differences' in draft) &&
        <ReflectFields item={item} number={number} total={total} src={item.pin.image_url} draft={draft}
          onEdit={change=>onEdit({...draft,...change})} leaving={leaving}/>}
    <div className="flex items-center justify-between gap-3 border-t border-step-divider pt-6">
      <Button data-slot="reflection-back" size="lg" variant="secondary" value="back" formNoValidate disabled={leaving}>Back</Button>
      <p role="status">{status}</p>
      {status.startsWith('Save failed') && <Button size="lg" type="button" onClick={()=>persist(draft)}>Retry</Button>}
      <Button data-slot="reflection-next" size="lg" value="next" disabled={leaving || !complete}>Next</Button>
    </div>
    </div>
  </form>
}

function navigateFields(event:KeyboardEvent<HTMLFieldSetElement>) {
  const {key,target,currentTarget} = event
  if (key!=='ArrowUp' && key!=='ArrowDown') return
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || event.nativeEvent.isComposing) return
  const up = key==='ArrowUp'
  if (target instanceof HTMLTextAreaElement) {
    // Keep vertical cursor movement available inside longer answers.
    if (target.selectionStart!==target.selectionEnd ||
        target.selectionStart!==(up ? 0 : target.value.length)) return
  }

  const radio = target instanceof HTMLInputElement ? target : currentTarget.querySelector<HTMLInputElement>('input:checked') ??
    currentTarget.querySelector<HTMLInputElement>('input[type=radio]')
  const fields = Array.from(currentTarget.querySelectorAll<HTMLElement>('textarea, input'))
    .filter(field=>field instanceof HTMLTextAreaElement || field===radio)
  const index = fields.findIndex(field=>field===target)
  if (index<0) return
  event.preventDefault()
  const next = fields[index+(up ? -1 : 1)]
  next?.focus()
  if (next instanceof HTMLTextAreaElement) {
    const position = up ? next.value.length : 0
    next.setSelectionRange(position,position)
  }
}

export function ReflectFields({item,number,total,src,draft,onEdit,leaving}:Omit<Props,'weekStart'> & {
  draft:Annotation, onEdit:(change:Partial<Annotation>)=>void, leaving:boolean
}) {
  const {pin,category} = item
  const domain = pin.source_url && new URL(pin.source_url).hostname.replace(/^www\./,'')
  const title = pin.title || domain || pin.type

  return (
    <div className="py-6">
      <p>Step 4 of 5 · Pin {number} of {total}</p>
      <h1 data-slot="pin-reflection-title" className="mt-2 mb-6">{category}</h1>
      <div data-slot="pin-comparison" className="comparison">
        <section data-slot="pin-reference" className="pin-reference" aria-label="Pin reference">
          <PinPreview src={src} title={title}/>
          {src && <div className="mt-3 line-clamp-2">{title}</div>}
          {pin.source_url && <a href={pin.source_url} target="_blank" rel="noreferrer" className="text-caption underline">{domain} ↗</a>}
        </section>
        <fieldset data-slot="pin-answers" disabled={leaving} onKeyDown={'observation' in draft ? undefined : navigateFields} className="grid min-w-0 gap-5">
          {'observation' in draft ? (['observation', 'contributingFactors'] as const).map(field =>
            <PinQuestion key={field} field={field} value={draft[field]} onChange={value => onEdit({[field]:value})}/>
          ) : <>
          {legacyQuestions.map(([field,label])=><label key={field}>{label}
            <Textarea data-slot="pin-answer" className="mt-1.5" required rows={2} value={draft[field]} onChange={e=>onEdit({[field]:e.target.value})}/>
          </label>)}
          <fieldset>
            <legend>Do I want to integrate this into my own work?</legend>
            {([1,0] as const).map(choice=><label key={choice} className="mr-6 mt-2 inline-flex items-center gap-2">
              <input type="radio" name="integrate" required checked={draft.integrate===choice}
                onChange={()=>onEdit({integrate:choice,integrate_specifics:''})}/>
              {choice ? 'Yes' : 'No'}
            </label>)}
          </fieldset>
          {draft.integrate===1 && <label>What specifically? (required)
            <Textarea data-slot="pin-answer" className="mt-1.5" required rows={2} value={draft.integrate_specifics}
              onChange={e=>onEdit({integrate_specifics:e.target.value})}/>
          </label>}
          </>}
        </fieldset>
      </div>
    </div>
  )
}

export function PinQuestion({ field, value, onChange }: {
  field: keyof typeof prompts, value: string, onChange?: (value: string) => void
}) {
  return <label data-slot="pin-question">{prompts[field]}
    <Textarea data-slot="pin-answer" className="mt-1.5" required rows={6} value={value}
      readOnly={!onChange} onChange={event => onChange?.(event.target.value)} />
  </label>
}

/**
 * Step 4 — Reflect
 *
 * Collects answers for one chosen pin, even when several groups picked it.
 *
 * Receives:
 * - start: Monday identifying the week. item: The note with the pin and saved answers.
 * - number and total: Position and length of the note sequence. src: Preview URL or null.
 * - ReflectFields takes item, number, total and src plus draft, edit and leaving from its
 *   parent.
 *
 * Manages:
 * - draft holds answers. status reports saves and leaving guards navigation.
 * - timer delays writes and revision keeps stale responses from changing the status.
 *
 * Sends out:
 * - ReflectFields calls edit with changed answers. Reflect saves before moving or exiting.
 *
 * Saves through:
 * - saveDraft() writes answers and move() changes the bookmark in actions.ts.
 *
 * Used by:
 * - Reflection renders Reflect. Walkthrough also uses ReflectFields.
 */
'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { complete, type Annotation } from '../../_lib/annotation'
import type { sorting } from '../../_lib/store'
import { Preview } from '../../_components/preview'
import { move, saveDraft } from '../_lib/actions'

const questions = [
  ['creative_language','What is the creative language or decision?'],
  ['why_effective','Why is it effective or not effective?'],
  ['how_to_expand','How could the idea be expanded or improved?']
] as const

type Props = {
  start:string
  item:ReturnType<typeof sorting>['notes'][number]
  number:number
  total:number
  src:string|null
}

export function Reflect({start,item,number,total,src}:Props) {
  const {key} = item
  const [draft,setDraft] = useState(item.draft)
  const [status,setStatus] = useState('Autosave on')
  const [leaving,setLeaving] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const revision = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  // Use the revision to keep an older response from overwriting newer feedback.
  async function persist(value:Annotation) {
    const version = ++revision.current
    try {
      const ok = await saveDraft(start,key,value)
      if (version === revision.current) setStatus(ok ? 'Saved' : 'Session changed. Reload to resume.')
      return ok
    } catch {
      if (version === revision.current) setStatus('Save failed. Retry before leaving.')
      return false
    }
  }

  function edit(change:Partial<Annotation>) {
    const value = {...draft,...change}
    setDraft(value)
    setStatus('Saving…')
    revision.current++
    clearTimeout(timer.current)
    timer.current = setTimeout(() => persist(value),300)
  }

  async function navigate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const direction = button?.value
    if (!direction || leaving || (direction === 'next' && !complete(draft))) return
    setLeaving(true)
    clearTimeout(timer.current)
    // Flush the most recent keystroke before changing the saved pin or exiting.
    if (!await persist(draft)) return setLeaving(false)
    if (direction === 'exit') {
      window.location.assign('/?week='+start)
      return
    }
    const data = new FormData()
    data.set('direction',direction)
    try {
      await move(start,key,data)
    } catch {
      setStatus('Navigation failed. Try again.')
    } finally {
      setLeaving(false)
    }
  }

  return <form id="annotation" onSubmit={navigate} className="annotation flex flex-1 flex-col">
    <ReflectFields item={item} number={number} total={total} src={src} draft={draft} edit={edit} leaving={leaving}/>
    <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
      <button className="secondary" value="back" formNoValidate disabled={leaving}>Back</button>
      <p role="status">{status}</p>
      {status.startsWith('Save failed') && <button type="button" onClick={()=>persist(draft)}>Retry</button>}
      <button value="next" disabled={leaving || !complete(draft)}>Next</button>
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

export function ReflectFields({item,number,total,src,draft,edit,leaving}:Omit<Props,'start'> & {
  draft:Annotation, edit:(change:Partial<Annotation>)=>void, leaving:boolean
}) {
  const {pin,category} = item
  const domain = pin.source_url && new URL(pin.source_url).hostname.replace(/^www\./,'')
  const title = pin.title || domain || pin.type

  return (
    <div className="my-auto grid gap-8 py-8 md:grid-cols-2 md:gap-12">
      <div>
        <p>Step 4 of 5 · Pin {number} of {total}</p>
        <h1 className="mb-5 mt-2">{category}</h1>
        <Preview src={src} title={title}/>
        {src && <div className="mt-3 line-clamp-2">{title}</div>}
        {pin.source_url && <a href={pin.source_url} target="_blank" rel="noreferrer" className="text-stone-600 underline">{domain} ↗</a>}
      </div>
      <fieldset disabled={leaving} onKeyDown={navigateFields} className="flex min-w-0 flex-col gap-4">
        {questions.map(([field,label])=><label key={field}>{label}
          <textarea required rows={2} value={draft[field]} onChange={e=>edit({[field]:e.target.value})}/>
        </label>)}
        <fieldset>
          <legend>Do I want to integrate this into my own work?</legend>
          {([1,0] as const).map(choice=><label key={choice} className="mr-6 mt-2 inline-flex items-center gap-2">
            <input type="radio" name="integrate" required checked={draft.integrate===choice}
              onChange={()=>edit({integrate:choice,integrate_specifics:''})}/>
            {choice ? 'Yes' : 'No'}
          </label>)}
        </fieldset>
        {draft.integrate===1 && <label>What specifically? (required)
          <textarea required rows={2} value={draft.integrate_specifics}
            onChange={e=>edit({integrate_specifics:e.target.value})}/>
        </label>}
      </fieldset>
    </div>
  )
}

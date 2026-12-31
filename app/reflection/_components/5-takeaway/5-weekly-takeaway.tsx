/**
 * Step 5 — WeeklyTakeaway
 *
 * Lets the user write their weekly takeaway.
 *
 * Receives:
 * - weekStart: The Monday identifying the current week.
 * - initialDraft: The previously saved takeaway.
 * - binder: Step 4 sections with group icons for the panel and editor.
 * - TakeawayFields receives draft, binder, busy, readOnly and onEdit. TakeawayExit takes no props.
 *
 * Manages:
 * - draft holds the writing, linked phrases and concepts. status reports autosave progress and busy guards
 *   navigation.
 * - TakeawayFields uses editorRef for insert and unlink, activeBlock for inspection and picker for pending links.
 * - timerRef waits for a pause in typing. versionRef identifies the latest edit.
 * - TakeawayExit uses ready to wait for the form handlers.
 *
 * Sends out:
 * - TakeawayFields calls onEdit with the new draft. TakeawayExit submits the same form from the
 *   header.
 *
 * Saves through:
 * - saveWeeklyTakeaway() in actions.ts saves the draft. navigateReflection() changes steps and completeReflection() completes the
 *   week.
 *
 * Used by:
 * - Reflection renders WeeklyTakeaway and TakeawayExit. ReflectionPractice also uses TakeawayFields.
 */
'use client'

import './weekly-takeaway.css'
import { Button } from '@/app/_components/ui/button'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { saveWeeklyTakeaway, navigateReflection, completeReflection } from '../../_lib/actions'
import type { TakeawayDraft } from '@/app/_lib/history'
import { ReflectionPanel, type ReflectionPickerMode } from './reflection-panel'
import { TakeawayEditor, type EditorActions } from './takeaway-editor'
import { renameConcept, type Binder } from '../../_lib/takeaway'
import { steps } from '../../_lib/steps'

// Avoid native form submissions before the autosave handlers are attached.
export function TakeawayExit() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return <Button data-slot="takeaway-exit" size="lg" variant="secondary" form="takeaway" value="exit" disabled={!ready} formNoValidate>Exit</Button>
}

export function WeeklyTakeaway(
  { weekStart, initialDraft, binder }:
  { weekStart: string, initialDraft: TakeawayDraft, binder: Binder }) {

  const [draft, setDraft] = useState(initialDraft)
  const [status, setStatus] = useState(initialDraft.text || initialDraft.concepts.length ? 'Saved' : 'Autosave on')
  const [busy, setBusy] = useState(true)

  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const versionRef = useRef(0)

  useEffect(() => {
    setBusy(false)
    return () => clearTimeout(timerRef.current)
  }, [])

  async function save(value: TakeawayDraft) {
    const id = ++versionRef.current
    const ok = await saveWeeklyTakeaway(weekStart, value).catch(() => false)

    if (versionRef.current === id) setStatus(ok ? 'Saved' : 'Could not save. Try again.')
    return ok
  }

  // Show each keystroke immediately and save after 300 ms without another edit.
  function onEdit(value: TakeawayDraft) {
    setDraft(value)
    setStatus('Saving…')
    versionRef.current++
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => save(value), 300)
  }

  // Cancel the timer because navigation writes the latest draft itself.
  async function navigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const direction = button?.value

    if (busy || !direction || (direction === 'finish' && !draft.text.trim())) return

    clearTimeout(timerRef.current)
    setBusy(true)

    try {
      if (direction === 'finish') {
        versionRef.current++
        setStatus('Completing…')
        const error = await completeReflection(weekStart, draft)

        if (error) setStatus(error)
        else window.location.assign('/?week=' + weekStart + '&result=completed')
        return
      }
      if (!await save(draft)) return

      if (direction === 'exit') {
        window.location.assign('/?week=' + weekStart)
        return
      }

      const form = new FormData()
      form.set('direction', direction)
      await navigateReflection(weekStart, 'takeaway', form)

    } catch {
      setStatus('Navigation failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form data-slot="weekly-takeaway" id="takeaway" onSubmit={navigate} className="flex flex-1 flex-col">
      <TakeawayFields draft={draft} binder={binder} busy={busy} onEdit={onEdit} />

      <div className="flex items-center justify-between gap-3 border-t border-step-divider pt-6">
        <Button data-slot="takeaway-back" size="lg" variant="secondary" value="back" disabled={busy} formNoValidate>Back </Button>
        <p role="status">
          {status}
        </p>
        <Button data-slot="complete-week" size="lg" value="finish" disabled={busy || !draft.text.trim()}> Complete week </Button>
      </div>
    </form>
  );
}

export function TakeawayFields({
  draft, binder, busy = false, readOnly = false, onEdit
}: {
  draft: TakeawayDraft
  binder: Binder
  busy?: boolean
  readOnly?: boolean
  onEdit: (draft: TakeawayDraft) => void
}) {
  const editorRef = useRef<EditorActions>(null)
  const [activeBlock, setActiveBlock] = useState<HTMLElement | null>(null)
  const [picker, setPicker] = useState<ReflectionPickerMode | null>(null)
  const activePhrase = draft.linkedPhrases?.find(phrase => phrase.id === activeBlock?.dataset.phrase)
  return (
    <section data-slot="takeaway-fields" className="takeaway-fields flex-1 py-7">
      <ReflectionPanel binder={binder} concepts={draft.concepts} busy={busy}
        readOnly={readOnly} activePhrase={activePhrase} activeBlock={activeBlock}
        picker={picker}
        onCancel={() => {
          setPicker(null)
          editorRef.current?.restoreSelection()
        }}
        onEditLink={() => activePhrase && setPicker({
          kind: 'update', phrase: activePhrase, text: draft.text.slice(activePhrase.start, activePhrase.end)
        })}
        onApply={reflections => {
          if (!picker || picker.kind === 'mention') return
          editorRef.current?.link(reflections, picker.kind === 'update' ? picker.phrase.id : undefined)
          setPicker(null)
        }}
        onClose={() => setActiveBlock(null)}
        onUnlink={() => activePhrase && editorRef.current?.unlink(activePhrase.id)}
        onInsert={item => {
          editorRef.current?.insert(item)
          setPicker(null)
        }}
        onDrag={item => editorRef.current?.setDragged(item)}
        onRenameConcept={(reflection, name, fallback) => onEdit(renameConcept(draft, reflection, name, fallback))} />
      <div data-slot="takeaway-writing" className="takeaway-writing">
        <p>Step 5 of 5 · Weekly takeaway</p>
        <h1 data-slot="takeaway-prompt" id="takeaway-prompt">{steps[4].hint}</h1>
        <TakeawayEditor binder={binder} ref={editorRef} onInspect={block => {
          setPicker(null)
          setActiveBlock(block)
        }} onPick={mode => { setActiveBlock(null); setPicker(mode) }} picking={!!picker} draft={draft} busy={busy} readOnly={readOnly} onEdit={onEdit} />
      </div>
    </section>
  );
}

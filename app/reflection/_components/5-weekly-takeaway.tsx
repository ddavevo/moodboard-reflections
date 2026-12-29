/**
 * Step 5 — WeeklyTakeaway
 *
 * Lets the user write their weekly takeaway.
 *
 * Receives:
 * - weekStart: The Monday identifying the current week.
 * - initialDraft: The previously saved takeaway.
 * - destinations: Step 4 binder entries for the reflection panel.
 * - TakeawayFields receives draft, destinations, busy, readOnly and onEdit. TakeawayExit takes no props.
 *
 * Manages:
 * - draft holds the writing, linked phrases and concepts. status reports autosave progress and busy guards
 *   navigation.
 * - TakeawayFields uses editorRef for insert and unlink, activePhraseId for inspection and picker for pending links.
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
 * - Reflection renders WeeklyTakeaway and TakeawayExit. ReflectionReviewAndPractice also uses TakeawayFields.
 */
'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { saveWeeklyTakeaway, navigateReflection, completeReflection } from '../_lib/actions'
import type { TakeawayDraft } from '../../_lib/history'
import { ReflectionPanel, type Destinations, type ReflectionPickerMode } from './reflection-panel'
import { TakeawayEditor, type EditorActions } from './takeaway-editor'
import { renameConcept } from '../_lib/takeaway'
import { steps } from '../_lib/steps'

// Avoid native form submissions before the autosave handlers are attached.
export function TakeawayExit() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return <button className="secondary" form="takeaway" value="exit" disabled={!ready} formNoValidate>Exit</button>
}

export function WeeklyTakeaway(
  { weekStart, initialDraft, destinations }:
  { weekStart: string, initialDraft: TakeawayDraft, destinations: Destinations }) {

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
    <form id="takeaway" onSubmit={navigate} className="flex flex-1 flex-col">
      <TakeawayFields draft={draft} destinations={destinations} busy={busy} onEdit={onEdit} />

      <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
        <button className="secondary" value="back" disabled={busy} formNoValidate>Back </button>
        <p role="status">
          {status}
        </p>
        <button value="finish" disabled={busy || !draft.text.trim()}> Complete week </button>
      </div>
    </form>
  );
}

export function TakeawayFields({
  draft, destinations, busy = false, readOnly = false, onEdit
}: {
  draft: TakeawayDraft
  destinations: Destinations
  busy?: boolean
  readOnly?: boolean
  onEdit: (draft: TakeawayDraft) => void
}) {
  const editorRef = useRef<EditorActions>(null)
  const [activePhraseId, setActivePhraseId] = useState<string | null>(null)
  const [picker, setPicker] = useState<ReflectionPickerMode | null>(null)
  const activePhrase = draft.linkedPhrases?.find(phrase => phrase.id === activePhraseId)
  return (
    <section className="takeaway-fields flex-1 py-7">
      <ReflectionPanel destinations={destinations} concepts={draft.concepts} busy={busy}
        readOnly={readOnly} activePhrase={activePhrase}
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
        onClose={() => setActivePhraseId(null)}
        onUnlink={() => activePhrase && editorRef.current?.unlink(activePhrase.id)}
        onInsert={item => {
          editorRef.current?.insert(item)
          setPicker(null)
        }}
        onDrag={item => editorRef.current?.setDragged(item)}
        onRenameConcept={(reflection, name, fallback) => onEdit(renameConcept(draft, reflection, name, fallback))} />
      <div className="takeaway-writing">
        <p>Step 5 of 5 · Weekly takeaway</p>
        <h1 id="takeaway-prompt">{steps[4].hint}</h1>
        <TakeawayEditor ref={editorRef} onInspect={id => {
          setPicker(null)
          setActivePhraseId(id)
        }} onPick={setPicker} picking={!!picker} draft={draft} busy={busy} readOnly={readOnly} onEdit={onEdit} />
      </div>
    </section>
  );
}

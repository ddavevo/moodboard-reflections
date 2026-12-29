/**
 * Step 5 — WeeklyTakeaway
 *
 * Lets the user write their weekly takeaway.
 *
 * Receives:
 * - weekStart: The Monday identifying the current week.
 * - initialTakeaway: The previously saved takeaway.
 * - children: The read-only panel of pin and group reflections.
 * - TakeawayFields receives text, busy, onEdit and children. TakeawayExit takes no props.
 *
 * Manages:
 * - text holds the editable takeaway. status reports autosave progress and busy guards
 *   navigation.
 * - timerRef waits for a pause in typing. versionRef identifies the latest edit.
 * - TakeawayExit uses ready to wait for the form handlers.
 *
 * Sends out:
 * - TakeawayFields calls onEdit with the new text. TakeawayExit submits the same form from the
 *   header.
 *
 * Saves through:
 * - saveWeeklyTakeaway() in actions.ts saves the text. navigateReflection() changes steps and completeReflection() completes the
 *   week.
 *
 * Used by:
 * - Reflection renders WeeklyTakeaway and TakeawayExit. ReflectionReviewAndPractice also uses TakeawayFields.
 */
'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { saveWeeklyTakeaway, navigateReflection, completeReflection } from '../_lib/actions'
import { steps } from '../_lib/steps'

// Avoid native form submissions before the autosave handlers are attached.
export function TakeawayExit() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return <button className="secondary" form="takeaway" value="exit" disabled={!ready} formNoValidate>Exit</button>
}

export function WeeklyTakeaway(
  { weekStart, initialTakeaway, children }:
  { weekStart: string, initialTakeaway: string, children: React.ReactNode }) {

  const [text, setText] = useState(initialTakeaway)
  const [status, setStatus] = useState(initialTakeaway ? 'Saved' : 'Autosave on')
  const [busy, setBusy] = useState(true)

  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const versionRef = useRef(0)

  useEffect(() => {
    setBusy(false)
    return () => clearTimeout(timerRef.current)
  }, [])

  async function save(value: string) {
    const id = ++versionRef.current
    const ok = await saveWeeklyTakeaway(weekStart, value).catch(() => false)

    if (versionRef.current === id) setStatus(ok ? 'Saved' : 'Could not save. Try again.')
    return ok
  }

  // Show each keystroke immediately and save after 300 ms without another edit.
  function onEdit(value: string) {
    setText(value)
    setStatus('Saving…')
    versionRef.current++
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => save(value), 300)
  }

  // Cancel the timer because navigation writes the latest text itself.
  async function navigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const direction = button?.value

    if (busy || !direction || (direction === 'finish' && !text.trim())) return

    clearTimeout(timerRef.current)
    setBusy(true)

    try {
      if (direction === 'finish') {
        versionRef.current++
        setStatus('Completing…')
        const error = await completeReflection(weekStart, text)

        if (error) setStatus(error)
        else window.location.assign('/?week=' + weekStart + '&result=completed')
        return
      }
      if (!await save(text)) return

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
      <TakeawayFields text={text} busy={busy} onEdit={onEdit}>
        {children}
      </TakeawayFields>

      <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
        <button className="secondary" value="back" disabled={busy} formNoValidate>Back </button>
        <p role="status">
          {status}
        </p>
        <button value="finish" disabled={busy || !text.trim()}> Complete week </button>
      </div>
    </form>
  );
}

export function TakeawayFields(
  { text, busy, onEdit, children }:
  { text: string, busy: boolean, onEdit: (value: string) => void, children: React.ReactNode }) {

    return (
    <section className="takeaway-fields flex-1 py-7">
      {children}
      <div className="takeaway-writing">
        <p>Step 5 of 5 · Weekly takeaway</p>
        <h1><label htmlFor="answer">{steps[4].hint}</label></h1>
        <textarea id="answer" autoComplete="off" rows={8} required value={text} disabled={busy}
          className="w-full flex-1 rounded-lg border border-stone-300 bg-white p-5 text-lg"
          onChange={event => onEdit(event.target.value)} />
      </div>
    </section>
  );
}

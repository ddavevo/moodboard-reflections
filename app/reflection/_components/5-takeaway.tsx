/**
 * Step 5 — Takeaway
 *
 * Lets the user write their weekly takeaway.
 *
 * Receives:
 * - start: The Monday identifying the current week.
 * - initial: The previously saved takeaway.
 * - children: The week's prioritized pin thumbnails supplied by the page.
 * - TakeawayFields receives text, busy, edit and children. TakeawayExit takes no props.
 *
 * Manages:
 * - text holds the editable takeaway. status reports autosave progress and busy guards
 *   navigation.
 * - timer waits for a pause in typing. version identifies the latest edit.
 * - TakeawayExit uses ready to wait for the form handlers.
 *
 * Sends out:
 * - TakeawayFields calls edit with the new text. TakeawayExit submits the same form from the
 *   header.
 *
 * Saves through:
 * - saveTakeaway() in actions.ts saves the text. move() changes steps and finish() completes the
 *   week.
 *
 * Used by:
 * - Reflection renders Takeaway and TakeawayExit. Walkthrough also uses TakeawayFields.
 */
'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { saveTakeaway, move, finish } from '../_lib/actions'
import { steps } from '../_lib/steps'

// Avoid native form submissions before the autosave handlers are attached.
export function TakeawayExit() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return <button className="secondary" form="takeaway" value="exit" disabled={!ready} formNoValidate>Exit</button>
}

export function Takeaway(
  { start, initial, children }:
  { start: string, initial: string, children: React.ReactNode }) {

  const [text, setText] = useState(initial)
  const [status, setStatus] = useState(initial ? 'Saved' : 'Autosave on')
  const [busy, setBusy] = useState(true)

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const version = useRef(0)

  useEffect(() => {
    setBusy(false)
    return () => clearTimeout(timer.current)
  }, [])

  async function save(value: string) {
    const id = ++version.current
    const ok = await saveTakeaway(start, value).catch(() => false)

    if (version.current === id) setStatus(ok ? 'Saved' : 'Could not save. Try again.')
    return ok
  }

  // Show each keystroke immediately and save after 300 ms without another edit.
  function edit(value: string) {
    setText(value)
    setStatus('Saving…')
    version.current++
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(value), 300)
  }

  // Cancel the timer because navigation writes the latest text itself.
  async function navigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const direction = button?.value

    if (busy || !direction || (direction === 'finish' && !text.trim())) return

    clearTimeout(timer.current)
    setBusy(true)

    try {
      if (direction === 'finish') {
        version.current++
        setStatus('Completing…')
        const error = await finish(start, text)

        if (error) setStatus(error)
        else window.location.assign('/?week=' + start + '&result=completed')
        return
      }
      if (!await save(text)) return

      if (direction === 'exit') {
        window.location.assign('/?week=' + start)
        return
      }

      const form = new FormData()
      form.set('direction', direction)
      await move(start, 'takeaway', form)

    } catch {
      setStatus('Navigation failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form id="takeaway" onSubmit={navigate} className="flex flex-1 flex-col">
      <TakeawayFields text={text} busy={busy} edit={edit}>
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
  { text, busy, edit, children }: 
  { text: string, busy: boolean, edit: (value: string) => void, children: React.ReactNode }) {
  
    return (
    <section className="takeaway-fields my-auto py-7">
      <p className="mb-5">Step 5 of 5 · Weekly takeaway</p>

      {children}

      <h1><label htmlFor="answer">{steps[4].hint}</label></h1>
      <textarea id="answer" autoComplete="off" rows={4} required value={text} disabled={busy}
        className="mt-5 w-full rounded-lg border border-stone-300 bg-white p-5 text-lg"
        onChange={event => edit(event.target.value)} />
    </section>
  );
}

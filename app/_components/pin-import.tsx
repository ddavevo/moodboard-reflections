/**
 * PinImport — Check and import
 *
 * Keeps the two operations separate so checking leaves the saved week untouched.
 *
 * Receives:
 * - check: Home binds the week to a function that returns a message.
 * - save: Home binds the week to a function that imports its pins.
 *
 * Manages:
 * - message and pending describe the check. ImportButton takes no props and reads its own form
 *   status.
 *
 * Sends out:
 * - The check form calls run(). The import form calls save().
 *
 * Saves through:
 * - Home calls importWeek() in store.ts after fetching the pins.
 *
 * Used by:
 * - Home supplies these controls to Board
 */
'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

function ImportButton() {
  const {pending} = useFormStatus()
  return (
    <button className="secondary" disabled={pending}>
      {pending ? 'Importing…' : 'Import week'}
    </button>
  );
}

export function PinImport({check, save}: {check: ()=> Promise<string>, save: ()=>Promise<void>}) {
  const [message, run, pending] = useActionState(check, '')
  
  return (
    <div className="pin-import flex flex-wrap items-center gap-3">
      <form action={run}>
        <button className="secondary" disabled={pending}>
          {pending ? 'Checking…' : 'Check for new pins'}
        </button>
      </form>

      <form action={save}>
        <ImportButton/>
      </form>
      
      <p role="status">
        {!pending && message}
      </p>
    </div>
  );
}

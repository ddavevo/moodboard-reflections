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
 * - Home supplies these controls to WeeklyBoard
 */
'use client'

import { Button } from '@/app/_components/ui/button'
import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

function ImportButton() {
  const {pending} = useFormStatus()
  return (
    <Button data-slot="import-week" variant="secondary" className="border-0 px-0 py-0.5 text-[13px] underline underline-offset-[3px]" disabled={pending}>
      {pending ? 'Importing…' : 'Import week'}
    </Button>
  );
}

export function PinImport({check, save}: {check: ()=> Promise<string>, save: ()=>Promise<void>}) {
  const [message, run, pending] = useActionState(check, '')

  return (
    <div data-slot="pin-import" className="pin-import flex flex-wrap items-center gap-3">
      <form action={run}>
        <Button data-slot="check-new-pins" variant="secondary" className="border-0 px-0 py-0.5 text-[13px] underline underline-offset-[3px]" disabled={pending}>
          {pending ? 'Checking…' : 'Check for new pins'}
        </Button>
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

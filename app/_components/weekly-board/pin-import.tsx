/**
 * PinImport — Check and import
 *
 * Keeps the two operations separate so checking leaves the saved week untouched.
 *
 * Receives:
 * - empty: Show only the primary import action when there are no pins.
 * - check: Home binds the week to a function that returns a message.
 * - save: Home binds the week to a function that imports its pins.
 *
 * Manages:
 * - message and pending describe the check. ImportButton receives empty and reads its own form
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

function ImportButton({ empty }: { empty: boolean }) {
  const {pending} = useFormStatus()
  return (
    <Button data-slot="import-week" variant={empty ? 'default' : 'secondary'}
      className={empty ? 'h-10 rounded-lg border-0 bg-zinc-900 px-4 text-zinc-50' : "border-0 px-0 py-0.5 text-note underline underline-offset-[3px]"} disabled={pending}>
      {pending ? 'Importing…' : 'Import week'}
    </Button>
  );
}

export function PinImport({check, save, empty = false}: {empty?: boolean, check: ()=> Promise<string>, save: ()=>Promise<void>}) {
  const [message, run, pending] = useActionState(check, '')

  return (
    <div data-slot="pin-import" className="pin-import flex flex-wrap items-center gap-3">
      {!empty && <form action={run}>
        <Button data-slot="check-new-pins" variant="secondary" className="border-0 px-0 py-0.5 text-note underline underline-offset-[3px]" disabled={pending}>
          {pending ? 'Checking…' : 'Check for new pins'}
        </Button>
      </form>}

      <form action={save}>
        <ImportButton empty={empty} />
      </form>

      {!empty && <p role="status">
        {!pending && message}
      </p>}
    </div>
  );
}

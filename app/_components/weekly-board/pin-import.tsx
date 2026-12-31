/**
 * PinImport — Check an unfinished week for new pins on load.
 *
 * Receives from Home through WeeklyBoard:
 * - weekStart and check for counting missing pins. Empty weeks skip the check.
 * - save imports the selected week through Home and importWeek in store.ts.
 *
 * Manages:
 * - count is local to the keyed week. A failed check leaves saved pins available.
 * - ImportButton reads the pending form status. No refs.
 *
 * Sends out:
 * - Only Import week or Update submits the save form.
 */
'use client'

import { Button } from '@/app/_components/ui/button'
import { useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'

function ImportButton({ empty }: { empty: boolean }) {
  const { pending } = useFormStatus()
  return (
    <Button data-slot="import-week" className="h-10 rounded-lg px-4" disabled={pending}>
      {pending ? 'Importing…' : empty ? 'Import week' : 'Update'}
    </Button>
  )
}

type PinImportProps = {
  weekStart: string
  empty: boolean
  check: (weekStart: string) => Promise<number>
  save: () => Promise<void>
}

export function PinImport({ weekStart, check, save, empty }: PinImportProps) {
  const [count, setCount] = useState<number | null>(0)

  useEffect(() => {
    if (empty) return
    let active = true
    const timer = setTimeout(async () => {
      try {
        const missing = await check(weekStart)
        if (active) setCount(missing)
      } catch {
        if (active) setCount(null)
      }
    }, 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [check, empty, weekStart])

  const form = <form action={save}><ImportButton empty={empty} /></form>
  if (empty) return form
  if (count === null) {
    return <p role="status" className="mb-6 text-sm text-muted-foreground">Couldn’t check Are.na for new pins. Reload to try again.</p>
  }
  if (!count) return null

  return (
    <div data-slot="pin-import" className="mb-12 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-6 text-sm">
      <div role="status">
        <div className="flex flex-wrap items-center gap-2 font-semibold">
          <span className="rounded-full bg-workspace-active px-3 py-0.5 text-xs text-primary-foreground">
            {count} new {count === 1 ? 'pin' : 'pins'}
          </span>
          Looks like you’ve grown your collection since your last import
        </div>
        <p className="mt-2 text-muted-foreground">Let’s add them to make the most of your weekly reflection.</p>
      </div>
      {form}
    </div>
  )
}

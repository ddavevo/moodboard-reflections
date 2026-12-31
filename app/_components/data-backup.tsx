/**
 * DataBackup — Local data controls
 *
 * Lets the user export, replace or clear the weeks saved in this browser.
 *
 * Receives:
 * - No props. Live queries read last export metadata and usage from the database.
 *
 * Manages:
 * - busy and message track progress and feedback.
 * - dialog and file point to the confirmation dialog and file input.
 *
 * Sends out:
 * - Downloads a JSON backup or opens the latest restored week.
 *
 * Saves through:
 * - restore() in store.ts replaces the collection. db.metadata records exports.
 *
 * Used by:
 * - WeeklyBoard
 */
import { Button } from '@/app/_components/ui/button'
import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { backup } from '../_lib/history'
import { db, restore } from '../_lib/store'

export function DataBackup() {
  const dialog = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const last = useLiveQuery(() => db.metadata.get('export'))

  const usage = useLiveQuery(async () => {
    const rows = await db.weeks.toArray()
    return {
      count: rows.length,
      kb: Math.ceil(new Blob([JSON.stringify(rows)]).size / 1024)
    }
  })

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMessage('')
    try {
      await action()
    } catch {
      setMessage('Could not complete the operation. Check browser storage and the backup file.')
    } finally {
      setBusy(false)
    }
  }

  async function download() {
    const data = backup.parse({ version: 2, weeks: await db.weeks.toArray() })
    const now = new Date().toISOString()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    link.download = 'friday-reflection-' + now.slice(0, 10) + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    await db.metadata.put({ key: 'export', value: now })
  }

  async function load(input: File) {
    const data = backup.parse(JSON.parse(await input.text()))
    if (!confirm('Replace all weeks in this browser with ' + data.weeks.length + ' weeks from this backup? Export first to keep your current data.')) return
    await restore(data)
    const latest = data.weeks.map(weekRecord => weekRecord.start).sort().at(-1)
    window.location.assign(latest ? '/?week=' + latest : '/')
  }

  async function clear() {
    if (!confirm('Permanently delete all pins and reflections for this site in this browser?')) return
    await restore({ version: 2, weeks: [] })
    window.location.assign('/')
  }

  return (
    <>
      <Button data-slot="backup-open" variant="secondary"
        onClick={() =>
          dialog.current?.showModal()
        }>
        Data &amp; backup
      </Button>

      <dialog data-slot="backup-dialog" ref={dialog} aria-labelledby="backup-title" className="m-auto w-[min(92vw,440px)] rounded-xl bg-background p-6 tracking-normal shadow-xl backdrop:bg-black/30">

        <div className="flex items-center justify-between">
          <h2 id="backup-title" className="font-serif text-2xl">
            Data &amp; backup
          </h2>

          <Button data-slot="backup-close" variant="secondary"
            onClick={() =>
              dialog.current?.close()
            }>
            Close
          </Button>
        </div>

        <p className="my-4">
          Your reflections live in this browser on this site. Export a private copy before switching browsers or clearing site data. Backups include image links only.
        </p>

        {usage &&
        <p>
          {usage.count} saved {usage.count === 1 ? 'week' : 'weeks'} · About {usage.kb} KB of JSON
        </p>}

        <p>
          Last export {last ? new Date(last.value).toLocaleString() : '— none yet'}
        </p>

        <fieldset disabled={busy} className="my-5 flex flex-wrap gap-3">
          <Button data-slot="backup-export"
            onClick={() =>
              run(download)
            }>
            Export JSON
          </Button>

          <Button data-slot="backup-import" variant="secondary"
            onClick={() =>
              file.current?.click()
            }>
            Import JSON
          </Button>

          <input hidden type="file" accept=".json,application/json" ref={file}
            onChange={e => {
              const input = e.target.files?.[0]
              e.target.value = ''
              if (input) void run(() => load(input))
            }} />
        </fieldset>

        <Button data-slot="backup-clear" disabled={busy} variant="destructive"
          onClick={() =>
            run(clear)
          }>
          Clear local data
        </Button>
        {message && <p className="mt-3" role="alert">{message}</p>}
      </dialog>
    </>
  );
}

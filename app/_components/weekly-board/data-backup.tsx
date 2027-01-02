/**
 * DataBackup — Local data controls
 *
 * Lets the user export, replace or clear the weeks saved in this browser.
 *
 * Receives:
 * - No props. Live queries read last export metadata and usage from the database.
 *
 * Manages:
 * - pendingAction holds a validated backup or a clear request until confirmation.
 * - busy and message track progress and feedback.
 * - file points to the hidden import field. profile returns focus after the dialog closes.
 * - dialogOpen switches from the profile menu to data management.
 *
 * Sends out:
 * - Loads the Are.na profile image with a local fallback.
 * - Downloads a JSON backup or opens the latest restored week.
 *
 * Saves through:
 * - restore() in store.ts replaces the collection. db.metadata records exports.
 *
 * Used by:
 * - WeeklyBoard
 */
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle
} from '../ui/alert-dialog'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { ArrowUpRight, ChevronDown, Database } from 'lucide-react'
import { Button } from '@/app/_components/ui/button'
import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { backup } from '../../_lib/history'
import { db, restore } from '../../_lib/store'

export function DataBackup() {
  const profile = useRef<HTMLButtonElement>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [pendingAction, setPendingAction] = useState<ReturnType<typeof backup.parse> | 'clear' | null>(null)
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
    setPendingAction(data)
  }

  async function applyAction() {
    const data = pendingAction
    if (!data) return
    if (data === 'clear') {
      await restore({ version: 2, weeks: [] })
      window.location.assign('/')
      return
    }
    await restore(data)
    const latest = data.weeks.map(weekRecord => weekRecord.start).sort().at(-1)
    window.location.assign(latest ? '/?week=' + latest : '/')
  }

  return (
    <Dialog open={dialogOpen} onOpenChange={open => {
      setDialogOpen(open)
      if (!open) setPendingAction(null)
    }}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={profile} type="button" data-slot="profile-menu-trigger" variant="secondary" aria-label="Profile"
            className="flex items-center gap-3 rounded-full border-0 px-2 py-0 hover:bg-zinc-100 data-[state=open]:bg-zinc-100">
            <img src="/profile?avatar" alt="" width="48" height="48" referrerPolicy="no-referrer"
              onError={({ currentTarget }) => {
                if (currentTarget.getAttribute('src') !== '/avatar.png') currentTarget.src = '/avatar.png'
              }}
              className="size-12 rounded-full border-zinc-900 object-cover" />
            <ChevronDown className="-mx-0.5 size-5" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" data-slot="profile-menu"
          onCloseAutoFocus={event => { if (dialogOpen) event.preventDefault() }}
          className="z-50 w-[220px] rounded-lg border-zinc-200 bg-white text-zinc-900 shadow-md">
          <DropdownMenuItem asChild className="flex items-center gap-2 rounded-sm px-2 py-1.5 leading-5 data-highlighted:bg-zinc-100">
            <a href="/profile" target="_blank" rel="noopener noreferrer">
              <img src="/arena.png" alt="" width="16" height="16" className="size-4 rounded-full object-contain" />
              Open profile
              <ArrowUpRight className="ml-auto size-4" aria-hidden />
            </a>
          </DropdownMenuItem>
          <div role="separator" className="-mx-1 my-1 h-px bg-zinc-200" />
          <DropdownMenuItem data-slot="backup-open" onSelect={() => setDialogOpen(true)}
            className="flex items-center gap-2 rounded-sm px-2 py-1.5 leading-5 data-highlighted:bg-zinc-100">
            <Database className="size-4" aria-hidden />
            Manage data
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DialogContent showCloseButton={false} data-slot="backup-dialog" className="max-w-[440px]"
        onCloseAutoFocus={event => {
          event.preventDefault()
          profile.current?.focus()
        }}
        onPointerDownOutside={event => event.preventDefault()}>
        <div className="flex items-center justify-between">
          <DialogTitle className="font-serif text-2xl">Data &amp; backup</DialogTitle>
          <DialogClose asChild>
            <Button type="button" data-slot="backup-close" variant="secondary">Close</Button>
          </DialogClose>
        </div>

        <DialogDescription className="my-4">
          Your reflections live in this browser on this site. Export a private copy before switching browsers or clearing site data. Backups include image links only.
        </DialogDescription>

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
          onClick={() => setPendingAction('clear')}>
          Clear local data
        </Button>
        <AlertDialog open={pendingAction !== null} onOpenChange={open => { if (!open) setPendingAction(null) }}>
          <AlertDialogContent data-slot="backup-confirmation">
            <AlertDialogTitle className="font-serif text-2xl">
              {pendingAction === 'clear' ? 'Clear local data?' : 'Replace all saved weeks?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction === 'clear'
                ? 'This permanently deletes all pins and reflections saved in this browser for this site.'
                : `This replaces all local weeks with ${pendingAction?.weeks.length} from the backup. Export first to keep your current data.`}
            </AlertDialogDescription>
            <div className="flex flex-wrap justify-end gap-3">
              <AlertDialogCancel asChild>
                <Button variant="secondary">Cancel</Button>
              </AlertDialogCancel>
              <AlertDialogAction asChild>
                <Button variant="destructive" disabled={busy} onClick={() => run(applyAction)}>
                  {pendingAction === 'clear' ? 'Delete all data' : 'Replace all weeks'}
                </Button>
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
        {message && <p className="mt-3" role="alert">{message}</p>}
      </DialogContent>
    </Dialog>
  );
}

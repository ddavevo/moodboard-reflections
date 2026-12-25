/**
 * Reflection — Step navigation
 *
 * Chooses the next screen from the saved bookmark and the user's actual choices.
 *
 * Receives:
 * - searchParams: Next.js supplies week, review and simulation from the URL.
 *
 * Manages:
 * - current follows the selected week. sorting(current) computes screen and progress.
 * - status reports writes. flush starts a delayed save, pending tracks the latest write.
 * - retry holds the operation to repeat after a failure.
 *
 * Sends out:
 * - Passes the current step its data and handlers, or opens Walkthrough for review.
 *
 * Saves through:
 * - saveBoard() and renames use update() in store.ts. pick() and move() handle choices and
 *   navigation.
 * - Reflect and Takeaway handle their own writing forms.
 *
 * Used by:
 * - Next.js at /reflection
 */
'use client'

import { use, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { SimulationReview } from './simulate/_components/summary'
import { WeekThumbnails } from './_components/week-thumbnails'
import { Takeaway, TakeawayExit } from './_components/5-takeaway'
import { Reflect } from './_components/4-reflect'
import { Prioritize } from './_components/3-prioritize'
import { redirect } from 'next/navigation'
import { Sort } from './_components/1-sort'
import { Narrow } from './_components/2-narrow'
import type { Group, Layout } from '../_lib/history'
import { sorting, groupsFor, update, db, emptyWeek } from '../_lib/store'
import { monday, shift } from '../_lib/week'
import { steps } from './_lib/steps'
import { Walkthrough } from './_components/walkthrough'
import { pick, move } from './_lib/actions'

export default function Reflection(
  { searchParams }: 
  { searchParams: Promise<{ week?: string, review?: string, simulation?: string }>
}) {
  const { week, review, simulation } = use(searchParams)
  const [status, setStatus] = useState('Autosave on')

  const flush = useRef<(() => void) | null>(null)
  const pending = useRef<Promise<unknown> | null>(null)
  const retry = useRef<(() => void) | null>(null)

  const start = monday(week)
  const current = useLiveQuery(async () => await db.weeks.get(start) ?? emptyWeek(start), [start])

  if (!current || current.start !== start) return null

  const board = '/?week=' + start
  if (process.env.NODE_ENV === 'development' && simulation === 'true' && review === 'true') {
    return <SimulationReview board={board} />
  }
  const state = sorting(current)
  const { completedAt: completed, takeaway } = current

  const dates = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  }).formatRange(new Date(start), new Date(shift(start, 6)))

  if (completed && review === 'true' && state.pins.length) {
    return <Walkthrough key={start} board={board} dates={dates}
      initial={takeaway} visual={groupsFor(current)} pins={state.pins.map(pin => ({ ...pin }))}
      categories={state.categories.map(category => ({ ...category }))}
      drafts={Object.fromEntries(state.notes.map(note => [note.pin.id, { ...note.draft }]))} />
  }
  const { saved, pins, group, selected, maximum, ready } = state

  if (completed) redirect(board + '&view=summary')

  const screen = state.screen
  if (!saved || !screen || !pins.length) redirect(board)

  // Only the latest write controls the status message. Keep its operation available for Retry.
  function track(run: () => Promise<unknown>) {
    retry.current = () => track(run)
    const write = run()
    pending.current = write
    setStatus('Saving…')
    write.then(() => {
      if (pending.current === write) setStatus('Saved')
    }, () => {
      if (pending.current === write) setStatus('Save failed. Retry before leaving.')
    })
  }
  function saveBoard(visual: Group[], layout: Layout, advance = false) {
    track(() => update(start, w => {
      if (sorting(w).screen !== 'sort') return
      w.visual = visual
      w.layout = layout
      w.saved = advance ? 'categories' : 'sort'
    }))
  }
  // Ask Sort to start any delayed save before waiting for the write to finish.
  async function exit() {
    flush.current?.()
    try {
      await pending.current
      window.location.assign(board)
    } catch {
      // The save status provides a retry without discarding the current board.
    }
  }
  const feedback =
    <span role="status">{status}
      {status.startsWith('Save failed') &&
        <button type="button" onClick={() => retry.current?.()}>
          Retry
        </button>}
    </span>

  if (screen === 'sort') return (
    <main className="reflection flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-3">
        <div>
          <strong>
            Moodboard Reflections
          </strong>
          <p>{dates}</p>
        </div>

        <div className="flex items-center gap-4">
          {feedback}
          <button className="secondary" onClick={exit}> Exit </button>
        </div>
      </header>

      <Sort key={start + ':' + pins.map(p => p.id).join(',')} pins={pins}
        groups={current.visual ?? []} layout={current.layout} hidden={false}
        flush={flush} persist={saveBoard} commit={(groups, layout) => saveBoard(groups, layout, true)} />
    </main>
  );

  const index = steps.findIndex(step => step.id === screen.split(':')[0])
  const narrowing = screen === 'categories' || !!group
  const blocked = narrowing && !ready
  if (index < 0) redirect(board)

  const noteIndex = state.notes.findIndex(item => item.key === screen)
  const note = state.notes[noteIndex]

  return (
    <main className="reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8">

      <div className="flex items-center justify-between gap-4">
        <div>
          <strong> Moodboard Reflections </strong>
          <p>{dates}</p>
        </div>
        {screen === 'takeaway'
          ? <TakeawayExit />
          : note
            ? <button className="secondary" form="annotation" value="exit" formNoValidate> Exit </button>
            : <button className="secondary" onClick={exit}> Exit </button>}
      </div>

      <div role="progressbar" aria-label="Reflection progress" aria-valuenow={index + 1}
        aria-valuemin={0} aria-valuemax={steps.length} className="mt-6 h-1 bg-stone-200">
        <div className="h-full bg-stone-800 motion-safe:transition-[width]" style={{ width: (index + 1) / steps.length * 100 + '%' }} />
      </div>

      {screen === 'takeaway'
        ? <Takeaway key={start} start={start} initial={takeaway}>
          <WeekThumbnails state={state} />
        </Takeaway>
        : note
          ? <Reflect key={screen} start={start} item={{ ...note, pin: { ...note.pin }, draft: { ...note.draft } }} number={noteIndex + 1}
            total={state.notes.length} src={note.pin.image_url} />
          : <>
            {screen === 'categories'
              ? <Narrow groups={current.visual ?? []} pins={pins}
                select={id => {
                  const form = new FormData()
                  form.set('pick', String(id))
                  track(() => pick(start, screen, form))
                }}

                rename={(uid, name) => track(() => update(start, w => {
                  const group = w.visual?.find(g => g.uid === uid)
                  if (group) group.name = name
                }))} />

              : <Prioritize submit={data => track(() => pick(start, screen, data))} state={state} />}

            <form action={move.bind(null, start, screen)} className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
              <button className="secondary" name="direction" value="back"> Back </button>
              <p aria-live="polite" className="text-center">
                {selected.length} of {maximum} selected · {feedback}
              </p>
              <button disabled={blocked} name="direction" value="next"> Next </button>
            </form>
          </>}
    </main>
  );
}

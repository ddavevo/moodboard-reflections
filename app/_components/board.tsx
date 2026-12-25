/**
 * Board — Weekly overview
 *
 * Shows the pin grid or a completed reflection. Sort has its own Board model.
 *
 * Receives:
 * - start: Monday used for links. dates: The label shown to the user.
 * - weeks: Saved dates and labels for the week picker.
 * - result: Optional action feedback. view: Optional request for the summary.
 * - pins: Active previews passed to PinGrid. state: Summary data or null.
 * - takeaway: The weekly text. simulation: Whether links stay in practice mode.
 * - pinImport: Optional import controls. children: The start or resume form.
 *
 * Manages:
 * - Derives priorityPins and otherPins by matching pin IDs to the notes.
 *
 * Sends out:
 * - Passes ranked groups, notes and the takeaway to Summary when requested.
 *
 * Used by:
 * - Home and SimulationBoard
 */
import { DataBackup } from './data-backup'
import { Summary } from '../reflection/_components/6-summary'
import { SavedWeeks } from './saved-weeks'
import { Preview } from './preview'
import type { ComponentProps, ReactNode } from 'react'
import type { pinsFor } from '../_lib/store'
import { monday, shift } from '../_lib/week'

export type BoardProps = {
  start: string,
  dates: string,
  weeks: ComponentProps<typeof SavedWeeks>['weeks'],
  result?: string,
  view?: string;
}

export function Board({ start, dates, weeks, result, view, pins, state, takeaway, simulation, pinImport, children }: BoardProps & {
  pins: ReturnType<typeof pinsFor>,
  state: ComponentProps<typeof Summary>['state'] | null,
  takeaway: string,
  simulation?: boolean,
  pinImport?: ReactNode,
  children?: ReactNode
}) {

  const completed = !!state
  const summary = completed && view === 'summary'
  const prioritized = new Set(state?.notes.map(note => note.pin.id))
  const priorityPins = pins.filter(pin => prioritized.has(pin.id))
  const otherPins = pins.filter(pin => !prioritized.has(pin.id))
  const viewQuery = summary ? '&view=summary' : ''
  const simulationQuery = simulation ? '&simulation=true' : ''

  return (
    <main className="mx-auto max-w-[1600px] px-[5vw] pb-20">

      <header className="flex flex-wrap items-center justify-between gap-4 py-7">
        <strong>
          Moodboard Reflections
          <span className="ml-3 font-normal text-stone-500">
            Board
          </span>
        </strong>

        <div className="flex flex-wrap gap-3">
          {!simulation && <DataBackup />}
          {completed
            ? <a className="rounded-lg bg-stone-800 px-4 py-3 text-sm text-white" href={'/reflection?week=' + start + '&review=true' + simulationQuery}>Review reflection</a>
            : children}
        </div>
      </header>

      <section className="flex flex-wrap items-end justify-between gap-5 pt-12 pb-8">
        <div>
          <nav className="week-navigation flex items-center gap-4">
            <h1>{dates}</h1>
            <div className="flex gap-2">
              <a aria-label="Previous week" href={'/?week=' + shift(start, -7) + viewQuery}> ‹ </a>
              {start >= monday()
                ? <button className="secondary" aria-label="Next week" disabled>›</button>
                : <a aria-label="Next week" href={'/?week=' + shift(start, 7) + viewQuery}> › </a>}
            </div>
          </nav>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              {pins.length} {pins.length === 1 ? 'pin' : 'pins'} from Are.na{completed && ' · Week complete'}
            </p>
            {pinImport}
          </div>
        </div>

        <details className="relative ml-auto">
          <summary className="cursor-pointer rounded-lg border border-stone-300 px-4 py-2">
            Browse weeks
          </summary>

          <div className="absolute right-0 z-10 mt-2 grid w-72 max-w-[90vw] gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
            {weeks.length > 0 && <SavedWeeks weeks={weeks} summary={summary} />}
            <form action="/" className="grid gap-3">
              {summary && <input type="hidden" name="view" value="summary" />}
              <input aria-label="Choose a date in the week" type="date" max={shift(monday(), 6)} name="week" defaultValue={start} required />
              <button className="secondary">Show week</button>
            </form>
          </div>
        </details>
      </section>

      {completed && result === 'completed' &&
        <p role="status" className="mb-5 rounded-lg bg-[#e8efe4] px-4 py-3 text-sm text-[#31442b]">
          <strong>{simulation ? 'Simulation complete.' : 'Reflection saved.'}</strong> This week is complete. You can revisit it in Summary.
        </p>}

      {completed &&
        <div className="week-views" role="group" aria-label="Week view">
          <a aria-current={!summary ? 'page' : undefined} href={'/?week=' + start + simulationQuery}>All pins</a>
          <a aria-current={summary ? 'page' : undefined} href={'/?week=' + start + simulationQuery + '&view=summary'}>Summary</a>
        </div>}

      {result === 'error' &&
        <p role="alert">
          Import failed. Check your connection and Are.na settings. Saved pins are still available.
        </p>}

      {result === 'saved' &&
        <p role="status" className="mb-5">
          Import complete.
        </p>}

      {!pins.length &&
        <p className="py-24 text-center">
          {result === 'saved'
            ? 'No pins were saved this week.'
            : 'No saved pins for this week. Select Import week to fetch them from Are.na.'}
        </p>}

      {summary && state
        ? <div className="max-w-4xl">
          <Summary state={state} takeaway={takeaway} />
        </div>

        : priorityPins.length
          ? <>
            <section>
              <h2 className="mb-4 text-xl font-semibold">Prioritized pins</h2>
              <PinGrid pins={priorityPins} />
            </section>

            {otherPins.length > 0 &&
              <section className="mt-12 [&_img]:opacity-30">
                <h2 className="mb-4 text-xl font-semibold">Other pins</h2>
                <PinGrid pins={otherPins} />
              </section>}
          </>

          : <PinGrid pins={pins} />}
    </main>
  );
}

function PinGrid({ pins }: { pins: ReturnType<typeof pinsFor> }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-9">
      {pins.map(pin => {
        const src = pin.image_url
        const href = pin.source_url || (pin.arena_block_id > 0 ? 'https://www.are.na/block/' + pin.arena_block_id : null)
        const domain = href && new URL(href).hostname.replace(/^www\./, '')
        const title = pin.title || (pin.source_url && domain) || pin.type
        
        const card = <>
          <Preview key={src} src={src} title={title} />
          <div className="truncate mt-3" title={title}>
            {title}
          </div>
          {domain && <p className="mt-1">{domain} ↗ </p>}
        </>

        return href
          ? <a className="min-w-0" key={pin.id} href={href} target="_blank" rel="noreferrer">{card}</a>
          : <article className="min-w-0" key={pin.id}>{card}</article>
      })}
    </div>
  );
}

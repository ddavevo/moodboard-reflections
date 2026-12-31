/**
 * WeeklyBoard — Weekly overview
 *
 * Shows the pin grid or a completed reflection. SortPins has its own SortingBoard model.
 *
 * Receives:
 * - weekStart: Monday used for links. weekLabel: The label shown to the user.
 * - weeks: Saved weekLabel and labels for the week picker.
 * - result: Optional action feedback. view: Optional Board or Summary choice. Completed weeks default to Summary.
 * - pins: Active previews before matching content. reflectionState: ReflectionSummary data or null.
 * - weeklyTakeaway: Writing, linked phrases and concepts. simulation: Whether links stay in practice mode.
 * - pinImport: Optional import controls. children: The start or resume form.
 *
 * Manages:
 * - Combines matching previews for display only. Derives prioritizedPins and otherPins by matching pin IDs to the pinReflections.
 *
 * Sends out:
 * - Passes the binder, pinReflections and the takeaway to ReflectionSummary when requested.
 *
 * Used by:
 * - Home and SimulationBoard. ApplicationExamples also uses WeeklyPin (pin) and
 *   EmptyWeek (imported). Both only render their props without state, refs or saves.
 */
import styles from './weekly-board.module.css'
import { cn } from '@/app/_lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Input } from '@/app/_components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/app/_components/ui/popover'
import { Notification } from '@/app/_components/ui/notification'
import { Button } from '@/app/_components/ui/button'
import { getBoardPins } from '../../_lib/board-pins'
import { DataBackup } from './data-backup'
import { ReflectionSummary } from '../../reflection/_components/6-summary/6-reflection-summary'
import { SavedWeeks } from './saved-weeks'
import { PinPreview } from '../pin-preview'
import type { ComponentProps, ReactNode } from 'react'
import type { getActivePins, getReflectionState } from '../../_lib/store'
import { monday, shift } from '../../_lib/week'

export type WeeklyBoardProps = {
  weekStart: string,
  weekLabel: string,
  weeks: ComponentProps<typeof SavedWeeks>['weeks'],
  result?: string,
  view?: string;
}

export function WeeklyBoard({ weekStart, weekLabel, weeks, result, view, pins: activePins, reflectionState, weeklyTakeaway, simulation, pinImport, children }: WeeklyBoardProps & {
  pins: ReturnType<typeof getActivePins>,
  reflectionState: Pick<ReturnType<typeof getReflectionState>, 'binder' | 'pinReflections'> | null,
  weeklyTakeaway: ComponentProps<typeof ReflectionSummary>['weeklyTakeaway'],
  simulation?: boolean,
  pinImport?: ReactNode,
  children?: ReactNode
}) {

  const completed = !!reflectionState
  const selectedView = view === 'board' || view === 'summary' ? view : undefined
  const summary = completed && selectedView !== 'board'
  // A pin can be prioritized in multiple groups. Show it once on the weekly board.
  const prioritizedPinIdSet = new Set(reflectionState?.pinReflections.map(pinReflection => pinReflection.pin.id))
  const pins = getBoardPins(activePins, prioritizedPinIdSet)
  const prioritizedPins = pins.filter(pin => prioritizedPinIdSet.has(pin.id))
  const otherPins = pins.filter(pin => !prioritizedPinIdSet.has(pin.id))
  const viewQuery = selectedView ? '&view=' + selectedView : ''
  const simulationQuery = simulation ? '&simulation=true' : ''

  return (
    <main data-slot="weekly-board" data-completed={completed || undefined} className={cn(styles.board, 'mx-auto max-w-[1600px] px-[5vw] pb-20')}>

      <header data-slot="weekly-header" className="flex border-b border-divider text-header tracking-header flex-wrap items-center justify-between gap-4 py-7">
        <strong>
          Moodboard Reflections
          {!completed && <span className="ml-3 font-normal text-subtle">Board</span>}
        </strong>

        <div className="flex flex-wrap gap-3">
          {!simulation && <DataBackup />}
          {!completed && children}
        </div>
      </header>

      <section data-slot="week-heading" className={cn(styles.heading, 'flex flex-wrap items-end justify-between gap-5 pt-12 pb-8')}>
        <div>
          <nav data-slot="week-navigation" className={cn(styles.navigation, 'flex items-center gap-4')}>
            <h1>{weekLabel}</h1>
            <div className="flex gap-2">
              <a data-slot="previous-week" aria-label="Previous week" href={'/?week=' + shift(weekStart, -7) + viewQuery}><ChevronLeft data-icon="only" aria-hidden="true" /></a>
              {weekStart >= monday()
                ? <Button data-slot="next-week-disabled" variant="secondary" aria-label="Next week" disabled><ChevronRight data-icon="only" aria-hidden="true" /></Button>
                : <a data-slot="next-week" aria-label="Next week" href={'/?week=' + shift(weekStart, 7) + viewQuery}><ChevronRight data-icon="only" aria-hidden="true" /></a>}
            </div>
          </nav>

          {!summary && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              {pins.length} {pins.length === 1 ? 'pin' : 'pins'} from Are.na{completed && ' · Week complete'}
            </p>
            {pinImport}
          </div>}
        </div>

        {completed &&
          <div data-slot="week-views" className={styles.views} role="group" aria-label="Week view">
            <a aria-current={!summary ? 'page' : undefined} href={'/?week=' + weekStart + simulationQuery + '&view=board'}>Board</a>
            <a aria-current={summary ? 'page' : undefined} href={'/?week=' + weekStart + simulationQuery + '&view=summary'}>Summary</a>
          </div>}

        <Popover>
          <PopoverTrigger asChild>
            <Button data-slot="browse-weeks" variant="secondary" className="ml-auto">Browse weeks</Button>
          </PopoverTrigger>
          <PopoverContent data-slot="week-browser" aria-label="Browse weeks" align="end"
            className="grid w-72 max-w-[90vw] gap-3">
            {weeks.length > 0 && <SavedWeeks weeks={weeks} view={selectedView} />}
            <form data-slot="week-date-form" action="/" className="grid gap-3">
              {selectedView && <input type="hidden" name="view" value={selectedView} />}
              <Input data-slot="week-date" className="cursor-pointer" aria-label="Choose a date in the week" type="date" max={shift(monday(), 6)} name="week" defaultValue={weekStart} required />
              <Button data-slot="show-week" variant="secondary">Show week</Button>
            </form>
          </PopoverContent>
        </Popover>
      </section>

      {completed && result === 'completed' &&
        <Notification variant="success">
          <strong>{simulation ? 'Simulation complete.' : 'Reflection saved.'}</strong>
        </Notification>}

      {result === 'error' &&
        <Notification variant="error">
          Import failed. Check your connection and Are.na settings. Saved pins are still available.
        </Notification>}

      {result === 'saved' && <Notification variant="success">Import complete.</Notification>}

      {!pins.length &&
        <EmptyWeek imported={result === 'saved'} />}

      {summary && reflectionState
        ? <ReflectionSummary key={weekStart} reflectionState={reflectionState} weeklyTakeaway={weeklyTakeaway} />

        : prioritizedPins.length
          ? <>
            <section>
              <h2 className="mb-4 text-xl font-semibold">Prioritized pins</h2>
              <PinGrid pins={prioritizedPins} />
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

export function EmptyWeek({ imported }: { imported: boolean }) {
  return <p data-slot="empty-week" className="py-24 text-center">
    {imported
      ? 'No pins were saved this week.'
      : 'No saved pins for this week. Select Import week to fetch them from Are.na.'}
  </p>
}

function PinGrid({ pins }: { pins: ReturnType<typeof getActivePins> }) {
  return (
    <div data-slot="weekly-pin-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-9">
      {pins.map(pin => <WeeklyPin key={pin.id} pin={pin} />)}
    </div>
  );
}

export function WeeklyPin({ pin }: { pin: ReturnType<typeof getActivePins>[number] }) {
  const src = pin.image_url
  const href = pin.source_url || (pin.arena_block_id > 0 ? 'https://www.are.na/block/' + pin.arena_block_id : null)
  const domain = href && new URL(href).hostname.replace(/^www\./, '')
  const title = pin.title || (pin.source_url && domain) || pin.type

  const card = <>
    <PinPreview key={src} src={src} title={title} />
    <div data-slot="weekly-pin-title" className="truncate mt-3" title={title}>
      {title}
    </div>
    {domain && <p className="mt-1">{domain} ↗ </p>}
  </>

  return href
    ? <a data-slot="weekly-pin-link" className="min-w-0" href={href} target="_blank" rel="noreferrer">{card}</a>
    : <article data-slot="weekly-pin" className="min-w-0">{card}</article>
}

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
 *   EmptyWeek (imported and optional import controls). Both only render their props without state, refs or saves.
 */
import styles from './weekly-board.module.css'
import { cn } from '@/app/_lib/utils'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react'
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

  const current = monday()
  const query = simulationQuery + viewQuery

  return (
    <main data-slot="weekly-board" className="flex min-h-dvh flex-col px-4 sm:px-12">
      <header data-slot="weekly-header" className="-mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-divider px-4 py-6 text-header sm:-mx-12 sm:px-12">
        <div className="flex items-center gap-4 max-sm:contents">
          <img src="/paper.png" alt="Moodboard Reflections" width="64" height="42" className="h-[42px] w-16 object-cover" />
          <nav data-slot="week-navigation" aria-label="Week" className={cn(styles.navigation, 'flex items-center gap-1 max-sm:order-last max-sm:w-full max-sm:justify-center')}>
            <a data-slot="previous-week" aria-label="Previous week" href={'/?week=' + shift(weekStart, -7) + query}><ChevronLeft className="size-4" aria-hidden /></a>
            <Popover>
              <PopoverTrigger asChild>
                <Button data-slot="browse-weeks" variant="secondary" aria-label={`Browse weeks, ${weekLabel}`}
                  className="flex h-10 items-center gap-2 rounded-lg border-zinc-200 px-3 font-medium text-zinc-950 hover:bg-zinc-100">
                  {weekLabel}<ChevronDown className="size-4" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent data-slot="week-browser" aria-label="Browse weeks" align="start"
                className="grid w-72 max-w-[90vw] gap-3">
                {weeks.length > 0 && <SavedWeeks weeks={weeks} view={selectedView} />}
                <form data-slot="week-date-form" action="/" className="grid gap-3">
                  {selectedView && <input type="hidden" name="view" value={selectedView} />}
                  <Input data-slot="week-date" className="cursor-pointer" aria-label="Choose a date in the week" type="date" max={shift(monday(), 6)} name="week" defaultValue={weekStart} required />
                  <Button data-slot="show-week" variant="secondary">Show week</Button>
                </form>
              </PopoverContent>
            </Popover>
            {weekStart < current ? <>
              <a data-slot="next-week" aria-label="Next week" href={'/?week=' + shift(weekStart, 7) + query}><ChevronRight className="size-4" aria-hidden /></a>
              <a data-slot="current-week" aria-label="Current week" href={'/?week=' + current + query}><ChevronsRight className="size-5" aria-hidden /></a>
            </> : <>
              <button data-slot="next-week-disabled" aria-label="Next week" disabled><ChevronRight className="size-4" aria-hidden /></button>
              <button aria-label="Current week" disabled><ChevronsRight className="size-5" aria-hidden /></button>
            </>}
          </nav>
        </div>
        {!simulation && <DataBackup />}
      </header>

      <h1 className="sr-only">{weekLabel}</h1>
      {(pins.length > 0 || completed) && <section data-slot="week-heading" className="flex flex-wrap items-center justify-between gap-5 py-8">
        {!summary && <div className="flex flex-wrap items-center gap-3">
          <p>{pins.length} {pins.length === 1 ? 'pin' : 'pins'} from Are.na{completed && ' · Week complete'}</p>
          {pinImport}
        </div>}
        {!completed && children}
        {completed &&
          <div data-slot="week-views" className={styles.views} role="group" aria-label="Week view">
            <a aria-current={!summary ? 'page' : undefined} href={'/?week=' + weekStart + simulationQuery + '&view=board'}>Board</a>
            <a aria-current={summary ? 'page' : undefined} href={'/?week=' + weekStart + simulationQuery + '&view=summary'}>Summary</a>
          </div>}

      </section>}

      {completed && result === 'completed' &&
        <Notification variant="success">
          <strong>{simulation ? 'Simulation complete.' : 'Reflection saved.'}</strong>
        </Notification>}

      {result === 'error' &&
        <Notification variant="error">
          Import failed. Check your connection and Are.na settings. Saved pins are still available.
        </Notification>}

      {result === 'saved' && <Notification variant="success">Import complete.</Notification>}

      {!pins.length && !summary &&
        <EmptyWeek pinImport={pinImport} imported={result === 'saved'} />}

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

export function EmptyWeek({ imported, pinImport }: { imported: boolean, pinImport?: ReactNode }) {
  return (
    <section data-slot="empty-week" className="flex flex-1 flex-col items-center justify-center gap-8 py-12 text-center">
      <div className="grid gap-4 leading-[18.2px]">
        <h2 className="text-2xl leading-[18.2px] font-bold tracking-[-0.03em] text-black">Let’s put a pin in it.</h2>
        <p className="text-base leading-[18.2px] text-[#686961]">
          {imported ? 'No pins were saved this week.' : 'Let’s check out what inspired you this week.'}
        </p>
      </div>
      {pinImport}
    </section>
  )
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

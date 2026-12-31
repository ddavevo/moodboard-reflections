/**
 * WeeklyBoard — Weekly overview
 *
 * Shows the pin grid or a completed reflection. SortPins has its own SortingBoard model.
 *
 * Receives:
 * - weekStart: Monday used for Header and view links. weekLabel: The label shown to the user.
 * - weeks: Saved Monday dates and labels for the week picker.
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
import { PageLayout } from '@/app/_components/page-layout'
import { Header, type HeaderProps } from './header'
import styles from './weekly-board.module.css'
import { Notification } from '@/app/_components/ui/notification'
import { getBoardPins } from '../../_lib/board-pins'
import { ReflectionSummary } from '../../reflection/_components/6-summary/6-reflection-summary'
import { PinPreview } from '../pin-preview'
import type { ComponentProps, ReactNode } from 'react'
import type { getActivePins, getReflectionState } from '../../_lib/store'

export type WeeklyBoardProps = {
  weekStart: string,
  weekLabel: string,
  weeks: HeaderProps['weeks'],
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
    <PageLayout data-slot="weekly-board" className="min-h-dvh"
      headerSlot="weekly-header" headerClassName="flex flex-wrap items-center justify-between gap-3 border-b border-divider px-4 py-6 text-header sm:px-12"
      contentSlot="weekly-content" contentClassName="px-4 sm:px-12 [&>[data-slot=notification]]:mb-0"
      header={
        <Header weekStart={weekStart} weekLabel={weekLabel} weeks={weeks}
          query={simulationQuery + viewQuery} simulation={simulation} />
      }>

      {completed && result === 'completed' &&
        <Notification variant="success">
          <strong>{simulation ? 'Simulation complete.' : 'Reflection saved.'}</strong>
        </Notification>}

      {result === 'error' &&
        <Notification variant="error">
          Import failed. Check your connection and Are.na settings. Saved pins are still available.
        </Notification>}

      {result === 'saved' &&
        <Notification variant="success" dismissible>
          Import complete.
        </Notification>}

      {pins.length > 0 && !completed && pinImport}
      {!pins.length && !summary &&
        <EmptyWeek pinImport={pinImport} imported={result === 'saved'} />}

      <h1 className="sr-only">{weekLabel}</h1>
      {(pins.length > 0 || completed) &&
        <section data-slot="week-heading" className="flex flex-wrap items-center justify-between gap-4">

          {!summary &&
            <div className="flex flex-wrap items-center gap-3">
              <p>{pins.length} {pins.length === 1 ? 'pin' : 'pins'} from Are.na{completed && ' · Week complete'}</p>
            </div>}

          {!completed && children}

          {completed &&
            <div data-slot="week-views" className={styles.views} role="group" aria-label="Week view">
              <a aria-current={!summary ? 'page' : undefined} href={'/?week=' + weekStart + simulationQuery + '&view=board'}>Board</a>
              <a aria-current={summary ? 'page' : undefined} href={'/?week=' + weekStart + simulationQuery + '&view=summary'}>Summary</a>
            </div>}
        </section>}

      {summary && reflectionState
        ? <ReflectionSummary key={weekStart} reflectionState={reflectionState} weeklyTakeaway={weeklyTakeaway} />
        : prioritizedPins.length
          ? <>
            <section>
              <h2 className="mb-4 text-xl font-semibold">Prioritized pins</h2>
              <PinGrid pins={prioritizedPins} />
            </section>

            {otherPins.length > 0 &&
              <section className="[&_img]:opacity-30">
                <h2 className="mb-4 text-xl font-semibold">Other pins</h2>
                <PinGrid pins={otherPins} />
              </section>}
          </>
          : pins.length > 0 && <PinGrid pins={pins} />}
    </PageLayout>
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

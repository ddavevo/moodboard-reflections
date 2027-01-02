/**
 * Reflection — Step navigation
 *
 * Chooses the next screen from the saved bookmark and the user's actual choices.
 *
 * Receives:
 * - searchParams: Next.js supplies week, review and simulation from the URL.
 *
 * Manages:
 * - weeks supplies saved dates to the sorting calendar.
 * - currentWeek follows the selected week. getReflectionState(currentWeek) computes screen and progress.
 * - status reports writes. flushRef starts a delayed save, pending tracks the latest write.
 * - retry holds the operation to repeat after a failure.
 *
 * Sends out:
 * - Passes the current step its data and handlers, or redirects completed weeks and review links to Summary.
 *
 * Saves through:
 * - saveBoard() uses updateWeek() in store.ts. togglePriority() and navigateReflection() handle choices and
 *   navigation.
 * - ReflectOnPin handles Binder navigation and both types of drafts. WeeklyTakeaway saves the final text.
 *
 * Used by:
 * - Next.js at /reflection
 */
'use client'

import { BookCheck, Rotate3D } from 'lucide-react'
import { WeekNavigation } from '../_components/weekly-board/header'
import { PageLayout } from '@/app/_components/page-layout'
import { Button } from '@/app/_components/ui/button'
import { use, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { getTakeawayDraft } from '../_lib/history'
import { WeeklyTakeaway, TakeawayExit } from './_components/5-takeaway/5-weekly-takeaway'
import { ReflectOnPin } from './_components/4-reflecting/4-reflect-on-pin'
import { PrioritizePins } from './_components/2-3-prioritizing/3-prioritize-pins'
import { redirect } from 'next/navigation'
import { SortPins } from './_components/1-sorting/workspace/1-sort-pins'
import { PrioritizeGroups } from './_components/2-3-prioritizing/2-prioritize-groups'
import type { Group, Layout } from '../_lib/history'
import { getReflectionState, updateWeek, db, emptyWeek } from '../_lib/store'
import { formatWeekLabel, monday, shift } from '../_lib/week'
import { steps } from './_lib/steps'
import { togglePriority, navigateReflection } from './_lib/actions'

export default function Reflection(
  { searchParams }:
  { searchParams: Promise<{ week?: string, review?: string, simulation?: string }>
}) {
  const { week, review, simulation } = use(searchParams)
  const [status, setStatus] = useState('Autosave on')

  const flushRef = useRef<(() => void) | null>(null)
  const pending = useRef<Promise<unknown> | null>(null)
  const retry = useRef<(() => void) | null>(null)

  const weekStart = monday(week)
  const currentWeek = useLiveQuery(async () => await db.weeks.get(weekStart) ?? emptyWeek(weekStart), [weekStart])

  const [calendarOpen, setCalendarOpen] = useState(false)
  const weeks = useLiveQuery(async () => {
    if (!calendarOpen) return []
    const records = await db.weeks.orderBy('start').reverse().toArray()
    return records.filter(record => record.pins.some(pin => pin.active))
      .map(({ start }) => ({ start, label: formatWeekLabel(start) }))
  }, [calendarOpen])

  if (!currentWeek || currentWeek.start !== weekStart) return null

  const boardUrl = '/?week=' + weekStart
  if (process.env.NODE_ENV === 'development' && simulation === 'true' && review === 'true') {
    redirect(boardUrl + '&simulation=true&view=summary')
  }
  if (currentWeek.completedAt) redirect(boardUrl + '&view=summary')
  if (review === 'true') redirect(boardUrl)
  const reflectionState = getReflectionState(currentWeek)
  const { weeklyTakeaway } = currentWeek

  const weekLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  }).formatRange(new Date(weekStart), new Date(shift(weekStart, 6)))

  const { savedScreen, pins, currentGroup, prioritizedItems, prioritizationLimit, canContinue } = reflectionState

  const currentScreen = reflectionState.currentScreen
  if (!savedScreen || !currentScreen || !pins.length) redirect(boardUrl)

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
  function saveBoard(pinGroups: Group[], layout: Layout, advance = false) {
    track(() => updateWeek(weekStart, weekRecord => {
      if (getReflectionState(weekRecord).currentScreen !== 'sort') return
      weekRecord.pinGroups = pinGroups
      weekRecord.layout = layout
      weekRecord.savedScreen = advance ? 'categories' : 'sort'
    }))
  }
  // Ask Sort to start any delayed save before waiting for the write to finish.
  function exit() {
    return leave(boardUrl)
  }
  async function leave(url: string) {
    flushRef.current?.()
    try {
      await pending.current
      window.location.assign(url)
    } catch {
      // The save status provides a retry without discarding the current board.
    }
  }
  const feedback =
    <span role="status">{status}
      {status.startsWith('Save failed') &&
        <Button size="lg" type="button" onClick={() => retry.current?.()}>
          Retry
        </Button>}
    </span>

  if (currentScreen === 'sort') return (
    <SortPins key={weekStart + ':' + pins.map(pinRecord => pinRecord.id).join(',')} pins={pins}
      groups={currentWeek.pinGroups ?? []} layout={currentWeek.layout} hidden={false}
      onBack={exit} flushRef={flushRef} onSaveProgress={saveBoard} onContinue={(groups, layout) => saveBoard(groups, layout, true)}
      renderLayout={(controls, workspace) => {
        const header = <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-divider bg-background py-6 pl-10 pr-8 text-sm font-medium text-zinc-950 max-sm:px-4 max-sm:py-3
            [&_nav_a]:size-6 [&_nav_button:disabled]:size-6">
            <WeekNavigation weekStart={weekStart} weekLabel={formatWeekLabel(weekStart)} weeks={weeks ?? []} query=""
              onCalendarOpenChange={setCalendarOpen}
              onClick={event => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                const link = event.target instanceof Element && event.target.closest('a')
                if (!link) return
                event.preventDefault()
                void leave(link.href)
              }} />
            <div className="flex items-center gap-4">
              {status.startsWith('Save failed') ? feedback :
                <span role="status" className="flex h-10 items-center gap-2 px-4 text-zinc-500 max-sm:px-0">
                  {status === 'Saving…'
                    ? <><Rotate3D size={16} aria-hidden />Saving…</>
                    : <><BookCheck size={16} aria-hidden />Saved</>}
                </span>}
              <Button data-slot="reflection-exit" variant="secondary" onClick={exit}
                className="h-10 rounded-lg border-zinc-200 px-4 py-2 hover:bg-zinc-100">Exit</Button>
            </div>
          </div>
          {controls}
        </>
        return (
          <PageLayout data-slot="sorting-page" className="reflection h-dvh" contentClassName="mt-0 min-h-0" header={header}>
            {workspace}
          </PageLayout>
        )
      }} />
  );

  const destination = reflectionState.destinations.find(item => item.key === currentScreen)
  const index = steps.findIndex(step => step.id === (destination ? 'annotate' : currentScreen.split(':')[0]))
  const narrowing = currentScreen === 'categories' || !!currentGroup
  const blocked = narrowing && !canContinue
  if (index < 0) redirect(boardUrl)

  const pinVisits = reflectionState.destinations.filter(item => item.kind === 'pin')
  const noteIndex = pinVisits.findIndex(item => item.key === currentScreen)

  return (
    <PageLayout data-slot="reflection-page" data-wide={!!destination || currentScreen === 'takeaway'}
      className="reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8 data-[wide=true]:max-w-[1600px] data-[wide=true]:px-[3vw]"
      headerSlot="reflection-header" headerClassName="flex items-center justify-between gap-4"
      header={
        <>
          <div>
            <strong> Moodboard Reflections </strong>
            <p>{weekLabel}</p>
          </div>
          {currentScreen === 'takeaway'
            ? <TakeawayExit />
            : destination
              ? <Button data-slot="pin-reflection-exit" size="lg" variant="secondary" form="annotation" value="exit" formNoValidate> Exit </Button>
              : <Button data-slot="reflection-exit" size="lg" variant="secondary" onClick={exit}> Exit </Button>}
        </>
      }>
      <div data-slot="reflection-progress" role="progressbar" aria-label="Reflection progress" aria-valuenow={index + 1}
        aria-valuemin={0} aria-valuemax={steps.length} className="mt-6 h-1 bg-step-divider">
        <div className="h-full bg-progress motion-safe:transition-[width]" style={{ width: (index + 1) / steps.length * 100 + '%' }} />
      </div>

      {currentScreen === 'takeaway'
        ? <WeeklyTakeaway key={weekStart} weekStart={weekStart} initialDraft={getTakeawayDraft(weeklyTakeaway)}
            binder={reflectionState.binder} />
        : destination
          ? <ReflectOnPin key={currentScreen} weekStart={weekStart} item={destination} binder={reflectionState.binder} number={noteIndex + 1}
            total={pinVisits.length} />
          : <>
            {currentScreen === 'categories'
              ? <PrioritizeGroups groups={currentWeek.pinGroups ?? []} pins={pins}
                onToggleGroupPriority={id => {
                  const form = new FormData()
                  form.set('pick', String(id))
                  track(() => togglePriority(weekStart, currentScreen, form))
                }} />

              : <PrioritizePins onTogglePinPriority={data => track(() => togglePriority(weekStart, currentScreen, data))} reflectionState={reflectionState} />}

            <form data-slot="step-navigation" action={navigateReflection.bind(null, weekStart, currentScreen)} className="flex items-center justify-between gap-3 border-t border-step-divider pt-6">
              <Button data-slot="step-back" size="lg" variant="secondary" name="direction" value="back"> Back </Button>
              <p aria-live="polite" className="text-center">
                {prioritizedItems.length} of {prioritizationLimit} prioritized · {feedback}
              </p>
              <Button data-slot="step-next" size="lg" disabled={blocked} name="direction" value="next"> Next </Button>
            </form>
          </>}
    </PageLayout>
  );
}

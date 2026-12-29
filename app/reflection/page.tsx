/**
 * Reflection — Step navigation
 *
 * Chooses the next screen from the saved bookmark and the user's actual choices.
 *
 * Receives:
 * - searchParams: Next.js supplies week, review and simulation from the URL.
 *
 * Manages:
 * - currentWeek follows the selected week. getReflectionState(currentWeek) computes screen and progress.
 * - status reports writes. flushRef starts a delayed save, pending tracks the latest write.
 * - retry holds the operation to repeat after a failure.
 *
 * Sends out:
 * - Passes the current step its data and handlers, or opens ReflectionReviewAndPractice for review.
 *
 * Saves through:
 * - saveBoard() and renames use updateWeek() in store.ts. togglePriority() and navigateReflection() handle choices and
 *   navigation.
 * - ReflectOnPin handles Binder navigation and both types of drafts. WeeklyTakeaway saves the final text.
 *
 * Used by:
 * - Next.js at /reflection
 */
'use client'

import { use, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { SimulationReview } from './simulate/_components/summary'
import { ReflectionPanel } from './_components/reflection-panel'
import { WeeklyTakeaway, TakeawayExit } from './_components/5-weekly-takeaway'
import { ReflectOnPin } from './_components/4-reflect-on-pin'
import { PrioritizePins } from './_components/3-prioritize-pins'
import { redirect } from 'next/navigation'
import { SortPins } from './_components/1-sort-pins'
import { PrioritizeGroups } from './_components/2-prioritize-groups'
import type { Group, Layout } from '../_lib/history'
import { getReflectionState, getWeekGroups, updateWeek, db, emptyWeek } from '../_lib/store'
import { monday, shift } from '../_lib/week'
import { steps } from './_lib/steps'
import { ReflectionReviewAndPractice } from './_components/reflection-review-and-practice'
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

  if (!currentWeek || currentWeek.start !== weekStart) return null

  const boardUrl = '/?week=' + weekStart
  if (process.env.NODE_ENV === 'development' && simulation === 'true' && review === 'true') {
    return <SimulationReview boardUrl={boardUrl} />
  }
  const reflectionState = getReflectionState(currentWeek)
  const { completedAt: completed, weeklyTakeaway } = currentWeek

  const weekLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  }).formatRange(new Date(weekStart), new Date(shift(weekStart, 6)))

  if (completed && review === 'true' && reflectionState.pins.length) {
    return <ReflectionReviewAndPractice key={weekStart} boardUrl={boardUrl} weekLabel={weekLabel}
      initialGroupReflections={currentWeek.groupReflections} initialTakeaway={weeklyTakeaway} pinGroups={getWeekGroups(currentWeek)} pins={reflectionState.pins.map(pin => ({ ...pin }))}
      categories={reflectionState.categories.map(category => ({ ...category }))}
      drafts={Object.fromEntries(reflectionState.pinReflections.map(pinReflection => [pinReflection.pin.id, { ...pinReflection.draft }]))} />
  }
  const { savedScreen, pins, currentGroup, prioritizedItems, prioritizationLimit, canContinue } = reflectionState

  if (completed) redirect(boardUrl + '&view=summary')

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
  async function exit() {
    flushRef.current?.()
    try {
      await pending.current
      window.location.assign(boardUrl)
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

  if (currentScreen === 'sort') return (
    <main className="reflection flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-3">
        <div>
          <strong>
            Moodboard Reflections
          </strong>
          <p>{weekLabel}</p>
        </div>

        <div className="flex items-center gap-4">
          {feedback}
          <button className="secondary" onClick={exit}> Exit </button>
        </div>
      </header>

      <SortPins key={weekStart + ':' + pins.map(pinRecord => pinRecord.id).join(',')} pins={pins}
        groups={currentWeek.pinGroups ?? []} layout={currentWeek.layout} hidden={false}
        flushRef={flushRef} onSaveProgress={saveBoard} onContinue={(groups, layout) => saveBoard(groups, layout, true)} />
    </main>
  );

  const destination = reflectionState.destinations.find(item => item.key === currentScreen)
  const index = steps.findIndex(step => step.id === (destination ? 'annotate' : currentScreen.split(':')[0]))
  const narrowing = currentScreen === 'categories' || !!currentGroup
  const blocked = narrowing && !canContinue
  if (index < 0) redirect(boardUrl)

  const pinVisits = reflectionState.destinations.filter(item => item.kind === 'pin')
  const noteIndex = pinVisits.findIndex(item => item.key === currentScreen)

  return (
    <main className={'reflection mx-auto flex min-h-dvh flex-col py-8 ' + (destination || currentScreen === 'takeaway' ? 'max-w-[1600px] px-[3vw]' : 'max-w-5xl px-[6vw]')}>

      <div className="flex items-center justify-between gap-4">
        <div>
          <strong> Moodboard Reflections </strong>
          <p>{weekLabel}</p>
        </div>
        {currentScreen === 'takeaway'
          ? <TakeawayExit />
          : destination
            ? <button className="secondary" form="annotation" value="exit" formNoValidate> Exit </button>
            : <button className="secondary" onClick={exit}> Exit </button>}
      </div>

      <div role="progressbar" aria-label="Reflection progress" aria-valuenow={index + 1}
        aria-valuemin={0} aria-valuemax={steps.length} className="mt-6 h-1 bg-stone-200">
        <div className="h-full bg-stone-800 motion-safe:transition-[width]" style={{ width: (index + 1) / steps.length * 100 + '%' }} />
      </div>

      {currentScreen === 'takeaway'
        ? <WeeklyTakeaway key={weekStart} weekStart={weekStart} initialTakeaway={weeklyTakeaway}>
          <ReflectionPanel destinations={reflectionState.destinations} />
        </WeeklyTakeaway>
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
                }}

                onRenameGroup={(uid, name) => track(() => updateWeek(weekStart, weekRecord => {
                  const currentGroup = weekRecord.pinGroups?.find(pinGroup => pinGroup.uid === uid)
                  if (currentGroup) currentGroup.name = name
                }))} />

              : <PrioritizePins onTogglePinPriority={data => track(() => togglePriority(weekStart, currentScreen, data))} reflectionState={reflectionState} />}

            <form action={navigateReflection.bind(null, weekStart, currentScreen)} className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
              <button className="secondary" name="direction" value="back"> Back </button>
              <p aria-live="polite" className="text-center">
                {prioritizedItems.length} of {prioritizationLimit} prioritized · {feedback}
              </p>
              <button disabled={blocked} name="direction" value="next"> Next </button>
            </form>
          </>}
    </main>
  );
}

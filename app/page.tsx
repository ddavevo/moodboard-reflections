/**
 * Home — Weekly board
 *
 * Loads the selected week and connects the board to Are.na and the reflection flow.
 *
 * Receives:
 * - searchParams: Next.js supplies week, result, view and simulation from the URL.
 *
 * Manages:
 * - data follows browser storage. currentWeek is the matching week or an empty one.
 * - weekStart is the Monday used for all operations on that week.
 *
 * Sends out:
 * - Passes the current pins, full takeaway and summary to WeeklyBoard, or opens SimulationBoard.
 * - Gives PinImport the check and save callbacks and binds startReflection() to the start form.
 *
 * Saves through:
 * - importWeek() in store.ts merges pins. startReflection() in actions.ts starts or resumes reflection.
 *
 * Used by:
 * - Next.js at /
 */
'use client'
import { Button } from '@/app/_components/ui/button'
import { getTakeawayDraft } from './_lib/history'

import { use } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, emptyWeek, importWeek, missingPinCount, getActivePins, getReflectionState } from './_lib/store'
import { arenaPins } from './_lib/import-pins'
import { PinImport } from './_components/weekly-board/pin-import'
import { WeeklyBoard } from './_components/weekly-board/weekly-board'
import { SimulationBoard } from './reflection/simulate/_components/summary'
import { startReflection } from './reflection/_lib/actions'
import { monday, shift } from './_lib/week'

async function check(weekStart: string) {
  try {
    const count = await missingPinCount(weekStart, await arenaPins(weekStart))
    return count
      ? count + ' new ' + (count === 1 ? 'pin'
        : 'pins') + ' to import' : 'No new pins'

  } catch {
    return 'Couldn’t check Are.na. Try again.'
  }
}

async function save(weekStart: string) {
  try {
    await importWeek(weekStart, await arenaPins(weekStart))
  } catch (error) {
    console.error(error)
    return window.location.assign('/?week=' + weekStart + '&result=error')
  }
  window.location.assign('/?week=' + weekStart + '&result=saved')
}

function label(weekStart: string) {
  const format = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const end = new Date(shift(weekStart, 6))
  return `${format.format(new Date(weekStart))} - ${format.format(end)}, ${end.getUTCFullYear()}`
}

export default function Home({ searchParams }: { searchParams: Promise<{ week?: string, result?: string, view?: string, simulation?: string }> }) {
  const { week, result, view, simulation } = use(searchParams)
  const weekStart = monday(week)

  const data = useLiveQuery(() => db.weeks.orderBy('start').reverse().toArray())
  if (!data) return <p className="p-8"> Loading board… </p>

  const currentWeek = data.find(weekRecord => weekRecord.start === weekStart) ?? emptyWeek(weekStart)
  const weeks = data.filter(weekRecord => weekRecord.pins.some(pinRecord => pinRecord.active)).map(weekRecord => weekRecord.start).map(date => ({ start: date, label: label(date) }))
  const props = { weekStart, weekLabel: label(weekStart), weeks, result, view }

  if (process.env.NODE_ENV === 'development' && simulation === 'true') {
    return <SimulationBoard {...props} />
  }
  const { completedAt: completed, weeklyTakeaway } = currentWeek
  const pins = getActivePins(currentWeek)

  return (
    <WeeklyBoard {...props} pins={pins} reflectionState={completed ? getReflectionState(currentWeek) : null} weeklyTakeaway={getTakeawayDraft(weeklyTakeaway)}
      pinImport={!completed &&
      <PinImport empty={!pins.length} key={weekStart} check={check.bind(null, weekStart)} save={save.bind(null, weekStart)} />}>

      <form action={startReflection.bind(null, weekStart)}>
        <Button data-slot="open-reflection" disabled={!pins.length}>
          {currentWeek.savedScreen ? "Resume reflection" : "Start reflection"}
        </Button>
      </form>
    </WeeklyBoard>
  );
}

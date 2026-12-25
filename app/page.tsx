// Resolve the requested week and give Board its pins, import controls and reflection action.
'use client'

import { use } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, emptyWeek, importWeek, missingPinCount, pinsFor, sorting } from './_lib/store'
import { arenaPins } from './_lib/import-pins'
import { PinImport } from './_components/pin-import'
import { Board } from './_components/board'
import { SimulationBoard } from './reflection/simulate/_components/summary'
import { begin } from './reflection/_lib/actions'
import { monday, shift } from './_lib/week'

async function check(start: string) {
  try {
    const count = await missingPinCount(start, await arenaPins(start))
    return count
      ? count + ' new ' + (count === 1 ? 'pin'
        : 'pins') + ' to import' : 'No new pins'

  } catch {
    return 'Couldn’t check Are.na. Try again.'
  }
}

async function save(start: string) {
  try {
    await importWeek(start, await arenaPins(start))
  } catch (error) {
    console.error(error)
    return window.location.assign('/?week=' + start + '&result=error')
  }
  window.location.assign('/?week=' + start + '&result=saved')
}

function label(start: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .formatRange(new Date(start), new Date(shift(start, 6)))
}

export default function Home({ searchParams }: { searchParams: Promise<{ week?: string, result?: string, view?: string, simulation?: string }> }) {
  const { week, result, view, simulation } = use(searchParams)
  const start = monday(week)
  
  const data = useLiveQuery(() => db.weeks.orderBy('start').reverse().toArray())
  if (!data) return <p className="p-8"> Loading board… </p>

  const current = data.find(w => w.start === start) ?? emptyWeek(start)
  const weeks = data.filter(w => w.pins.some(p => p.active)).map(w => w.start).map(date => ({ start: date, label: label(date) }))
  const props = { start, dates: label(start), weeks, result, view }
  
  if (process.env.NODE_ENV === 'development' && simulation === 'true') {
    return <SimulationBoard {...props} />
  }
  const { completedAt: completed, takeaway } = current
  const pins = pinsFor(current)
  
  return (
    <Board {...props} pins={pins} state={completed ? sorting(current) : null} takeaway={takeaway}
      pinImport={!completed && 
      <PinImport key={start} check={check.bind(null, start)} save={save.bind(null, start)} />}>
      
      <form action={begin.bind(null, start)}>
        <button disabled={!pins.length}>
          {current.saved ? "Resume reflection" : "Start reflection"}
        </button>
      </form>
    </Board>
  );
}

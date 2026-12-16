import { imageDirectory } from './storage.ts'
import { PinImport } from './pin-import'
import { Board } from './board'
import { SimulationBoard } from './reflection/simulate/summary'
import { readdirSync } from 'node:fs'
import { redirect } from 'next/navigation'
import { begin } from './reflection/actions'
import { missingPinCount, importWeek, pinsFor, reflectionStep, weekResult, sorting, savedWeeks } from './store'
import { monday, shift } from './week'

export const dynamic = 'force-dynamic'

async function check(start:string) {
  'use server'
  try {
    const count = await missingPinCount(start)
    return count ? count+' new '+(count === 1 ? 'pin' : 'pins')+' to import' : 'No new pins'
  } catch {
    return 'Couldn’t check Are.na. Try again.'
  }
}

async function save(start:string) {
  'use server'
  try {
    await importWeek(start)
  } catch (error) {
    console.error(error)
    redirect('/?week='+start+'&result=error')
  }
  redirect('/?week='+start+'&result=saved')
}

function label(start:string) {
  return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
    .formatRange(new Date(start),new Date(shift(start,6)))
}

export default async function Home({searchParams}:{searchParams:Promise<{week?:string,result?:string,view?:string,simulation?:string}>}) {
  const {week,result,view,simulation} = await searchParams
  const start = monday(week)
  const weeks = savedWeeks().map(date => ({start:date,label:label(date)}))
  const props = {start,dates:label(start),weeks,files:readdirSync(imageDirectory),result,view}
  if (process.env.NODE_ENV === 'development' && simulation === 'true') {
    return <SimulationBoard {...props}/>
  }
  const {completed,takeaway} = weekResult(start)
  const pins = pinsFor(start)
  return <Board {...props} pins={pins} state={completed ? sorting(start) : null} takeaway={takeaway}
    pinImport={!completed && <PinImport key={start} check={check.bind(null,start)} save={save.bind(null,start)}/>}>
    <form action={begin.bind(null, start)}>
      <button disabled={!pins.length}>{reflectionStep(start) ? "Resume reflection" : "Start reflection"}</button>
    </form>
  </Board>
}

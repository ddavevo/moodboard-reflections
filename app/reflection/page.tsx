'use client'

import { use } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { SimulationReview } from './simulate/_components/summary'
import { WeekThumbnails } from './_components/week-thumbnails'
import { Takeaway, TakeawayExit } from './_components/takeaway'
import { Annotate } from './_components/annotate'
import { Narrow } from './_components/narrow'
import { redirect } from 'next/navigation'
import { Sort } from './_components/sort'
import { sorting, db, emptyWeek } from '../_lib/store'
import { monday, shift } from '../_lib/week'
import { steps } from './_lib/steps'
import { Walkthrough } from './_components/walkthrough'
import { choose, pick, move } from './_lib/actions'

export default function Reflection({searchParams}: {
  searchParams: Promise<{week?:string,review?:string,simulation?:string}>
}) {
  const {week,review,simulation} = use(searchParams)
  const start = monday(week)
  const current = useLiveQuery(async()=>await db.weeks.get(start) ?? emptyWeek(start),[start])
  if (!current || current.start!==start) return null
  const board = '/?week=' + start
  if (process.env.NODE_ENV === 'development' && simulation === 'true' && review === 'true') {
    return <SimulationReview board={board}/>
  }
  const state = sorting(current)
  const {completedAt:completed,takeaway} = current
  const dates = new Intl.DateTimeFormat('en-US', {
    month:'short', day:'numeric', year:'numeric', timeZone:'UTC'
  }).formatRange(new Date(start), new Date(shift(start, 6)))

  if (completed && review === 'true' && state.pins.length) {
    return <Walkthrough key={start} board={board} dates={dates}
      initial={takeaway} pins={state.pins.map(pin=>({...pin}))}
      categories={state.categories.map(category=>({...category}))}
      drafts={Object.fromEntries(state.notes.map(note=>[note.pin.id,{...note.draft}]))}/>
  }
  const {saved,position,pins,group,selected,maximum,ready} = state
  if (completed) redirect(board+'&view=summary')
  const screen = state.screen
  if (!saved || !screen || !pins.length) redirect(board)
  const pin = pins[position]
  const index = pin ? 0 : steps.findIndex(step => step.id === screen.split(':')[0])
  const narrowing = screen === 'categories' || !!group
  const blocked = pin ? !pin.category_id : narrowing && !ready
  if (index < 0) redirect(board)

  const noteIndex = state.notes.findIndex(item => item.key === screen)
  const note = state.notes[noteIndex]
  return <main className="reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8">
    <div className="flex items-center justify-between gap-4">
      <div><strong>Moodboard Reflections</strong><p>{dates}</p></div>
      {screen === 'takeaway' ? <TakeawayExit/> : note ? <button className="secondary" form="annotation"  value="exit" formNoValidate>Exit</button>
        : <a href={board} className="py-3">Exit</a>}
    </div>
    <div role="progressbar" aria-label="Reflection progress" aria-valuenow={index+1}
      aria-valuemin={0} aria-valuemax={steps.length} className="mt-6 h-1 bg-stone-200">
      <div className="h-full bg-stone-800 motion-safe:transition-[width]" style={{width: (index+1)/steps.length*100+'%'}}/>
    </div>
    {screen === 'takeaway' ? <Takeaway key={start} start={start} initial={takeaway}>
      <WeekThumbnails state={state}/>
    </Takeaway> :
    note ? <Annotate key={screen} start={start} item={{...note, pin:{...note.pin}, draft:{...note.draft}}} number={noteIndex+1}
      total={state.notes.length} src={note.pin.image_url}/> : <>
    {pin ? <Sort submit={choose.bind(null,start,pin.id)} state={state}/> : <Narrow submit={pick.bind(null,start,screen)} state={state}/>}
    <form action={move.bind(null,start,screen)} className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
      <button className="secondary" disabled={position===0} name="direction" value="back">Back</button>
      <p aria-live="polite" className="text-center">{narrowing ? (maximum ? `${selected.length} of ${maximum} selected · Saved` : 'No eligible categories') : pin?.category_id ? 'Choice saved' : 'Choose a category'}</p>
      <button disabled={blocked} name="direction" value="next">Next</button>
    </form>
    </>}
  </main>
}

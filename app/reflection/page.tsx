import { WeekThumbnails } from './week-thumbnails'
import { Takeaway, TakeawayExit } from './takeaway'
import { Recap } from './recap'
import { Annotate } from './annotate'
import { readdirSync } from 'node:fs'
import { Narrow } from './narrow'
import { redirect } from 'next/navigation'
import { Sort } from './sort'
import { sorting, weekResult } from '../store'
import { monday, shift } from '../week'
import { steps } from './steps'
import { FinishForm } from './finish-form'
import { Walkthrough } from './walkthrough'
import { choose, pick, move } from './actions'

export default async function Reflection({searchParams}: {
  searchParams: Promise<{week?:string,preview?:string,review?:string}>
}) {
  const {week,preview,review} = await searchParams
  const start = monday(week)
  const board = '/?week=' + start
  const state = sorting(start)
  const {completed,takeaway} = weekResult(start)
  const dates = new Intl.DateTimeFormat('en-US', {
    month:'short', day:'numeric', year:'numeric', timeZone:'UTC'
  }).formatRange(new Date(start), new Date(shift(start, 6)))

  const files = readdirSync('data/images')
  const sandbox = process.env.NODE_ENV === 'development' && preview === 'true'
  if (sandbox || (completed && review === 'true' && state.pins.length)) {
    return <Walkthrough key={start+String(sandbox)} board={board} dates={dates} files={files}
      preview={sandbox} initial={takeaway} pins={state.pins.map(pin=>({...pin}))}
      categories={state.categories.map(category=>({...category}))}
      drafts={Object.fromEntries(state.notes.map(note=>[note.pin.id,{...note.draft}]))}/>
  }
  const {saved,position,pins,group,selected,maximum,ready} = state
  const screen = completed ? 'recap' : state.screen
  if ((!saved && !completed) || !screen || !pins.length) redirect(board)
  const pin = completed ? undefined : pins[position]
  const index = pin ? 0 : steps.findIndex(step => step.id === screen.split(':')[0])
  const narrowing = screen === 'categories' || !!group
  const blocked = pin ? !pin.category_id : narrowing && !ready
  if (index < 0) redirect(board)

  const noteIndex = state.notes.findIndex(item => item.key === screen)
  const note = state.notes[noteIndex]
  const file = note && files.find(f => f.startsWith(note.pin.arena_block_id+'.'))
  return <main className="reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8">
    <div className="flex items-center justify-between gap-4">
      <div><strong>Friday reflection</strong><p>{dates}</p></div>
      {screen === 'takeaway' ? <TakeawayExit/> : note ? <button className="secondary" form="annotation"  value="exit" formNoValidate>Exit</button>
        : <a href={board} className="py-3">{completed ? 'Back to Board' : 'Exit'}</a>}
    </div>
    <div role="progressbar" aria-label="Reflection progress" aria-valuenow={index+1}
      aria-valuemin={0} aria-valuemax={steps.length} className="mt-6 h-1 bg-stone-200">
      <div className="h-full bg-stone-800 motion-safe:transition-[width]" style={{width: (index+1)/steps.length*100+'%'}}/>
    </div>
    {screen === 'takeaway' ? <Takeaway key={start} start={start} initial={takeaway}>
      <WeekThumbnails files={files} state={state}/>
    </Takeaway> :
    screen === 'recap' ? <>
      <Recap files={files} state={state} takeaway={takeaway} completed={completed}/>
      {!completed && <div className="flex justify-between border-t border-stone-200 pt-6">
        <form action={move.bind(null,start,'recap')}>
          <button className="secondary" name="direction" value="back">Back</button>
        </form>
        <FinishForm start={start}/>
      </div>}
    </> :
    note ? <Annotate key={screen} start={start} item={{...note, pin:{...note.pin}, draft:{...note.draft}}} number={noteIndex+1}
      total={state.notes.length} src={file ? '/images/'+file : note.pin.image_url}/> : <>
    {pin ? <Sort files={files} submit={choose.bind(null,start,pin.id)} state={state}/> : <Narrow files={files} submit={pick.bind(null,start,screen)} state={state}/>}
    <form action={move.bind(null,start,screen)} className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
      <button className="secondary" disabled={position===0} name="direction" value="back">Back</button>
      <p aria-live="polite" className="text-center">{narrowing ? (maximum ? `${selected.length} of ${maximum} selected · Saved` : 'No eligible categories') : pin?.category_id ? 'Choice saved' : 'Choose a category'}</p>
      <button disabled={blocked} name="direction" value="next">Next</button>
    </form>
    </>}
  </main>
}

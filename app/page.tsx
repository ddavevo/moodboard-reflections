import { Agentation } from "agentation";
import { readdirSync } from 'node:fs'
import { redirect } from 'next/navigation'
import { begin } from './reflection/actions'
import { Recap } from './reflection/recap'
import { SavedWeeks } from './saved-weeks'
import { importWeek, pinsFor, reflectionStep, weekResult, sorting, savedWeeks } from './store'
import { monday, shift } from './week'
import { Preview } from './preview'

export const dynamic = 'force-dynamic'

async function save(form:FormData) {
  'use server'
  const start = monday(String(form.get('week')))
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

export default async function Home({searchParams}:{searchParams:Promise<{week?:string,result?:string,view?:string}>}) {
  const {week,result,view} = await searchParams
  const start = monday(week)
  const {completed,takeaway} = weekResult(start)
  const summary = completed && view === 'summary'
  const state = completed ? sorting(start) : null
  const prioritized = new Set(state?.notes.map(note => note.pin.id))
  const weeks = savedWeeks().map(date => ({start:date,label:label(date)}))
  const viewQuery = summary ? '&view=summary' : ''
  const pins = pinsFor(start)
  const files = readdirSync('data/images')
  return <main className="mx-auto max-w-[1600px] px-[5vw] pb-20">
    <header className="flex flex-wrap items-center justify-between gap-4 py-7">
      <strong>Friday reflection <span className="ml-3 font-normal text-stone-500">Board</span></strong>
      <div className="flex flex-wrap gap-3">
      <form action={save}>
        <input type="hidden" name="week" value={start}/>
        <button className="secondary">Import week</button>
      </form>
      {process.env.NODE_ENV === 'development' && <a className="self-center text-sm underline underline-offset-4" href={'/reflection?week='+start+'&preview=true'}>Preview reflection</a>}
      {completed ? <a className="rounded-lg bg-stone-800 px-4 py-3 text-sm text-white" href={'/reflection?week='+start+'&review=true'}>Review reflection</a> : <form action={begin.bind(null, start)}>
        <button disabled={!pins.length}>{reflectionStep(start) ? "Resume reflection" : "Start reflection"}</button>
      </form>}
      </div>
    </header>
    <section className="flex flex-wrap items-end justify-between gap-5 pt-12 pb-8">
      <div>
        <nav className="flex items-center gap-4">
          <h1>{label(start)}</h1>
          <div className="flex gap-2">
            <a aria-label="Previous week" href={'/?week='+shift(start,-7)+viewQuery}>‹</a>
            <a aria-label="Next week" href={'/?week='+shift(start,7)+viewQuery}>›</a>
          </div>
        </nav>
        <p className="mt-2">{pins.length} {pins.length===1?'pin':'pins'} from Are.na{completed && ' · Week complete'}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {weeks.length > 0 && <SavedWeeks weeks={weeks} summary={summary}/>}
        <form action="/" className="flex flex-wrap items-center gap-3">
        {summary && <input type="hidden" name="view" value="summary"/>}
        <input aria-label="Choose a date in the week" type="date" name="week" defaultValue={start} required/>
        <button className="secondary">Show week</button>
        </form>
      </div>
    </section>
    {completed && result === 'completed' && <p role="status" className="mb-5 rounded-lg bg-[#e8efe4] px-4 py-3 text-sm text-[#31442b]">
      <strong>Reflection saved.</strong> This week is complete. You can revisit it in Summary.
    </p>}
    {completed && <div className="week-views" role="group" aria-label="Week view">
      <a aria-current={!summary ? 'page' : undefined} href={'/?week='+start}>All pins</a>
      <a aria-current={summary ? 'page' : undefined} href={'/?week='+start+'&view=summary'}>Summary</a>
    </div>}
    {result==='error' && <p role="alert">Import failed. Check your connection and Are.na settings. Saved pins are still available.</p>}
    {result==='saved' && <p role="status" className="mb-5">Import complete.</p>}
    {!pins.length && <p className="py-24 text-center">{result==='saved'?'No pins were created this week.':'No saved pins for this week. Select Import week to fetch them from Are.na.'}</p>}
    {summary && state ? <div className="max-w-4xl">
      <Recap state={state} takeaway={takeaway} files={files} completed embedded/>
    </div> : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-9">
      {pins.map(pin=>{
        const file = files.find(name=>name.startsWith(pin.arena_block_id+'.'))
        const src = file ? '/images/'+file : pin.image_url
        const domain = pin.source_url && new URL(pin.source_url).hostname.replace(/^www\./,'')
        const title = pin.title || domain || pin.type
        const card = <>
          <div className="relative">
            <Preview key={src} src={src} title={title}/>
            {prioritized.has(pin.id) && <span className="absolute left-2 top-2 rounded bg-stone-900 px-2 py-1 text-xs text-white">Prioritized</span>}
          </div>
          {src && <div className="truncate mt-3" title={title}>{title}</div>}
          {domain && <p className="mt-1">{domain} ↗</p>}
        </>
        return pin.source_url
          ? <a className="min-w-0" key={pin.id} href={pin.source_url} target="_blank" rel="noreferrer">{card}</a>
          : <article key={pin.id}>{card}</article>
      })}
    </div>}
    {process.env.NODE_ENV === "development" && <Agentation />}
  </main>
}

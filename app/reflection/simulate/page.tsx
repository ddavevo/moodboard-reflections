import { imageDirectory } from '../../storage.ts'
import { readdirSync } from 'node:fs'
import { notFound } from 'next/navigation'
import { pinsFor, savedWeeks } from '../../store'
import { WeekPicker } from './week-picker'
import { monday, shift } from '../../week'
import { Walkthrough } from '../walkthrough'

export default async function Simulate({searchParams}:{searchParams:Promise<{week?:string|string[]}>}) {
  if (process.env.NODE_ENV !== 'development') notFound()

  const {week} = await searchParams
  const weeks = savedWeeks()
  const dates = new Intl.DateTimeFormat('en-US',{
    month:'short', day:'numeric', year:'numeric', timeZone:'UTC'
  })
  const label = (start:string)=>dates.formatRange(new Date(start),new Date(shift(start,6)))
  if (!week && weeks.length) {
    return <main className="mx-auto max-w-xl px-6 py-12">
      <div className="mb-10 flex items-center justify-between">
        <strong>Simulation · Nothing is saved</strong>
        <a href="/">Back to Board</a>
      </div>
      <h1 className="mb-3">Choose your weeks</h1>
      <WeekPicker weeks={weeks.map(start=>({start,label:label(start)}))}/>
    </main>
  }

  const requested = new Set((Array.isArray(week) ? week : [week]).map(day=>monday(day)))
  const selected = weeks.filter(start=>requested.has(start))
  // Saved weeks are newest first. Keep the latest occurrence of each block.
  const seen = new Set<number>()
  const imported = selected.flatMap(pinsFor).filter(pin=>{
    if (seen.has(pin.arena_block_id)) return false
    seen.add(pin.arena_block_id)
    return true
  })
  const start = selected[0] ?? monday()
  const source = imported.length ? imported : ['Typography','Color','Composition'].map((title,i)=>({
    title,id:-i-1,arena_block_id:-i-1,type:'Text',created_at:'',
    source_url:null,image_url:null
  }))

  return <Walkthrough key={selected.join(',')} simulation board={'/?week='+start}
    dates={selected.length>1 ? selected.length+' weeks combined' : imported.length ? label(start) : 'Sample pins'} files={readdirSync(imageDirectory)}
    pins={source.map(pin=>({...pin,category_id:null,rank:null}))}
    categories={[{id:1,name:'Miscellaneous',is_misc:1,rank:null}]}
    initial="" drafts={{}}/>
}

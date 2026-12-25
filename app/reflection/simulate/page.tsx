/**
 * Simulate — Practice with saved pins
 *
 * Builds a development-only practice set from one or more weeks.
 *
 * Receives:
 * - searchParams: Next.js supplies week as a single date or repeated dates.
 *
 * Manages:
 * - data follows saved weeks. selected holds requested dates with active pins.
 * - seen keeps the newest occurrence of each block. Sample pins fill an empty set.
 *
 * Sends out:
 * - Offers WeekPicker or sends a fresh set of pins and empty answers to Walkthrough.
 *
 * Used by:
 * - Next.js at /reflection/simulate
 */
'use client'

import { use } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { notFound } from 'next/navigation'
import { pinsFor, db } from '../../_lib/store'
import { WeekPicker } from './_components/week-picker'
import { monday, shift } from '../../_lib/week'
import { Walkthrough } from '../_components/walkthrough'

export default function Simulate({searchParams}:{searchParams:Promise<{week?:string|string[]}>}) {
  if (process.env.NODE_ENV !== 'development') notFound()

  const {week} = use(searchParams)
  const data = useLiveQuery(()=>db.weeks.orderBy('start').reverse().toArray())
  if (!data) return null
  const weeks = data.filter(w=>w.pins.some(p=>p.active)).map(w=>w.start)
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
  const imported = data.filter(w=>selected.includes(w.start)).flatMap(pinsFor).filter(pin=>{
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
    dates={selected.length>1 ? selected.length+' weeks combined' : imported.length ? label(start) : 'Sample pins'}
    pins={source.map(pin=>({...pin,id:pin.arena_block_id,active:true,category_id:null,rank:null}))}
    categories={[{id:1,name:'Miscellaneous',is_misc:1,rank:null}]}
    initial="" drafts={{}}/>
}

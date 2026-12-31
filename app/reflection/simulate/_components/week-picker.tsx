/**
 * WeekPicker — Practice dates
 *
 * Lets the user combine saved weeks in one simulation.
 *
 * Receives:
 * - weeks: Simulate supplies Monday dates and readable labels.
 *
 * Manages:
 * - selected holds checked dates, starting with the first week.
 *
 * Sends out:
 * - Submits one week parameter per checked date to /reflection/simulate.
 *
 * Used by:
 * - Simulate
 */
'use client'

import { Button } from '@/app/_components/ui/button'
import { useState } from 'react'

export function WeekPicker({weeks}:{weeks:{start:string,label:string}[]}) {
  const [selected,setSelected] = useState([weeks[0].start])
  return <form action="/reflection/simulate" method="get">
    <fieldset>
      <legend className="mt-2 text-stone-600">Choose one week or combine several. Repeated pins appear once.</legend>
      <div className="my-6 max-h-[50dvh] space-y-2 overflow-y-auto">
        {weeks.map(({start,label})=>{
          const checked = selected.includes(start)
          return <label key={start} className={`flex cursor-pointer items-center gap-4 rounded-lg border p-4 text-base ${checked ? 'border-stone-600 bg-[#eff1e9]' : 'border-stone-300'}`}>
            <input type="checkbox" name="week" value={start} checked={checked}
              className="size-5 accent-stone-800"
              onChange={()=>setSelected(checked ? selected.filter(day=>day!==start) : [...selected,start])}/>
            {label}
          </label>
        })}
      </div>
    </fieldset>
    <div className="flex items-center justify-between gap-4">
      <p aria-live="polite">{selected.length} {selected.length===1 ? 'week' : 'weeks'} selected</p>
      <Button disabled={!selected.length}>Start simulation</Button>
    </div>
  </form>
}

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

import { Checkbox } from '@/app/_components/ui/checkbox'
import { Button } from '@/app/_components/ui/button'
import { useState } from 'react'

export function WeekPicker({weeks}:{weeks:{start:string,label:string}[]}) {
  const [selected,setSelected] = useState([weeks[0].start])
  return <form action="/reflection/simulate" method="get">
    <fieldset>
      <legend className="mt-2 text-stone-600">Choose one week or combine several. Repeated pins appear once.</legend>
      <div className="my-6 max-h-[50dvh] flex flex-col gap-2 overflow-y-auto">
        {weeks.map(({start,label})=>{
          const checked = selected.includes(start)
          return <label key={start} data-slot="week-option" data-checked={checked}
            className="flex cursor-pointer items-center gap-4 rounded-lg border border-border p-4 text-base data-[checked=true]:border-primary data-[checked=true]:bg-selection">
            <Checkbox data-slot="week-checkbox" name="week" value={start} checked={checked}
              onCheckedChange={next => setSelected(days => next ? [...days, start] : days.filter(day => day !== start))} />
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

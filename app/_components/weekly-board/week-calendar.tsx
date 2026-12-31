/**
 * WeekCalendar — Browse weeks in WeeklyBoard.
 * Inputs: selected Monday, current Monday, saved weeks and URL options.
 * State: monthStart controls the visible month. No refs or saves.
 * Output: links open the Monday containing the chosen date.
 */
'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monday, shift } from '../../_lib/week'
import { cn } from '../../_lib/utils'

const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

function firstOfMonth(day: string) {
  return day.slice(0, 8) + '01'
}

export type WeekCalendarProps = {
  weekStart: string
  current: string
  weeks: {start: string, label: string}[]
  query: string
}

export function WeekCalendar({weekStart, current, weeks, query}: WeekCalendarProps) {
  const [monthStart, setMonthStart] = useState(firstOfMonth(weekStart))
  const previous = firstOfMonth(shift(monthStart, -1))
  const next = firstOfMonth(shift(monthStart, 31))
  const offset = new Date(monthStart).getUTCDay()
  const days = new Date(shift(next, -1)).getUTCDate()
  const monthCells = Math.ceil((days + offset) / 7) * 7
  // Sunday starts a new row, even when the selected Monday is in the final row.
  const count = shift(monthStart, monthCells - offset) === shift(weekStart, 6)
    ? monthCells + 7 : monthCells
  const href = (start: string) => '/?week=' + start + query
  const shortcuts = weeks.filter(week => week.start !== weekStart && week.start <= current)
    .sort((a, b) => b.start.localeCompare(a.start)).slice(0, 2)

  return <>
    {shortcuts.map(week =>
      <div key={week.start} className="border-b border-divider px-1 py-1 first:pt-0">
        <a href={href(week.start)} data-week={week.start}
          className="block rounded px-2 py-1.5 font-medium hover:bg-zinc-100">{week.label}</a>
      </div>
    )}
    <div className="grid gap-4 p-3">
      <div className="flex items-center justify-between font-medium">
        <button type="button" aria-label="Previous month" onClick={() => setMonthStart(previous)}
          className="grid size-7 place-items-center rounded hover:bg-zinc-100"><ChevronLeft size={16} /></button>
        <span aria-live="polite">{monthLabel.format(new Date(monthStart))}</span>
        <button type="button" aria-label="Next month" onClick={() => setMonthStart(next)}
          disabled={next > shift(current, 6)}
          className="grid size-7 place-items-center rounded enabled:hover:bg-zinc-100 disabled:opacity-30"><ChevronRight size={16} /></button>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center">
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(name =>
          <span key={name} className="py-1 text-xs text-zinc-500">{name}</span>
        )}
        {Array.from({length: count}, (_, index) => {
          const day = shift(monthStart, index - offset)
          const start = monday(day)
          const selected = start === weekStart
          const number = Number(day.slice(-2))
          const style = cn('grid h-9 place-items-center',
            (day < monthStart || day >= next || start > current) && 'text-zinc-400',
            selected && 'bg-zinc-100 text-zinc-950',
            selected && index % 7 === 0 && 'rounded-r',
            day === weekStart && 'rounded bg-zinc-900 text-white')
          return start > current ? <span key={day} className={style}>{number}</span> :
            <a key={day} href={href(start)} aria-label={dayLabel.format(new Date(day))}
              aria-current={day === weekStart ? 'date' : undefined}
              className={cn(style, day !== weekStart && 'hover:rounded hover:bg-zinc-200')}>{number}</a>
        })}
      </div>
    </div>
  </>
}

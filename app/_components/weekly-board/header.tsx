/**
 * Header — WeeklyBoard's logo, week navigation and profile menu.
 *
 * Receives the displayed Monday, its label, saved weeks and link query.
 * Simulation hides the profile menu. WeekCalendar handles browsing and
 * DataBackup handles backup actions. No local state, refs, callbacks or saves.
 */
import styles from './weekly-board.module.css'
import { cn } from '@/app/_lib/utils'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/app/_components/ui/popover'
import { Button } from '@/app/_components/ui/button'
import { DataBackup } from './data-backup'
import { WeekCalendar, type WeekCalendarProps } from './week-calendar'
import { monday, shift } from '../../_lib/week'

export type HeaderProps = {
  weekStart: string
  weekLabel: string
  weeks: WeekCalendarProps['weeks']
  query: string
  simulation?: boolean
}

export function Header({ weekStart, weekLabel, weeks, query, simulation }: HeaderProps) {
  const current = monday()

  return (
    <>
      <div className="flex items-center gap-4 max-sm:contents">
        <img src="/paper.png" alt="Moodboard Reflections" width="64" height="42" className="h-[42px] w-16 object-cover" />
        <nav data-slot="week-navigation" aria-label="Week" className={cn(styles.navigation, 'flex items-center gap-1 max-sm:order-last max-sm:w-full max-sm:justify-center')}>
          <a data-slot="previous-week" aria-label="Previous week" href={'/?week=' + shift(weekStart, -7) + query}><ChevronLeft className="size-4" aria-hidden /></a>
          <Popover>
            <PopoverTrigger asChild>
              <Button data-slot="browse-weeks" variant="secondary" aria-label={`Browse weeks, ${weekLabel}`}
                className="flex h-10 items-center gap-2 rounded-lg border-zinc-200 px-3 font-medium text-zinc-950 hover:bg-zinc-100">
                {weekLabel}<ChevronDown className="size-4" aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent data-slot="week-browser" aria-label="Browse weeks" align="start"
              className="block w-[312px] max-w-[90vw] rounded-lg px-0 py-1 text-sm">
              <WeekCalendar weekStart={weekStart} current={current} weeks={weeks} query={query} />
            </PopoverContent>
          </Popover>
          {weekStart < current ? <>
            <a data-slot="next-week" aria-label="Next week" href={'/?week=' + shift(weekStart, 7) + query}><ChevronRight className="size-4" aria-hidden /></a>
            <a data-slot="current-week" aria-label="Current week" href={'/?week=' + current + query}><ChevronsRight className="size-5" aria-hidden /></a>
          </> : <>
            <button data-slot="next-week-disabled" aria-label="Next week" disabled><ChevronRight className="size-4" aria-hidden /></button>
            <button aria-label="Current week" disabled><ChevronsRight className="size-5" aria-hidden /></button>
          </>}
        </nav>
      </div>
      {!simulation && <DataBackup />}
    </>
  )
}

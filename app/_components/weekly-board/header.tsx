/**
 * Header — WeeklyBoard's logo, week navigation and profile menu.
 *
 * Receives the displayed Monday, its label, saved weeks and link query.
 * WeekNavigation also renders in Reflection, where onClick waits for pending saves.
 * Simulation hides the profile menu. WeekCalendar handles browsing and
 * DataBackup handles backup actions. No local state, refs or saves.
 */
import styles from './weekly-board.module.css'
import { cn } from '@/app/_lib/utils'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/app/_components/ui/popover'
import { Button } from '@/app/_components/ui/button'
import { Tooltip, TooltipProvider } from '@/app/_components/ui/tooltip'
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
  return (
    <>
      <WeekNavigation weekStart={weekStart} weekLabel={weekLabel} weeks={weeks} query={query} />
      {!simulation && <DataBackup />}
    </>
  )
}

export function WeekNavigation({ weekStart, weekLabel, weeks, query, onClick, onCalendarOpenChange }: Omit<HeaderProps, 'simulation'> & {
  onCalendarOpenChange?: (open: boolean) => void
  onClick?: React.MouseEventHandler<HTMLDivElement>
}) {
  const current = monday()
  return (
    <div onClick={onClick} className="flex items-center gap-4 max-sm:contents">
      <a href="/" className="hover:-rotate-360 transition duration-1000 cubic-bezier(0,1,0,1)">
        <img src="/paper.png" alt="Moodboard Reflections" width="64" height="42" className="h-[42px] w-16 object-cover" />
      </a>
      <nav data-slot="week-navigation" aria-label="Week" className={cn(styles.navigation, 'flex items-center gap-1 max-sm:order-last max-sm:w-full max-sm:justify-center')}>
        <TooltipProvider>
          <Tooltip label="Previous week">
            <Button variant="ghost" size="icon" data-slot="previous-week" aria-label="Previous week" href={'/?week=' + shift(weekStart, -7) + query}>
              <ChevronLeft aria-hidden />
            </Button>
          </Tooltip>
          <Popover onOpenChange={onCalendarOpenChange}>
            <PopoverTrigger asChild>
              <Button data-slot="browse-weeks" variant="secondary" aria-label={`Browse weeks, ${weekLabel}`}
                className="flex h-10 items-center gap-2 rounded-lg border-zinc-200 px-3 font-medium text-zinc-950 hover:bg-zinc-100">
                {weekLabel}
                <ChevronDown size={16} aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent data-slot="week-browser" aria-label="Browse weeks" align="start"
              className="block w-[312px] max-w-[90vw] rounded-lg px-0 py-1 text-sm">
              <WeekCalendar weekStart={weekStart} current={current} weeks={weeks} query={query} />
            </PopoverContent>
          </Popover>
          {weekStart < current
            ? <>
              <Tooltip label="Next week">
                <Button variant="ghost" size="icon" data-slot="next-week" aria-label="Next week" href={'/?week=' + shift(weekStart, 7) + query}>
                  <ChevronRight aria-hidden />
                </Button>
              </Tooltip>
              <Tooltip label="Current week">
                <Button variant="ghost" size="icon" data-slot="current-week" aria-label="Current week" href={'/?week=' + current + query}>
                  <ChevronsRight aria-hidden />
                </Button>
              </Tooltip>
            </>
            : <>
              <Tooltip label="Next week">
                <Button variant="ghost" size="icon" data-slot="next-week-disabled" aria-label="Next week" disabled>
                  <ChevronRight aria-hidden />
                </Button>
              </Tooltip>
              <Tooltip label="Current week">
                <Button variant="ghost" size="icon" aria-label="Current week" disabled>
                  <ChevronsRight aria-hidden />
                </Button>
              </Tooltip>
            </>}
        </TooltipProvider>
      </nav>
    </div>
  )
}

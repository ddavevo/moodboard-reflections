/**
 * SavedWeeks — Week picker
 *
 * Lets the user jump to a previously imported week.
 *
 * Receives:
 * - weeks: WeeklyBoard supplies Monday dates and readable labels.
 * - view: Keeps an explicit Board or Summary choice when changing weeks.
 *
 * - onSelectWeek: Optional local selection handler for the design system.
 *
 * Manages:
 * - ready keeps selection disabled until the browser can handle it.
 *
 * Sends out:
 * - Calls onSelectWeek when supplied. Otherwise opens the home page with the chosen week in the URL.
 *
 * Used by:
 * - WeeklyBoard and ApplicationExamples
 */
'use client'

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { useEffect, useState } from 'react'

export function SavedWeeks({weeks, view, onSelectWeek}: {onSelectWeek?: (start: string) => void, weeks: {start: string, label: string}[], view?: 'board' | 'summary'}) {

  // Wait until the change handler can navigate before accepting a selection.
  const [ready,setReady] = useState(false)

  useEffect(() => setReady(true), [])
  return (
    <Select disabled={!ready} onValueChange={start => {
      if (onSelectWeek) return onSelectWeek(start)
      window.location.assign('/?week=' + start + (view ? '&view=' + view : ''))
    }}>
      <SelectTrigger data-slot="saved-week-trigger" aria-label="Jump to a saved week">
        <SelectValue placeholder="Saved weeks" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {weeks.map(week =>
            <SelectItem key={week.start} value={week.start} data-week={week.start}>
              {week.label}
            </SelectItem>
          )}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

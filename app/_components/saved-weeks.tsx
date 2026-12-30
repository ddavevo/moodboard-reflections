/**
 * SavedWeeks — Week picker
 *
 * Lets the user jump to a previously imported week.
 *
 * Receives:
 * - weeks: WeeklyBoard supplies Monday dates and readable labels.
 * - view: Keeps an explicit Board or Summary choice when changing weeks.
 *
 * Manages:
 * - ready keeps selection disabled until the browser can handle it.
 *
 * Sends out:
 * - Opens the home page with the chosen week in the URL.
 *
 * Used by:
 * - WeeklyBoard
 */
'use client'

import { useEffect, useState } from 'react'

export function SavedWeeks({weeks, view}: {weeks: {start: string, label: string}[], view?: 'board' | 'summary'}) {

  // Wait until the change handler can navigate before accepting a selection.
  const [ready,setReady] = useState(false)

  useEffect(() => setReady(true), [])
  return (
    <select disabled={!ready} aria-label="Jump to a saved week" defaultValue=""
      className="max-w-full cursor-pointer rounded-lg border border-stone-300 px-3 py-2.5"
      onChange= {event => {
        window.location.assign('/?week='+event.target.value+(view ? '&view=' + view : ''))
      }}>

      <option value="" disabled>
        Saved weeks
      </option>

      {weeks.map(week =>
        <option key={week.start} value={week.start}>
          {week.label}
        </option>
      )}
    </select>
  );
}

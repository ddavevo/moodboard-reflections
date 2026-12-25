// Navigate by Monday date while keeping the summary preference.
'use client'

import { useEffect, useState } from 'react'

export function SavedWeeks({weeks, summary}: {weeks: {start: string, label: string}[], summary: boolean}) {
  
  // Wait until the change handler can navigate before accepting a selection.
  const [ready,setReady] = useState(false)

  useEffect(() => setReady(true), [])
  return (
    <select disabled={!ready} aria-label="Jump to a saved week" defaultValue=""
      className="max-w-full cursor-pointer rounded-lg border border-stone-300 px-3 py-2.5"
      onChange= {event => {
        window.location.assign('/?week='+event.target.value+(summary ? '&view=summary' : ''))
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

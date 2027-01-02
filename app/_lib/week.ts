/**
 * Calendar helpers
 *
 * Assigns each connection to a week using Los Angeles calendar dates.
 *
 * Inputs:
 * - localDay accepts a Date. 
 * - monday takes a date string. 
 * - formatWeekLabel displays the Monday through Sunday range for board and sorting headers.
 * - shift takes a day and day count.
 *
 * Outputs:
 * - Returns YYYY-MM-DD strings. 
 * - monday falls back to the current local day for invalid input.
 * - shift uses UTC arithmetic to avoid losing a day at daylight saving changes.
 *
 * Used by:
 * - Pages, WeeklyBoard, weekly imports and backup validation
 */
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' })
export function localDay(date = new Date()) {
  return calendar.format(date)
}

// Use UTC only for calendar math so daylight saving never shifts a date.
export function shift(day: string, numberOfDaysToMove: number) {
  const date = new Date(day)
  date.setUTCDate(date.getUTCDate() + numberOfDaysToMove)
  return date.toISOString().slice(0, 10)
}

export function monday(day = '') {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Number.isFinite(Date.parse(day)) || shift(day, 0) !== day)
    day = localDay()
  return shift(day, -((new Date(day).getUTCDay() + 6) % 7))
}

export function formatWeekLabel(weekStart: string) {
  const format = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const end = new Date(shift(weekStart, 6))
  return `${format.format(new Date(weekStart))} - ${format.format(end)}, ${end.getUTCFullYear()}`
}

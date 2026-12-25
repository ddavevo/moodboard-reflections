// Use Los Angeles dates to decide which Monday owns a connection.
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' })
export function localDay(date = new Date()) {
  return calendar.format(date)
}

// Use UTC only for calendar math so daylight saving never shifts a date.
export function shift(day: string, days: number) {
  const date = new Date(day)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function monday(day = '') {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Number.isFinite(Date.parse(day)) || shift(day, 0) !== day)
    day = localDay()
  return shift(day, -((new Date(day).getUTCDay() + 6) % 7))
}

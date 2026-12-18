export const pluralize = (count: number, singular: string): string =>
  `${count} ${count === 1 ? singular : `${singular}s`}`

// Dates are shown in UTC, so every visitor sees the same day as the full timestamp (D16).
const SHORT_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const LONG_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const twoDigits = (n: number): string => String(n).padStart(2, '0')

const toDate = (iso: string): Date | null => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "Dec 3, 2026", or null for a date that doesn't parse. */
export const formatShortDate = (iso: string): string | null => {
  const date = toDate(iso)
  return date && SHORT_DATE.format(date)
}

/** "December 3, 2026, 14:22 UTC", or null for a date that doesn't parse. */
export const formatTimestamp = (iso: string): string | null => {
  const date = toDate(iso)
  if (!date) return null
  const time = `${twoDigits(date.getUTCHours())}:${twoDigits(date.getUTCMinutes())}`
  return `${LONG_DATE.format(date)}, ${time} UTC`
}

/** "1,284" */
export const formatCount = (count: number): string => count.toLocaleString('en-US')

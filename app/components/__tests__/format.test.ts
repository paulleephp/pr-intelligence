/**
 * app/components/_lib/format.ts: dates in UTC (D16, S7-T9), so every visitor sees the same day,
 * and counts with thousands separators.
 */
import { describe, expect, it } from 'vitest'
import { formatCount, formatShortDate, formatTimestamp, pluralize } from '../_lib/format'

describe('formatShortDate', () => {
  it.each([
    ['2026-12-03T14:22:00Z', 'Dec 3, 2026'],
    ['2026-01-01T00:00:00Z', 'Jan 1, 2026'],
    // 23:30 in New York is already the next day in UTC.
    ['2026-12-03T23:30:00-05:00', 'Dec 4, 2026'],
  ])('shows %j as %j', (iso, text) => {
    expect(formatShortDate(iso)).toBe(text)
  })

  it.each(['', 'not a date', '2026-13-45T00:00:00Z'])('gives null for %j', (iso) => {
    expect(formatShortDate(iso)).toBeNull()
  })
})

describe('formatTimestamp', () => {
  it.each([
    ['2026-12-03T14:22:00Z', 'December 3, 2026, 14:22 UTC'],
    ['2026-01-05T03:07:59Z', 'January 5, 2026, 03:07 UTC'],
    ['2026-12-03T23:30:00-05:00', 'December 4, 2026, 04:30 UTC'],
  ])('shows %j as %j', (iso, text) => {
    expect(formatTimestamp(iso)).toBe(text)
  })

  it.each(['', 'not a date'])('gives null for %j', (iso) => {
    expect(formatTimestamp(iso)).toBeNull()
  })
})

describe('formatCount', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1284, '1,284'],
    [1234567, '1,234,567'],
  ])('shows %i as %j', (count, text) => {
    expect(formatCount(count)).toBe(text)
  })
})

describe('pluralize', () => {
  it.each([
    [0, '0 files'],
    [1, '1 file'],
    [2, '2 files'],
  ])('says %i as %j', (count, text) => {
    expect(pluralize(count, 'file')).toBe(text)
  })
})

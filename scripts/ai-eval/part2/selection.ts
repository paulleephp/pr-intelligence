// Which PRs a run sends, and what it writes (the user, 2026-12-24): `--skip <n>` leaves out the
// first n PRs and `--limit <n>` sends at most n after them. A run with --skip adds to the run's
// file, replacing the lines of the cases it sent again, so a set can be sent a few PRs at a time;
// a run without it replaces the file. `--cases <n,n,…>` sends only the PRs holding those findings
// (the user, 2026-12-25), to repeat a few cases; it replaces the file too.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, DATA_FILES_PART2, readJsonl } from '../data-files'
import type { PrBatch } from './batches'
import type { RunRecord } from './types'

const isCount = (value: number, min: number): boolean => Number.isInteger(value) && value >= min

/**
 * Throws unless --limit is above 0 and --skip is 0 or more, when given, and --cases holds finding
 * numbers and comes on its own.
 */
export const checkSelection = (limit?: number, skip?: number, cases?: number[]): void => {
  if (limit !== undefined && !isCount(limit, 1))
    throw new Error('Pass --limit as a whole number above 0.')
  if (skip !== undefined && !isCount(skip, 0))
    throw new Error('Pass --skip as a whole number, 0 or more.')
  if (cases === undefined) return
  if (limit !== undefined || skip !== undefined)
    throw new Error('Pass --cases on its own, without --skip or --limit.')
  if (cases.length === 0 || !cases.every((n) => isCount(n, 1)))
    throw new Error('Pass --cases as finding numbers, e.g. 1,3,23.')
}

const sends = (batch: PrBatch, n: number): boolean => batch.sent.some((c) => c.metadata.n === n)

/**
 * The PRs that send any of `cases`, each whole, so its message is the same as in a full run. Throws
 * for a finding no PR sends: one left out by the cap, or not in the set.
 */
export const selectCases = (batches: PrBatch[], cases: number[]): PrBatch[] => {
  const missing = cases.filter((n) => !batches.some((batch) => sends(batch, n)))
  if (missing.length > 0) throw new Error(`No PR sends ${missing.map((n) => `#${n}`).join(', ')}.`)
  return batches.filter((batch) => cases.some((n) => sends(batch, n)))
}

/** The items after the first `skip`, at most `limit` of them. */
export const select = <T>(items: T[], limit?: number, skip = 0): T[] =>
  items.slice(skip, limit === undefined ? undefined : skip + limit)

/** The earlier lines whose cases weren't sent again, then the new ones, in case order. */
export const mergeRecords = (earlier: RunRecord[], fresh: RunRecord[]): RunRecord[] => {
  const sent = new Set(fresh.map((r) => r.n))
  return [...earlier.filter((r) => !sent.has(r.n)), ...fresh].sort((a, b) => a.n - b.n)
}

/** The run's file as it is, or nothing if there's none yet. */
export const readRunRecords = (run: number): RunRecord[] =>
  existsSync(join(DATA_DIR, DATA_FILES_PART2.run(run)))
    ? readJsonl<RunRecord>(DATA_FILES_PART2.run(run))
    : []

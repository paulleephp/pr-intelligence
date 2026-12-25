/**
 * app/components/_lib/auth-checks.ts (S7.2-T15 step 3, D27): R002's findings grouped into file
 * blocks, each with rows of identical lines of code, and the tally they show (D28: three kinds,
 * no line labels). The D28 hints are in auth-checks.hints.test.ts.
 */
import { describe, expect, it } from 'vitest'
import type { Pattern } from '@/lib/types/diff/pattern'
import { describeCheckTally, groupCheckFiles, hasCheckChanges } from '../_lib/auth-checks'
import { authFinding as f } from './check-fixtures'

describe('hasCheckChanges', () => {
  it('is true when any finding has a change marker', () => {
    expect(
      hasCheckChanges([{ ...f('a.ts', 'removed', 3), change: undefined }, f('b.ts', 'changed', 4)]),
    ).toBe(true)
  })

  it('is false with no markers, as in an analysis cached before S7.2-T15, or no findings', () => {
    const plain: Pattern = { ruleId: 'R002', severity: 'high', filename: 'a.ts', message: 'm' }

    expect(hasCheckChanges([plain])).toBe(false)
    expect(hasCheckChanges([])).toBe(false)
  })
})

describe('groupCheckFiles', () => {
  it('puts files with the most findings first, keeping the input order on ties', () => {
    const files = groupCheckFiles([
      f('one.ts', 'removed', 1),
      f('tie-a.ts', 'removed', 1),
      f('tie-a.ts', 'removed', 2),
      f('three.ts', 'removed', 1),
      f('three.ts', 'changed', 2),
      f('three.ts', 'removed', 3),
      f('tie-b.ts', 'removed', 1),
      f('tie-b.ts', 'removed', 2),
    ])

    expect(files.map((file) => file.filename)).toEqual([
      'three.ts',
      'tie-a.ts',
      'tie-b.ts',
      'one.ts',
    ])
  })

  it('counts each kind per file: no marker is removed, only a new-file line is a route made public', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'removed', 1),
      f('a.ts', 'changed', 2),
      f('a.ts', 'changed', 3),
      { ...f('a.ts', 'removed', 4), change: undefined },
      f('a.ts', 'removed', 5, '@Public()', 'line'),
    ])

    expect(file).toMatchObject({ counts: { removed: 2, opened: 1, changed: 2 }, total: 5 })
  })

  it('counts a removed finding with both line sides as removed', () => {
    const [file] = groupCheckFiles([{ ...f('a.ts', 'removed', 4), line: 6 }])

    expect(file.counts).toEqual({ removed: 1, opened: 0, changed: 0 })
  })

  it('shares a row between findings of the same kind and trimmed evidence', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'removed', 31, 'if (!ok) {'),
      f('a.ts', 'removed', 14, '   if (!ok) {  '),
      f('a.ts', 'changed', 14, 'if (!ok) {'),
      f('a.ts', 'removed', 9, 'if (!ok) {', 'line'),
    ])

    expect(file.rows).toEqual([
      { kind: 'removed', code: 'if (!ok) {', count: 2, firstLine: 14 },
      { kind: 'opened', code: 'if (!ok) {', count: 1, firstLine: 9 },
      { kind: 'changed', code: 'if (!ok) {', count: 1, firstLine: 14 },
    ])
  })

  it('uses the message when a finding has no evidence', () => {
    const [file] = groupCheckFiles([
      { ...f('a.ts', 'removed', 2), evidence: undefined, message: ' check removed ' },
    ])

    expect(file.rows[0].code).toBe('check removed')
  })

  it('orders rows removed, opened, changed, then by count, then by lowest line', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'changed', 1, 'c1'),
      f('a.ts', 'changed', 2, 'c1'),
      f('a.ts', 'changed', 3, 'c1'),
      f('a.ts', 'removed', 1, '@Public()', 'line'),
      f('a.ts', 'removed', 40, 'late'),
      f('a.ts', 'removed', 20, 'early'),
      f('a.ts', 'removed', 50, 'twice'),
      f('a.ts', 'removed', 60, 'twice'),
    ])

    expect(file.rows.map((row) => row.code)).toEqual(['twice', 'early', 'late', '@Public()', 'c1'])
  })

  it('takes the old line of a finding with both sides for the order', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'removed', 10, 'old 10'),
      { ...f('a.ts', 'removed', 20, 'old 20'), line: 1 },
    ])

    expect(file.rows.map((row) => [row.code, row.firstLine])).toEqual([
      ['old 10', 10],
      ['old 20', 20],
    ])
  })

  it('puts a row with no line number last among its kind', () => {
    const [file] = groupCheckFiles([
      { ...f('a.ts', 'removed', 1, 'none'), oldLine: undefined },
      f('a.ts', 'removed', 900, 'late'),
    ])

    expect(file.rows.map((row) => row.code)).toEqual(['late', 'none'])
    expect(file.rows[1].firstLine).toBe(Number.POSITIVE_INFINITY)
  })
})

const tally = (removed: number, opened: number, changed: number) =>
  describeCheckTally({
    filename: 'a.ts',
    counts: { removed, opened, changed },
    total: removed + opened + changed,
    rows: [],
  })

describe('describeCheckTally', () => {
  it.each([
    [1, 0, 0, '1 check removed'],
    [20, 0, 0, '20 checks removed'],
    [0, 1, 0, '1 route made public'],
    [0, 3, 0, '3 routes made public'],
    [0, 0, 1, '1 check changed'],
    [0, 0, 2, '2 checks changed'],
    [8, 0, 2, '8 removed · 2 changed'],
    [1, 1, 0, '1 removed · 1 route made public'],
    [0, 2, 1, '2 routes made public · 1 changed'],
    [3, 1, 2, '3 removed · 1 route made public · 2 changed'],
  ])('%i removed, %i opened and %i changed reads %j', (removed, opened, changed, text) => {
    expect(tally(removed, opened, changed)).toBe(text)
  })
})

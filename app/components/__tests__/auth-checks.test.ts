/**
 * app/components/_lib/auth-checks.ts (S7.2-T15 step 3, D27): R002's findings grouped into file
 * blocks, each with rows of identical lines of code, and the tally and line labels they show.
 */
import { describe, expect, it } from 'vitest'
import type { Pattern } from '@/lib/types/diff/pattern'
import {
  describeCheckLines,
  describeCheckTally,
  groupCheckFiles,
  hasCheckChanges,
} from '../_lib/auth-checks'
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

  it('counts removed and changed findings per file, a finding without a marker as removed', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'removed', 1),
      f('a.ts', 'changed', 2),
      f('a.ts', 'changed', 3),
      { ...f('a.ts', 'removed', 4), change: undefined },
    ])

    expect(file).toMatchObject({ removed: 2, changed: 2 })
  })

  it('shares a row between findings with the same change, side and trimmed evidence', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'removed', 31, 'if (!ok) {'),
      f('a.ts', 'removed', 14, '   if (!ok) {  '),
      f('a.ts', 'changed', 14, 'if (!ok) {'),
      f('a.ts', 'removed', 9, 'if (!ok) {', 'line'),
    ])

    expect(file.rows).toEqual([
      { change: 'removed', code: 'if (!ok) {', old: true, lines: [14, 31] },
      { change: 'removed', code: 'if (!ok) {', old: false, lines: [9] },
      { change: 'changed', code: 'if (!ok) {', old: false, lines: [14] },
    ])
  })

  it('uses the message when a finding has no evidence', () => {
    const [file] = groupCheckFiles([
      { ...f('a.ts', 'removed', 2), evidence: undefined, message: ' check removed ' },
    ])

    expect(file.rows[0].code).toBe('check removed')
  })

  it('orders rows removed first, then by most lines, then by lowest first line', () => {
    const [file] = groupCheckFiles([
      f('a.ts', 'changed', 1, 'c1', 'line'),
      f('a.ts', 'changed', 2, 'c1', 'line'),
      f('a.ts', 'changed', 3, 'c1', 'line'),
      f('a.ts', 'removed', 40, 'late'),
      f('a.ts', 'removed', 20, 'early'),
      f('a.ts', 'removed', 50, 'twice'),
      f('a.ts', 'removed', 60, 'twice'),
    ])

    expect(file.rows.map((row) => row.code)).toEqual(['twice', 'early', 'late', 'c1'])
  })

  it("sorts each row's line numbers ascending, numerically", () => {
    const [file] = groupCheckFiles([100, 9, 31].map((n) => f('a.ts', 'removed', n, 'x')))

    expect(file.rows[0].lines).toEqual([9, 31, 100])
  })

  it('keeps a row with no line number, with no lines', () => {
    const [file] = groupCheckFiles([{ ...f('a.ts', 'removed', 1), oldLine: undefined }])

    expect(file.rows[0]).toMatchObject({ old: false, lines: [] })
  })
})

describe('describeCheckTally', () => {
  it.each([
    [1, 0, '1 check removed'],
    [20, 0, '20 checks removed'],
    [0, 1, '1 check changed'],
    [0, 2, '2 checks changed'],
    [8, 2, '8 removed · 2 changed'],
    [1, 1, '1 removed · 1 changed'],
  ])('%i removed and %i changed reads %j', (removed, changed, text) => {
    expect(describeCheckTally({ filename: 'a.ts', removed, changed, rows: [] })).toBe(text)
  })
})

describe('describeCheckLines', () => {
  it.each([
    [true, [88], 'Old line 88'],
    [true, [14, 31], 'Old lines 14, 31'],
    [false, [52], 'Line 52'],
    [false, [3, 9, 12], 'Lines 3, 9, 12'],
  ])('old %s with lines %j reads %j', (old, lines, text) => {
    expect(describeCheckLines({ change: 'removed', code: 'x', old, lines })).toBe(text)
  })
})

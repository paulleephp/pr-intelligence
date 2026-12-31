/**
 * app/components/_lib/auth-checks.ts (S7.2-T15 step 3, D27): R02's findings grouped into file
 * blocks, each with rows of identical lines of code, and the count they show (D29: changes only,
 * the rows' signs show the kind). The D28 hints are in auth-checks.hints.test.ts.
 */
import { describe, expect, it } from 'vitest'
import type { Pattern } from '@/lib/types/diff/pattern'
import { describeCheckTally, groupCheckFiles, hasCheckChanges } from '../_lib/auth-checks'
import { authFinding } from './check-fixtures'

describe('hasCheckChanges', () => {
  it('is true when any finding has a change marker', () => {
    expect(
      hasCheckChanges([
        { ...authFinding('a.ts', 'removed', 3), change: undefined },
        authFinding('b.ts', 'changed', 4),
      ]),
    ).toBe(true)
  })

  it('is false with no markers, as in an analysis cached before S7.2-T15, or no findings', () => {
    const plain: Pattern = { ruleId: 'R02', severity: 'high', filename: 'a.ts', message: 'm' }

    expect(hasCheckChanges([plain])).toBe(false)
    expect(hasCheckChanges([])).toBe(false)
  })
})

describe('groupCheckFiles', () => {
  it('puts files with the most findings first, keeping the input order on ties', () => {
    const files = groupCheckFiles([
      authFinding('one.ts', 'removed', 1),
      authFinding('tie-a.ts', 'removed', 1),
      authFinding('tie-a.ts', 'removed', 2),
      authFinding('three.ts', 'removed', 1),
      authFinding('three.ts', 'changed', 2),
      authFinding('three.ts', 'removed', 3),
      authFinding('tie-b.ts', 'removed', 1),
      authFinding('tie-b.ts', 'removed', 2),
    ])

    expect(files.map((file) => file.filename)).toEqual([
      'three.ts',
      'tie-a.ts',
      'tie-b.ts',
      'one.ts',
    ])
  })

  it('sorts kinds per file: no marker is removed, only a new-file line is a route made public', () => {
    const [file] = groupCheckFiles([
      authFinding('a.ts', 'removed', 1, 'r1'),
      authFinding('a.ts', 'changed', 2, 'c2'),
      authFinding('a.ts', 'changed', 3, 'c3'),
      { ...authFinding('a.ts', 'removed', 4, 'r4'), change: undefined },
      authFinding('a.ts', 'removed', 5, '@Public()', 'line'),
    ])

    expect(file.total).toBe(5)
    expect(file.rows.map((row) => [row.kind, row.code])).toEqual([
      ['removed', 'r1'],
      ['removed', 'r4'],
      ['opened', '@Public()'],
      ['changed', 'c2'],
      ['changed', 'c3'],
    ])
  })

  it('reads a removed finding with both line sides as removed', () => {
    const [file] = groupCheckFiles([{ ...authFinding('a.ts', 'removed', 4), line: 6 }])

    expect(file.rows.map((row) => row.kind)).toEqual(['removed'])
  })

  it('shares a row between findings of the same kind and trimmed evidence', () => {
    const [file] = groupCheckFiles([
      authFinding('a.ts', 'removed', 31, 'if (!ok) {'),
      authFinding('a.ts', 'removed', 14, '   if (!ok) {  '),
      authFinding('a.ts', 'changed', 14, 'if (!ok) {'),
      authFinding('a.ts', 'removed', 9, 'if (!ok) {', 'line'),
    ])

    expect(file.rows).toEqual([
      { kind: 'removed', code: 'if (!ok) {', count: 2, firstLine: 14 },
      { kind: 'opened', code: 'if (!ok) {', count: 1, firstLine: 9 },
      { kind: 'changed', code: 'if (!ok) {', count: 1, firstLine: 14 },
    ])
  })

  it('uses the message when a finding has no evidence', () => {
    const [file] = groupCheckFiles([
      { ...authFinding('a.ts', 'removed', 2), evidence: undefined, message: ' check removed ' },
    ])

    expect(file.rows[0].code).toBe('check removed')
  })

  it('orders rows removed, opened, changed, then by count, then by lowest line', () => {
    const [file] = groupCheckFiles([
      authFinding('a.ts', 'changed', 1, 'c1'),
      authFinding('a.ts', 'changed', 2, 'c1'),
      authFinding('a.ts', 'changed', 3, 'c1'),
      authFinding('a.ts', 'removed', 1, '@Public()', 'line'),
      authFinding('a.ts', 'removed', 40, 'late'),
      authFinding('a.ts', 'removed', 20, 'early'),
      authFinding('a.ts', 'removed', 50, 'twice'),
      authFinding('a.ts', 'removed', 60, 'twice'),
    ])

    expect(file.rows.map((row) => row.code)).toEqual(['twice', 'early', 'late', '@Public()', 'c1'])
  })

  it('takes the old line of a finding with both sides for the order', () => {
    const [file] = groupCheckFiles([
      authFinding('a.ts', 'removed', 10, 'old 10'),
      { ...authFinding('a.ts', 'removed', 20, 'old 20'), line: 1 },
    ])

    expect(file.rows.map((row) => [row.code, row.firstLine])).toEqual([
      ['old 10', 10],
      ['old 20', 20],
    ])
  })

  it('puts a row with no line number last among its kind', () => {
    const [file] = groupCheckFiles([
      { ...authFinding('a.ts', 'removed', 1, 'none'), oldLine: undefined },
      authFinding('a.ts', 'removed', 900, 'late'),
    ])

    expect(file.rows.map((row) => row.code)).toEqual(['late', 'none'])
    expect(file.rows[1].firstLine).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('describeCheckTally', () => {
  it.each([
    [1, '1 change'],
    [2, '2 changes'],
    [20, '20 changes'],
  ])('%i findings read %j, whatever their kinds', (total, text) => {
    expect(describeCheckTally({ filename: 'a.ts', total, rows: [] })).toBe(text)
  })
})

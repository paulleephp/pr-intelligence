/**
 * Finding IDs and lines (S4-T4; without helpers since S7.2-T4). aggregateData gives each finding
 * an id: <ruleId>:<filename>:<line>, or <ruleId>:<filename> without a line. The finders set the
 * line where they build the finding; findRegexFinding stands in for them here. How the engine uses
 * both is in findings.lines.test.ts and findings.ids.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { aggregateData } from '@/lib/diff/aggregator'
import { findRegexFinding } from '@/lib/diff/util/regex-finding'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { CodeAnalysis } from '@/lib/types/pr/metadata'

const PATTERN: Pattern = {
  ruleId: 'R016',
  severity: 'high',
  filename: 'src/a.ts',
  message: 'Dangerous code execution or DOM sink introduced in src/a.ts: "eval("',
  evidence: 'eval(x);',
}

const codeReport = (finding: Pattern): CodeAnalysis => ({
  filename: finding.filename,
  authPatterns: null,
  passwordHashingPatterns: null,
  cryptoAlgoPatterns: null,
  unsafeNavigation: null,
  dangerousCodeCalls: finding,
})

const aggregateFindings = (findings: Pattern[]): Pattern[] =>
  aggregateData({
    secretReports: [],
    categoryReports: [],
    codeReports: findings.map(codeReport),
  }).findings

const findingId = (finding: Pattern): string | undefined => aggregateFindings([finding])[0]?.id

describe('finding id (aggregateData)', () => {
  it('is <ruleId>:<filename>:<line> for a finding with a line', () => {
    expect(findingId({ ...PATTERN, line: 52 })).toBe('R016:src/a.ts:52')
  })

  it('is <ruleId>:<filename> for a finding without a line', () => {
    expect(findingId(PATTERN)).toBe('R016:src/a.ts')
  })

  it('leaves :0 out of the id', () => {
    expect(findingId({ ...PATTERN, line: 0 })).toBe('R016:src/a.ts')
  })

  it('is the same for the same finding every time', () => {
    expect(findingId({ ...PATTERN, line: 3 })).toBe(findingId({ ...PATTERN, line: 3 }))
  })

  it.each<[string, Partial<Pattern>]>([
    ['rule', { ruleId: 'R015' }],
    ['file', { filename: 'src/b.ts' }],
    ['line', { line: 4 }],
  ])('differs when the %s differs', (_, change) => {
    expect(findingId({ ...PATTERN, line: 3, ...change })).not.toBe(
      findingId({ ...PATTERN, line: 3 }),
    )
  })

  it('adds the id and keeps every other field', () => {
    expect(aggregateFindings([{ ...PATTERN, line: 3 }])).toEqual([
      { ...PATTERN, line: 3, id: 'R016:src/a.ts:3' },
    ])
  })

  it('leaves the finding it was given unchanged', () => {
    const original = { ...PATTERN }

    findingId(original)

    expect(original).toEqual(PATTERN)
  })
})

const EVAL = [/\beval\(/]

const buildMessage = (filename: string, match: string): string => `${match} in ${filename}`

const evalHunks = (addedLineNumbers?: number[]): DiffHunks => ({
  added: ['eval(x);'],
  removed: [],
  context: [],
  addedLineNumbers,
})

const findEval = (addedLineNumbers?: number[]): Pattern | null =>
  findRegexFinding(evalHunks(addedLineNumbers), 'src/a.ts', EVAL, 'R016', buildMessage)

describe('finding line (findRegexFinding)', () => {
  it('records the line of the matching added line', () => {
    expect(findEval([7])).toMatchObject({ line: 7 })
  })

  it('adds no line key when there are no line numbers', () => {
    const finding = findEval()

    expect(finding).toMatchObject({ ruleId: 'R016', evidence: 'eval(x);' })
    expect(finding).not.toHaveProperty('line')
  })

  // The schema only accepts positive lines (lib/schemas/common.ts).
  it('never records line 0', () => {
    const finding = findEval([0])

    expect(finding).toMatchObject({ ruleId: 'R016', evidence: 'eval(x);' })
    expect(finding).not.toHaveProperty('line')
  })
})

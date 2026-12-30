/**
 * lib/llm/decide.ts (S7-T1): each finding's decision before the cap. The checks run in order,
 * rule, file, line, long line, detectors, and the first that holds a finding back gives its
 * reason. Sendable findings are numbered for the prompt. End to end: ask-claude.*.test.ts.
 */
import { describe, expect, it } from 'vitest'
import {
  decideFindings,
  fileLeftOutReason,
  filesWithSecretFindings,
  numberSendable,
} from '@/lib/llm/decide'
import { OUTCOMES } from '@/lib/llm/outcomes'
import type { Decision } from '@/lib/types/llm/decide'
import { added, file, finding } from './fixtures/ask-claude'
import { MOCK_SECRETS } from './fixtures/rules'

const NONE = new Set<string>()
const REDIRECT_LINE = 'window.location.href = next'

/** The reason a decision holds its finding back, or 'sendable'. */
const reasonOf = (decision: Decision) =>
  decision.kind === 'held' ? decision.eligibility.reason : 'sendable'

describe('filesWithSecretFindings', () => {
  it('names the files with an R03 finding, once each', () => {
    const findings = [
      finding('R03', 'src/keys.ts', 1, 'k1'),
      finding('R03', 'src/keys.ts', 2, 'k2'),
      finding('R09', 'src/redirect.ts', 1),
    ]

    expect(filesWithSecretFindings(findings)).toEqual(new Set(['src/keys.ts']))
  })
})

describe('fileLeftOutReason', () => {
  it('lets ordinary JS/TS code through, and a schema file (user, 2026-12-28)', () => {
    expect(fileLeftOutReason('src/routes/login.ts', NONE)).toBeUndefined()
    expect(fileLeftOutReason('src/db/schema.ts', NONE)).toBeUndefined()
  })

  it('gives a file with a secrets finding its reason first, even a test', () => {
    const secretFiles = new Set(['src/keys.test.ts'])

    expect(fileLeftOutReason('src/keys.test.ts', secretFiles)).toBe(OUTCOMES.secretsFile)
  })

  it.each(['src/a.test.ts', 'src/a.spec.tsx', '__tests__/a.ts', 'test/a.js', 'fixtures/a.ts'])(
    'keeps the test file %s out as a test, even a config one',
    (filename) => {
      expect(fileLeftOutReason(filename, NONE)).toBe(OUTCOMES.test)
    },
  )

  it.each([
    'db/migrations/001_users.ts',
    'src/migration/002.js',
    'vite.config.ts',
    'packages/web/.eslintrc.js',
    'src/data.json',
  ])('keeps %s out as a path that is never sent', (filename) => {
    expect(fileLeftOutReason(filename, NONE)).toBe(OUTCOMES.neverSentPath)
  })
})

describe('decideFindings', () => {
  const decide = (lines: string[], filename = 'src/a.ts', ruleId = 'R09') =>
    decideFindings([finding(ruleId, filename, 1)], [file(filename, added(lines))], NONE)[0]

  it('decides by the rule before the file', () => {
    expect(reasonOf(decide([REDIRECT_LINE], 'src/a.test.ts', 'R03'))).toBe(
      OUTCOMES.secretsRule.reason,
    )
    expect(reasonOf(decide([REDIRECT_LINE], 'src/a.test.ts', 'R01'))).toBe(OUTCOMES.noLine.reason)
  })

  it('decides by the file before the line', () => {
    expect(reasonOf(decide([], 'src/a.test.ts'))).toBe(OUTCOMES.test.reason)
  })

  it("holds back a finding whose line isn't in the patch", () => {
    const decision = decideFindings([finding('R09', 'src/a.ts', 9)], [file('src/a.ts')], NONE)[0]

    expect(reasonOf(decision)).toBe(OUTCOMES.notInPatch.reason)
  })

  // Both hold it back; the long line's reason claims only what the tool knows.
  it('gives a long line its reason before a detector match', () => {
    const lines = [REDIRECT_LINE, `// ${MOCK_SECRETS.ghp}`, `// ${'x'.repeat(300)}`]

    expect(reasonOf(decide(lines))).toBe(OUTCOMES.longLine.reason)
    expect(reasonOf(decide(lines.slice(0, 2)))).toBe(OUTCOMES.possibleSecret.reason)
  })

  it('passes a finding with clean code around it, with its excerpt', () => {
    const decision = decide([REDIRECT_LINE, 'const after = 1'])

    expect(decision).toMatchObject({ kind: 'sendable', excerpt: { index: 0 } })
  })

  it('decides each finding in the findings order', () => {
    const findings = [finding('R01', 'src/auth.ts'), finding('R09', 'src/a.ts', 1)]
    const decisions = decideFindings(findings, [file('src/a.ts', added([REDIRECT_LINE]))], NONE)

    expect(decisions.map((d) => d.kind)).toEqual(['held', 'sendable'])
  })
})

describe('numberSendable', () => {
  it('numbers the sendable findings 1, 2, 3, skipping the held ones', () => {
    const findings = [
      finding('R09', 'src/a.ts', 1, 'first'),
      finding('R01', 'src/auth.ts'),
      finding('R06', 'src/a.ts', 2, 'second'),
    ]
    const patch = added([REDIRECT_LINE, 'const d = md5(x)'])
    const marked = numberSendable(decideFindings(findings, [file('src/a.ts', patch)], NONE))

    expect([...marked.keys()]).toEqual([findings[0], findings[2]])
    expect(marked.get(findings[0])).toMatchObject({
      item: { id: '1', file: 'src/a.ts', line: { side: 'added', number: 1 } },
      area: 'redirects and navigation',
      capKey: 'R09',
    })
    expect(marked.get(findings[2])).toMatchObject({
      item: { id: '2', line: { side: 'added', number: 2 } },
      area: 'cryptography',
      capKey: 'R06',
    })
  })
})

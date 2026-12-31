/**
 * app/components/_lib/auth-checks.ts, D28: each rule counts once per file, so R02's checks are
 * named beside it when the server sends findingCount (only when a file has 2 or more).
 */
import { describe, expect, it } from 'vitest'
import type { RuleCount } from '@/lib/types/pr/metadata'
import {
  countAuthChecks,
  describeChecksHint,
  describeChecksNote,
  describeRuleChecks,
} from '../_lib/auth-checks'
import { authFinding } from './check-fixtures'

const r002 = (count: number, findingCount?: number): RuleCount => ({
  ruleId: 'R02',
  condition: 'Auth check removed or changed',
  severity: 'high',
  count,
  ...(findingCount === undefined ? {} : { findingCount }),
})

const R10: RuleCount = {
  ruleId: 'R10',
  condition: 'Dangerous code',
  severity: 'high',
  count: 3,
  findingCount: 9,
}

describe('describeRuleChecks', () => {
  it('names the checks for R02 with findingCount', () => {
    expect(describeRuleChecks(r002(20, 80))).toBe('80 auth checks')
  })

  it('is null for R02 without findingCount, or for another rule', () => {
    expect(describeRuleChecks(r002(3))).toBeNull()
    expect(describeRuleChecks(R10)).toBeNull()
  })
})

describe('describeChecksHint', () => {
  it.each([
    [20, 80, 'This PR removes or changes 80 auth checks in 20 files'],
    [1, 2, 'This PR removes or changes 2 auth checks in 1 file'],
  ])('%i files and %i checks read %j', (count, findingCount, text) => {
    expect(describeChecksHint([R10, r002(count, findingCount)])).toBe(text)
  })

  it('is null without R02 findingCount', () => {
    expect(describeChecksHint([R10, r002(3)])).toBeNull()
    expect(describeChecksHint([])).toBeNull()
  })
})

describe('describeChecksNote', () => {
  it('explains that 80 checks in 20 files count as 20 High findings', () => {
    expect(describeChecksNote([r002(20, 80)])).toBe(
      'Each rule counts once per file. This PR removes or changes 80 auth checks in 20 files, so they count as 20 High findings.',
    )
  })

  it('says "they count as 1 High finding" for one file', () => {
    expect(describeChecksNote([r002(1, 3)])).toBe(
      'Each rule counts once per file. This PR removes or changes 3 auth checks in 1 file, so they count as 1 High finding.',
    )
  })

  it('uses the rule severity label', () => {
    expect(describeChecksNote([{ ...r002(2, 4), severity: 'critical' }])).toMatch(
      /they count as 2 Critical findings\.$/,
    )
  })

  it('is null without R02 findingCount', () => {
    expect(describeChecksNote([R10, r002(5)])).toBeNull()
  })
})

describe('countAuthChecks', () => {
  it("counts one file's R02 findings only", () => {
    const findings = [
      authFinding('a.ts', 'removed', 1),
      authFinding('a.ts', 'changed', 2),
      authFinding('b.ts', 'removed', 1),
      { ...authFinding('a.ts', 'removed', 3), ruleId: 'R10' },
    ]

    expect(countAuthChecks(findings, 'a.ts')).toBe(2)
    expect(countAuthChecks(findings, 'c.ts')).toBe(0)
  })
})

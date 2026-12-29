/**
 * lib/llm/outcomes.ts and areas.ts (S7-T1): which rules' findings may go to Claude, the sentence
 * for each outcome, and the area a sent finding is named by. Why a finding stays out because of
 * its file or code: llm.decide.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { RISK_RULES } from '@/lib/diff/util/risk-scoring'
import { AREAS, areaOf } from '@/lib/llm/areas'
import {
  mayBeSent,
  OUTCOMES,
  outcomeForRule,
  RULE_OUTCOMES,
  SECRETS_RULE,
} from '@/lib/llm/outcomes'

// The brief (planning/SPRINT8.md, "Ask Claude" in v0.8), written out.
const SENT = ['R02', 'R06', 'R07', 'R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17']
const NO_LINE = ['R01', 'R04', 'R05', 'R08']

describe('RULE_OUTCOMES', () => {
  it('covers every rule in the rule table', () => {
    expect(Object.keys(RULE_OUTCOMES).sort()).toEqual(Object.keys(RISK_RULES).sort())
    expect(Object.keys(RISK_RULES)).toHaveLength(17)
  })

  it('never sends secrets (R03)', () => {
    expect(SECRETS_RULE).toBe('R03')
    expect(RULE_OUTCOMES.R03).toBe(OUTCOMES.secretsRule)
    expect(mayBeSent('R03')).toBe(false)
  })

  it.each(NO_LINE)('leaves %s to the rule alone: it has no line', (ruleId) => {
    expect(outcomeForRule(ruleId)).toBe(OUTCOMES.noLine)
  })

  it.each(SENT)('may send %s', (ruleId) => {
    expect(outcomeForRule(ruleId)).toBe(OUTCOMES.sent)
    expect(mayBeSent(ruleId)).toBe(true)
  })

  it('sorts every rule into exactly one of the three', () => {
    expect([...SENT, ...NO_LINE, 'R03'].sort()).toEqual(Object.keys(RISK_RULES).sort())
  })

  it.each(['R999', 'R009', 'toString'])('treats %s as no sent rule', (ruleId) => {
    expect(mayBeSent(ruleId)).toBe(false)
  })

  // D33: the page's sentences claim only what the tool does.
  it('words every reason without "never" claims about secrets', () => {
    const reasons = Object.values(OUTCOMES).map((outcome) => outcome.reason)

    for (const reason of reasons) expect(reason).not.toMatch(/never (contains?|holds?) a secret/i)
    expect(OUTCOMES.secretsRule.reason).toContain('looks like a secret')
  })

  it('gives every outcome a sentence of its own', () => {
    const reasons = Object.values(OUTCOMES).map((outcome) => outcome.reason)

    expect(new Set(reasons).size).toBe(reasons.length)
  })
})

describe('OUTCOMES.notInPatch', () => {
  // Its own outcome, apart from the file exclusions (the user, 2026-12-28).
  it("gives a line it can't find its own outcome", () => {
    const others = Object.entries(OUTCOMES).filter(([key]) => key !== 'notInPatch')

    expect(OUTCOMES.notInPatch.outcome).toBe('line-not-found')
    expect(others.map(([, { outcome }]) => outcome)).not.toContain('line-not-found')
  })
})

describe('areas', () => {
  it('names an area for every sent rule, and no other', () => {
    expect(Object.keys(AREAS).sort()).toEqual([...SENT].sort())
  })

  it.each([
    ['R02', 'authentication and authorization'],
    ['R11', 'OAuth login (state and nonce)'],
    ['R12', 'database queries'],
    ['R13', 'TLS and certificates'],
    ['R14', 'token verification (JWT)'],
    ['R15', 'randomness for secrets'],
    ['R16', 'error handling around auth checks'],
    ['R17', 'cross-origin access (CORS)'],
  ])('puts %s in %s', (ruleId, area) => {
    expect(areaOf(ruleId)).toBe(area)
  })

  // The eval's saved cases keep the old IDs (S8-C1).
  it.each([
    ['R002', 'R02'],
    ['R015', 'R09'],
    ['R025', 'R17'],
  ])('reads the old ID %s as %s', (oldId, newId) => {
    expect(areaOf(oldId)).toBe(areaOf(newId))
  })

  it.each(['R03', 'R01', 'R007', 'R999'])('throws for %s, which has no area', (ruleId) => {
    expect(() => areaOf(ruleId)).toThrow(/No area for/)
  })
})

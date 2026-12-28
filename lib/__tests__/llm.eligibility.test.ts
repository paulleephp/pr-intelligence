/**
 * lib/llm/eligibility.ts and areas.ts (S7-T1): which rules' findings may go to Claude, why a
 * finding stays out because of its file, and the area a sent finding is named by.
 */
import { describe, expect, it } from 'vitest'
import { RISK_RULES } from '@/lib/diff/util/risk-scoring'
import { AREAS, areaOf } from '@/lib/llm/areas'
import {
  FINDING_ELIGIBILITY,
  fileEligibility,
  isSentRule,
  RULE_ELIGIBILITY,
  ruleEligibility,
} from '@/lib/llm/eligibility'

// The brief (planning/SPRINT8.md, "Ask Claude" in v0.8), written out.
const SENT = ['R02', 'R06', 'R07', 'R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17']
const NO_LINE = ['R01', 'R04', 'R05', 'R08']

describe('RULE_ELIGIBILITY', () => {
  it('covers every rule in the rule table', () => {
    expect(Object.keys(RULE_ELIGIBILITY).sort()).toEqual(Object.keys(RISK_RULES).sort())
    expect(Object.keys(RISK_RULES)).toHaveLength(17)
  })

  it('never sends secrets (R03)', () => {
    expect(RULE_ELIGIBILITY.R03.outcome).toBe('excluded-security')
    expect(isSentRule('R03')).toBe(false)
  })

  it.each(NO_LINE)('leaves %s to the rule alone: it has no line', (ruleId) => {
    expect(ruleEligibility(ruleId).outcome).toBe('deterministic')
  })

  it.each(SENT)('may send %s', (ruleId) => {
    expect(ruleEligibility(ruleId)).toEqual(FINDING_ELIGIBILITY.sent)
    expect(isSentRule(ruleId)).toBe(true)
  })

  it('sorts every rule into exactly one of the three', () => {
    expect([...SENT, ...NO_LINE, 'R03'].sort()).toEqual(Object.keys(RISK_RULES).sort())
  })

  it.each(['R999', 'R009', 'toString'])('treats %s as no sent rule', (ruleId) => {
    expect(isSentRule(ruleId)).toBe(false)
  })

  // D33: the page's sentences claim only what the tool does.
  it('words every reason without "never" claims about secrets', () => {
    const reasons = [...Object.values(RULE_ELIGIBILITY), ...Object.values(FINDING_ELIGIBILITY)].map(
      (e) => e.reason,
    )

    for (const reason of reasons) expect(reason).not.toMatch(/never (contains?|holds?) a secret/i)
    expect(RULE_ELIGIBILITY.R03.reason).toContain('looks like a secret')
  })
})

describe('fileEligibility', () => {
  const NONE = new Set<string>()

  it('lets ordinary JS/TS code through', () => {
    expect(fileEligibility('src/routes/login.ts', NONE)).toBeNull()
  })

  it('keeps a file with a secrets finding out first, even a test', () => {
    const secretFiles = new Set(['src/keys.test.ts'])

    expect(fileEligibility('src/keys.test.ts', secretFiles)).toBe(FINDING_ELIGIBILITY.secretsFile)
  })

  it.each(['src/a.test.ts', 'src/a.spec.tsx', '__tests__/a.ts', 'test/a.js', 'fixtures/a.ts'])(
    'keeps the test file %s out',
    (filename) => {
      expect(fileEligibility(filename, NONE)).toBe(FINDING_ELIGIBILITY.test)
    },
  )

  it.each([
    'db/migrations/001_users.ts',
    'src/migration/002.js',
    'vite.config.ts',
    'packages/web/.eslintrc.js',
    'src/data.json',
  ])('keeps %s out as a path that is never sent', (filename) => {
    expect(fileEligibility(filename, NONE)).toBe(FINDING_ELIGIBILITY.excludedPath)
  })

  // The user, 2026-12-28: schema files aren't excluded.
  it('lets a schema file through', () => {
    expect(fileEligibility('src/db/schema.ts', NONE)).toBeNull()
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

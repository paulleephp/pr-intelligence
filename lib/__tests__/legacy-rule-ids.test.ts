/**
 * lib/diff/util/legacy-rule-ids.ts: the rules were renumbered R01 to R15 in their old order.
 * Saved data keeps the old IDs and is read through this one table. Retired rules have no new ID.
 */
import { describe, expect, it } from 'vitest'
import { currentRuleId, LEGACY_RULE_IDS } from '../diff/util/legacy-rule-ids'
import { RISK_RULES } from '../diff/util/risk-scoring'

// The ID table, written out so a slip in the code shows.
const RENUMBERED: [string, string][] = [
  ['R001', 'R01'],
  ['R002', 'R02'],
  ['R007', 'R03'],
  ['R012', 'R04'],
  ['R013', 'R05'],
  ['R014', 'R06'],
  ['R015', 'R07'],
  ['R016', 'R08'],
  ['R019', 'R09'],
  ['R020', 'R10'],
  ['R021', 'R11'],
  ['R022', 'R12'],
  ['R023', 'R13'],
  ['R024', 'R14'],
  ['R025', 'R15'],
]

// R008 (review size, now its own tile, not a rule) and R010 (test files removed) are retired too.
const RETIRED = ['R003', 'R004', 'R005', 'R006', 'R008', 'R009', 'R010', 'R011', 'R017', 'R018']

describe('LEGACY_RULE_IDS', () => {
  it('gives every rule in the rule table exactly one old ID', () => {
    const newIds = Object.values(LEGACY_RULE_IDS)

    expect(new Set(newIds).size).toBe(newIds.length)
    expect([...newIds].sort()).toEqual(Object.keys(RISK_RULES).sort())
  })

  it('has no entry for a retired rule', () => {
    for (const ruleId of RETIRED) {
      expect(Object.hasOwn(LEGACY_RULE_IDS, ruleId)).toBe(false)
    }
  })
})

describe('currentRuleId', () => {
  it.each(RENUMBERED)('reads %s as %s', (oldId, newId) => {
    expect(currentRuleId(oldId)).toBe(newId)
  })

  it.each([
    ['a retired ID', 'R003'],
    ['the retired review size ID', 'R008'],
    ['the retired test-removal ID', 'R010'],
    ["today's ID", 'R07'],
    ['an unknown ID', 'R999'],
    ['a name on every object', 'toString'],
  ])('returns %s unchanged', (_, ruleId) => {
    expect(currentRuleId(ruleId)).toBe(ruleId)
  })
})

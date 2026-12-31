/**
 * lib/diff/util/legacy-rule-ids.ts (S8-C1): the rules were renumbered R01 to R17 in their old
 * order. Saved data keeps the old IDs and is read through this one table. Retired rules have no
 * new ID, and R04 is retired too (S8-C19).
 */
import { describe, expect, it } from 'vitest'
import { currentRuleId, LEGACY_RULE_IDS } from '../diff/util/legacy-rule-ids'
import { RISK_RULES } from '../diff/util/risk-scoring'

// The brief's table (planning/SPRINT8.md, S8-C1), written out so a slip in the code shows.
const RENUMBERED: [string, string][] = [
  ['R001', 'R01'],
  ['R002', 'R02'],
  ['R007', 'R03'],
  ['R010', 'R05'],
  ['R012', 'R06'],
  ['R013', 'R07'],
  ['R014', 'R08'],
  ['R015', 'R09'],
  ['R016', 'R10'],
  ['R019', 'R11'],
  ['R020', 'R12'],
  ['R021', 'R13'],
  ['R022', 'R14'],
  ['R023', 'R15'],
  ['R024', 'R16'],
  ['R025', 'R17'],
]

// R008, review size, was R04 until S8-C19 made size its own tile, not a rule.
const RETIRED = ['R003', 'R004', 'R005', 'R006', 'R008', 'R009', 'R011', 'R017', 'R018']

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
    ["today's ID", 'R09'],
    ['an unknown ID', 'R999'],
    ['a name on every object', 'toString'],
  ])('returns %s unchanged', (_, ruleId) => {
    expect(currentRuleId(ruleId)).toBe(ruleId)
  })
})

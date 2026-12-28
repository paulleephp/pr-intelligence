/**
 * scripts/ai-eval/part2/areas.ts areaOf (S8-C1): the frozen cases keep the old rule IDs, so an old
 * ID and its new one name the same area; a rule Part 2 doesn't ask about stops the run.
 */
import { describe, expect, it } from 'vitest'
import { areaOf } from '../areas'

describe('areaOf', () => {
  it.each([
    ['R002', 'R02'],
    ['R012', 'R06'],
    ['R013', 'R07'],
    ['R015', 'R09'],
    ['R016', 'R10'],
  ])('reads saved %s as %s', (saved, current) => {
    expect(areaOf(saved)).toBe(areaOf(current))
  })

  it.each(['R01', 'R001', 'R003'])('throws for %s, which Part 2 does not ask about', (ruleId) => {
    expect(() => areaOf(ruleId)).toThrow(`No area for ${ruleId}`)
  })
})

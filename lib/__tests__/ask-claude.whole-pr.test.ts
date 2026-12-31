/**
 * "Ask Claude" and the rules about the whole PR (#291; the user, 2026-12-29): R04 (review size)
 * counts as a finding but no finding carries it, so the preview lists it as decided by the rule
 * alone, after the findings. The prompt doesn't change. Code: wholePrRuleIds and buildAskClaude
 * in lib/llm/ask-claude.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { buildAskClaude, wholePrRuleIds } from '@/lib/llm/ask-claude'
import { OUTCOMES } from '@/lib/llm/outcomes'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { added, file, plain, promptOf } from './fixtures/ask-claude'

/** Clean JS/TS lines: over 100 of them, R04 fires (low). */
const getBigFile = (lines: number) => file('src/big.ts', added(plain('big', lines)), lines)
const HASH = file('src/hash.ts', added(['const digest = md5(password)']))
const PULL = { title: 'Tidy up', body: null }

const R04_ROW = { id: 'R04', ...OUTCOMES.noLine }

/** buildAskClaude as the analysis route calls it, with the whole-PR rules. */
const getAskClaudePreview = (files: ChangedFile[], isPrivate = false) => {
  const { aggregate } = analyzeDiff(files)
  return buildAskClaude(PULL, files, aggregate.findings, isPrivate, wholePrRuleIds(aggregate))
}

describe('wholePrRuleIds', () => {
  it('finds R04 when it fired', () => {
    expect(wholePrRuleIds(analyzeDiff([getBigFile(120)]).aggregate)).toEqual(['R04'])
  })

  it('leaves out every rule with a finding', () => {
    const { aggregate } = analyzeDiff([getBigFile(120), HASH])

    expect(aggregate.ruleCounts.map((rule) => rule.ruleId).sort()).toEqual(['R04', 'R06'])
    expect(wholePrRuleIds(aggregate)).toEqual(['R04'])
  })

  it('finds nothing in a small PR', () => {
    expect(wholePrRuleIds(analyzeDiff([HASH]).aggregate)).toEqual([])
  })
})

describe('buildAskClaude with whole-PR rules', () => {
  // R04 carries no line, so the PR gets a general review (S8-C18): "flagged no lines".
  it('gives an R04-only PR one deterministic row, and a general review', () => {
    const result = getAskClaudePreview([getBigFile(120)])

    expect(OUTCOMES.noLine.outcome).toBe('deterministic')
    expect(result).toMatchObject({ mode: 'general-review', findings: [R04_ROW] })
    expect(promptOf(result)).toContain('flagged no lines in it')
    expect(promptOf(result)).toContain('const big119 = 119')
  })

  it("adds R04's row after the findings, and leaves the prompt as it was", () => {
    const files = [getBigFile(120), HASH]
    const { findings } = analyzeDiff(files).aggregate
    const withRow = getAskClaudePreview(files)
    const without = buildAskClaude(PULL, files, findings, false)

    expect(withRow.findings.map((row) => row.id)).toEqual([
      ...without.findings.map((row) => row.id),
      'R04',
    ])
    expect(withRow.findings.at(-1)).toEqual(R04_ROW)
    expect(promptOf(withRow)).toBe(promptOf(without))
  })

  it('lists nothing for a private repository', () => {
    expect(getAskClaudePreview([getBigFile(120), HASH], true)).toEqual({
      reason: 'private-repo',
      findings: [],
    })
  })

  it('adds no row when R04 did not fire, or when no whole-PR rules are given', () => {
    const files = [getBigFile(120)]
    const { findings } = analyzeDiff(files).aggregate

    expect(getAskClaudePreview([HASH]).findings.map((row) => row.id)).not.toContain('R04')
    expect(buildAskClaude(PULL, files, findings, false).findings).toEqual([])
  })
})

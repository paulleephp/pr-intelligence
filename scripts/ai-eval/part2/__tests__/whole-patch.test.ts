/**
 * scripts/ai-eval/part2/whole-patch.ts through toPrBatches (the user, 2026-12-24): a PR whose
 * listed JS/TS patches add up to at most the limit sends every file's whole patch instead of
 * snippets, the findings' files with the "[id]" gutter; a bigger PR or a possible secret keeps
 * the snippets.
 */
import { describe, expect, it } from 'vitest'
import { excerptOf } from '@/lib/llm/snippet'
import type { PrFile } from '@/lib/types/llm/message'
import { toPrBatches } from '../batches'
import type { EvalCase } from '../cases'

const PR = 'https://github.com/o/r/pull/1'

// 40 hunks of one removed line, `check <i>` at old line i.
const PATCH = Array.from(
  { length: 40 },
  (_, i) => `@@ -${i + 1},1 +${i + 1},0 @@\n-check ${i + 1}`,
).join('\n')

const evalCase = (n: number, file: string) => {
  const excerpt = excerptOf(PATCH, { evidence: `check ${n}`, oldLine: n }, 0)
  if (!excerpt) throw new Error(`check ${n} isn't in the patch`)
  return {
    id: String(n),
    input: {
      pr: { title: 'PR' },
      area: 'authentication and authorization',
      finding: { id: String(n), file, line: { side: 'removed', number: n } },
      snippet: `-check ${n}`,
    },
    expected: { label: 'likely-harmless' },
    metadata: { n, source: PR, pr: PR, ruleId: 'R002', context: 5, reason: 'why' },
    excerpt,
  } satisfies EvalCase
}

describe('the whole patch', () => {
  const other = (filename: string, patch: string): PrFile => ({
    filename,
    status: 'modified',
    additions: 1,
    deletions: 0,
    patch,
  })
  const B_PATCH = '@@ -0,0 +1 @@\n+const b = 1'

  it("sends every listed file's whole patch when the PR fits the limit, and no otherFiles", () => {
    const files = [other('a.ts', PATCH), other('b.ts', B_PATCH), other('b.test.ts', B_PATCH)]
    const [batch] = toPrBatches([evalCase(3, 'a.ts')], new Map([[PR, files]]))
    const [a, b] = batch.request.snippets

    expect(batch.wholePatch).toBe(true)
    expect(batch.request.wholePatch).toBe(true)
    expect(batch.request.snippets.map((s) => s.file)).toEqual(['a.ts', 'b.ts'])
    expect(a.text.split('\n').filter((line) => line.includes('check'))).toHaveLength(40)
    expect(a.text).toContain('[3] -check 3')
    expect(b.text).toBe(B_PATCH)
    expect(batch.request).not.toHaveProperty('otherFiles')
  })

  it('keeps the snippets when the patches go over the limit', () => {
    const files = [other('a.ts', PATCH), other('b.ts', B_PATCH)]
    const [batch] = toPrBatches([evalCase(3, 'a.ts')], new Map([[PR, files]]), PATCH.length)

    expect(batch.wholePatch).toBe(false)
    expect(batch.request).not.toHaveProperty('wholePatch')
  })

  it('keeps the snippets when another file may hold a secret', () => {
    const files = [
      other('a.ts', PATCH),
      other('b.ts', '@@ -0,0 +1 @@\n+password = "hunter2hunter2X"'),
    ]
    const [batch] = toPrBatches([evalCase(3, 'a.ts')], new Map([[PR, files]]))

    expect(batch.wholePatch).toBe(false)
    expect(JSON.stringify(batch.request)).not.toContain('hunter2')
  })

  it("sends a hand-written case's own patch whole", () => {
    const [batch] = toPrBatches([evalCase(3, 'a.ts')])

    expect(batch.request.snippets).toHaveLength(1)
    expect(batch.request.snippets[0].text).toContain('[3] -check 3')
    expect(batch.request.snippets[0].text).toContain('-check 40')
  })
})

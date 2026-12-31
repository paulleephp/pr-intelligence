/**
 * scripts/ai-eval/part2/batches.ts (S7.2-T19): one message per PR, its findings grouped by area,
 * at most 5 per area. The cap spreads across files (the user, 2026-12-24: every finding needs the
 * same care), and the area says how many it left out. The sent findings' excerpts merge per file;
 * the PR's file list and other files' auth lines come from the fetched PR files. A PR whose
 * patches fit the limit goes whole instead (whole-patch.test.ts); these tests set it to 0.
 */
import { describe, expect, it } from 'vitest'
import { excerptOf } from '@/lib/llm/snippet'
import type { PrFile } from '@/lib/types/llm/message'
import { toPrBatches } from '../batches'
import type { EvalCase } from '../cases'

const AUTH = 'authentication and authorization'
const CODE = 'code execution and HTML rendering'

// Every file's patch: 40 hunks of one removed line, `check <i>` at old line i.
const PATCH = Array.from(
  { length: 40 },
  (_, i) => `@@ -${i + 1},1 +${i + 1},0 @@\n-check ${i + 1}`,
).join('\n')

const excerptFor = (n: number) => {
  const excerpt = excerptOf(PATCH, { evidence: `check ${n}`, oldLine: n }, 0)
  if (!excerpt) throw new Error(`check ${n} isn't in the patch`)
  return excerpt
}

const evalCase = (n: number, file: string, area = AUTH, pr = 'https://github.com/o/r/pull/1') =>
  ({
    id: String(n),
    input: {
      pr: { title: `PR ${pr}` },
      area,
      finding: { id: String(n), file, line: { side: 'removed', number: n } },
      snippet: `-check ${n}`,
    },
    expected: { label: 'likely-harmless' },
    metadata: { n, source: pr, pr, ruleId: 'R002', context: 15, reason: 'why' },
    excerpt: excerptFor(n),
  }) satisfies EvalCase

const ids = (cases: EvalCase[]) => cases.map((c) => c.id)

// Snippets, never the whole patch.
const SNIPPETS_ONLY = 0
const snippetBatches = (cases: EvalCase[], prFiles = new Map<string, PrFile[]>()) =>
  toPrBatches(cases, prFiles, SNIPPETS_ONLY)

describe('toPrBatches', () => {
  it("makes one batch per PR, in order of each PR's first case", () => {
    const other = 'https://github.com/o/r/pull/2'
    const batches = toPrBatches([
      evalCase(1, 'a.ts'),
      evalCase(2, 'b.ts', AUTH, other),
      evalCase(3, 'a.ts'),
    ])

    expect(batches.map((b) => [b.pr, ids(b.sent)])).toEqual([
      ['https://github.com/o/r/pull/1', ['1', '3']],
      [other, ['2']],
    ])
  })

  it('builds the request: the PR text once, then the findings grouped by area', () => {
    const [batch] = snippetBatches([evalCase(1, 'a.ts'), evalCase(2, 'b.ts', CODE)])

    expect(batch.request).toEqual({
      pr: { title: 'PR https://github.com/o/r/pull/1' },
      areas: [
        { area: AUTH, findings: [evalCase(1, 'a.ts').input.finding] },
        { area: CODE, findings: [evalCase(2, 'b.ts', CODE).input.finding] },
      ],
      snippets: [
        {
          file: 'a.ts',
          text: '    @@ -1,1 +1,0 @@\n[1] -check 1\n    @@ -2,1 +2,0 @@\n    -check 2',
        },
        {
          file: 'b.ts',
          text: [
            '    @@ -1,1 +1,0 @@',
            '    -check 1',
            '    @@ -2,1 +2,0 @@',
            '[2] -check 2',
            '    @@ -3,1 +3,0 @@',
            '    -check 3',
          ].join('\n'),
        },
      ],
    })
    expect(batch.omitted).toEqual([])
  })

  describe('the cap of 5 per area', () => {
    it('sends 5, says how many it left out, and leaves them out of sent', () => {
      const cases = [1, 2, 3, 4, 5, 6, 7].map((n) => evalCase(n, 'a.ts'))
      const [batch] = toPrBatches(cases)

      expect(ids(batch.sent)).toEqual(['1', '2', '3', '4', '5'])
      expect(ids(batch.omitted)).toEqual(['6', '7'])
      expect(batch.request.areas[0].omittedFindings).toBe(2)
    })

    // The motivating PR: one finding in encounter.resolver.ts, seven in club.resolver.ts.
    it('takes the first finding of each file, then the second, and so on', () => {
      const cases = [
        evalCase(1, 'encounter.ts'),
        ...[31, 32, 33, 34, 35, 36, 37].map((n) => evalCase(n, 'club.ts')),
      ]

      expect(ids(toPrBatches(cases)[0].sent)).toEqual(['1', '31', '32', '33', '34'])
    })

    it('reaches every file before a second finding of any', () => {
      const cases = [
        evalCase(1, 'a.ts'),
        evalCase(2, 'a.ts'),
        evalCase(3, 'a.ts'),
        evalCase(4, 'b.ts'),
        evalCase(5, 'c.ts'),
        evalCase(6, 'c.ts'),
        evalCase(7, 'd.ts'),
        evalCase(8, 'e.ts'),
        evalCase(9, 'f.ts'),
      ]

      expect(ids(toPrBatches(cases)[0].sent)).toEqual(['1', '4', '5', '7', '8'])
    })

    it('counts each area on its own', () => {
      const cases = [
        ...[1, 2, 3, 4, 5, 6].map((n) => evalCase(n, 'a.ts')),
        ...[7, 8].map((n) => evalCase(n, 'a.ts', CODE)),
      ]
      const [batch] = toPrBatches(cases)

      expect(
        batch.request.areas.map((a) => [a.area, a.findings.length, a.omittedFindings]),
      ).toEqual([
        [AUTH, 5, 1],
        [CODE, 2, undefined],
      ])
      expect(ids(batch.omitted)).toEqual(['6'])
    })

    it('has no omittedFindings at exactly 5', () => {
      const [batch] = toPrBatches([1, 2, 3, 4, 5].map((n) => evalCase(n, 'a.ts')))

      expect(batch.request.areas[0]).not.toHaveProperty('omittedFindings')
    })
  })

  describe('snippets', () => {
    it("merges a file's touching excerpts into one snippet, tagging each id", () => {
      const [batch] = snippetBatches([
        evalCase(3, 'a.ts'),
        evalCase(4, 'a.ts'),
        evalCase(9, 'a.ts'),
      ])

      expect(batch.request.snippets).toEqual([
        {
          file: 'a.ts',
          text: [
            '    @@ -2,1 +2,0 @@',
            '    -check 2',
            '    @@ -3,1 +3,0 @@',
            '[3] -check 3',
            '    @@ -4,1 +4,0 @@',
            '[4] -check 4',
            '    @@ -5,1 +5,0 @@',
            '    -check 5',
          ].join('\n'),
        },
        {
          file: 'a.ts',
          text: '    @@ -8,1 +8,0 @@\n    -check 8\n    @@ -9,1 +9,0 @@\n[9] -check 9\n    @@ -10,1 +10,0 @@\n    -check 10',
        },
      ])
    })

    it('leaves the excerpts of findings past the cap out', () => {
      const [batch] = snippetBatches([1, 2, 3, 4, 5, 6].map((n) => evalCase(n, 'a.ts')))

      expect(batch.request.snippets.map((s) => s.text).join('\n')).not.toContain('[6]')
    })
  })

  describe('the rest of the PR', () => {
    const PR = 'https://github.com/o/r/pull/1'
    const file = (filename: string, patch?: string): PrFile => ({
      filename,
      status: 'modified',
      additions: 3,
      deletions: 1,
      ...(patch && { patch }),
    })
    const POLICY =
      '@@ -0,0 +1,3 @@\n+export class Policies {\n+  @Authorize(globalClaim(Edit))\n+  edit() {}'

    it('lists the non-test JS/TS files and shows auth lines added in files without a finding', () => {
      const files = [
        file('a.ts', PATCH),
        file('policies.ts', POLICY),
        file('a.test.ts', POLICY),
        file('README.md'),
      ]
      const [batch] = snippetBatches([evalCase(1, 'a.ts')], new Map([[PR, files]]))

      expect(batch.request.changedFiles).toEqual([
        { file: 'a.ts', additions: 3, deletions: 1 },
        { file: 'policies.ts', additions: 3, deletions: 1 },
      ])
      expect(batch.request.otherFiles).toEqual([
        { file: 'policies.ts', text: `@@ -0,0 +1,3 @@\n${POLICY.split('\n').slice(1).join('\n')}` },
      ])
    })

    it('has neither for a PR without fetched files, such as a hand-written case', () => {
      const [batch] = toPrBatches([evalCase(1, 'a.ts')], new Map())

      expect(batch.request).not.toHaveProperty('changedFiles')
      expect(batch.request).not.toHaveProperty('otherFiles')
    })

    it('has no otherFiles when no other file adds an auth line', () => {
      const files = [file('a.ts', PATCH), file('b.ts', '@@ -0,0 +1 @@\n+const x = 1')]
      const [batch] = snippetBatches([evalCase(1, 'a.ts')], new Map([[PR, files]]))

      expect(batch.request).not.toHaveProperty('otherFiles')
    })
  })
})

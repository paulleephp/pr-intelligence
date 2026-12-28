/**
 * scripts/ai-eval/part2/cases.ts (S7-T16 Part 2): the frozen cases as Claude sees them. Nothing
 * that may hold a secret is sent: a description is dropped, a title or snippet stops the run. The
 * cases are built inline; no data file is read. Since S7.2-T19 the input names the area and where
 * the marked line is, never the rule or its condition; the snippet itself is snippet.test.ts's,
 * and grouping per PR batches.test.ts's.
 */
import { describe, expect, it } from 'vitest'
import { textMayHoldSecret } from '@/lib/llm/secret-scan'
import { toEvalCases } from '../cases'
import type { FrozenCase } from '../types'

// A secret every detector run agrees on; not a real one.
const SECRET = 'password = "hunter2hunter2X"'
const FLAGGED_LINE = 15

/**
 * 30 added lines, `line <i>`, each in its own hunk, so ±N is what reaches them (an excerpt covers
 * its own hunk and the hunks either side whole); `overrides` replace lines by number.
 */
const patch = (overrides: Record<number, string> = {}) =>
  Array.from(
    { length: 30 },
    (_, i) => `@@ -0,0 +${i + 1},1 @@\n+${overrides[i + 1] ?? `line ${i + 1}`}`,
  ).join('\n')

const frozen = (overrides: Partial<FrozenCase> = {}): FrozenCase => ({
  n: 3,
  source: 'https://github.com/o/r/pull/1',
  ruleId: 'R016',
  filename: 'src/a.ts',
  finding: {
    evidence: `line ${FLAGGED_LINE}`,
    line: FLAGGED_LINE,
  },
  patch: patch(),
  title: 'Add the parser',
  description: 'Parses the config.',
  label: 'confirmed',
  labelSnippetOnly: 'unclear-from-diff',
  reason: 'eval on user input',
  ...overrides,
})

// The snippet's diff lines, without the gutter and the @@ headers.
const diffLines = (snippet: string) =>
  snippet
    .split('\n')
    .filter((line) => !line.includes('@@'))
    .map((line) => line.replace(/^(\[[\d,]+\])?\s+/, ''))
const lineNumbers = (snippet: string) =>
  diffLines(snippet).map((line) => Number(line.split(' ')[1]))
const one = (overrides: Partial<FrozenCase> = {}, context = 5) =>
  toEvalCases([frozen(overrides)], context)[0]

describe('textMayHoldSecret', () => {
  it.each([
    ['a secret', SECRET, true],
    ['a secret on a later line', `Fixes the login.\n\n${SECRET}`, true],
    ['plain text', 'Fix the login button\nand its tests', false],
    ['an empty text', '', false],
  ])('finds %s: %s', (_, text, expected) => {
    expect(textMayHoldSecret(text, 'src/a.ts')).toBe(expected)
  })
})

describe('toEvalCases', () => {
  it('builds the input, expected labels and metadata of a case', () => {
    expect(one()).toEqual({
      id: '3',
      input: {
        pr: { title: 'Add the parser', description: 'Parses the config.' },
        area: 'code execution and HTML rendering',
        finding: { id: '3', file: 'src/a.ts', line: { side: 'added', number: 15 } },
        snippet: expect.any(String),
      },
      excerpt: expect.objectContaining({ index: 14 }),
      expected: { label: 'confirmed' },
      metadata: {
        n: 3,
        source: 'https://github.com/o/r/pull/1',
        pr: 'https://github.com/o/r/pull/1',
        ruleId: 'R016',
        context: 5,
        reason: 'eval on user input',
      },
    })
  })

  it.each([
    [5, 10, 20],
    [15, 1, 30],
    [0, 14, 16],
  ])('cuts the snippet at ±%i: lines %i to %i', (context, first, last) => {
    const { snippet } = one({}, context).input
    const numbers = lineNumbers(snippet)

    expect(numbers[0]).toBe(first)
    expect(numbers.at(-1)).toBe(last)
    expect(diffLines(snippet)[0]).toBe(`+line ${first}`)
  })

  describe('secrets', () => {
    // banh-mi's case: the description may hold a secret, so it's left out and the case still runs.
    it('drops a description with a secret, and says so in the metadata', () => {
      const result = one({ description: `Rotates the key.\n${SECRET}` })

      expect(result.input.pr).not.toHaveProperty('description')
      expect(result.metadata.descriptionDropped).toBe(true)
      expect(JSON.stringify(result)).not.toContain('hunter2')
    })

    it('has no descriptionDropped without a secret, or without a description', () => {
      expect(one().metadata).not.toHaveProperty('descriptionDropped')
      const none = one({ description: undefined })

      expect(none.input.pr).not.toHaveProperty('description')
      expect(none.metadata).not.toHaveProperty('descriptionDropped')
    })

    it('leaves out an empty description', () => {
      expect(one({ description: '' }).input.pr).not.toHaveProperty('description')
    })

    // Only the first 1,000 characters are sent, so only they are checked. Lines stay under the
    // secret scan's 300 characters, past which a line counts as a possible secret.
    it('cuts a description at 1,000 characters, past which a secret is never sent', () => {
      const lines = `${'a'.repeat(99)}\n`.repeat(10)
      const result = one({ description: `${lines}${SECRET}` })

      expect(result.input.pr.description).toBe(lines)
      expect(result.metadata).not.toHaveProperty('descriptionDropped')
    })

    it('stops the run for a title with a secret', () => {
      expect(() => one({ title: `Add ${SECRET}` })).toThrow('Case 3: the title may hold a secret')
    })

    it('stops the run for a secret in the snippet', () => {
      expect(() => one({ patch: patch({ 12: SECRET }) })).toThrow(
        'Case 3: the ±5 snippet may hold a secret; not sent',
      )
    })

    // A wider snippet can reach a line the ±5 check never saw.
    it('checks each width again: a secret 10 lines away passes at ±5 and stops ±15', () => {
      const withSecret = { patch: patch({ 25: SECRET }) }

      expect(one(withSecret, 5).input.snippet).not.toContain('hunter2')
      expect(() => one(withSecret, 15)).toThrow('Case 3: the ±15 snippet may hold a secret')
    })

    it('stops the whole run at the first such case, not only that case', () => {
      expect(() => toEvalCases([frozen(), frozen({ n: 4, title: SECRET })], 5)).toThrow('Case 4')
    })
  })

  it("stops the run when the flagged line isn't in the patch", () => {
    const finding = { ...frozen().finding, line: 99 }

    expect(() => one({ finding })).toThrow("Case 3: the flagged line isn't in the patch")
  })

  // S7.2-T19: the message points at the line and its area, never at our claim.
  it('sends no rule, condition, severity or message of ours', () => {
    const { input } = one()

    expect(Object.keys(input).sort()).toEqual(['area', 'finding', 'pr', 'snippet'])
    expect(Object.keys(input.finding).sort()).toEqual(['file', 'id', 'line'])
    expect(JSON.stringify(input)).not.toMatch(/R016|condition|severity/)
  })

  it("tags the flagged line with the case's id in the snippet", () => {
    expect(one().input.snippet).toContain('[3] +line 15')
  })

  it('names a removed line by its line in the old file', () => {
    const removed = '@@ -40,3 +40,2 @@\n keep\n-if (!user.hasPermission(x)) return\n keep'
    const finding = { evidence: 'if (!user.hasPermission(x)) return', oldLine: 41 }

    expect(one({ ruleId: 'R002', patch: removed, finding }).input).toMatchObject({
      area: 'authentication and authorization',
      finding: { line: { side: 'removed', number: 41 } },
    })
  })

  it('stops the run for a rule with no area, naming the rule', () => {
    expect(() => one({ ruleId: 'R007' })).toThrow('No area for R007')
  })

  it('keys a hand-written case as its own PR, and a real one by its URL', () => {
    const [real, a, b] = toEvalCases(
      [
        frozen(),
        frozen({ n: 4, source: 'hand-written' }),
        frozen({ n: 5, source: 'hand-written' }),
      ],
      5,
    )

    expect([real, a, b].map((c) => c.metadata.pr)).toEqual([
      'https://github.com/o/r/pull/1',
      'hand-written:4',
      'hand-written:5',
    ])
  })

  it('keeps the order and ids of several cases', () => {
    expect(toEvalCases([frozen({ n: 9 }), frozen({ n: 2 })], 5).map((c) => c.id)).toEqual([
      '9',
      '2',
    ])
  })
})

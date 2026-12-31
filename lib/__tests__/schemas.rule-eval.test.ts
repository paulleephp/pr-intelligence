/**
 * lib/schemas/rule-eval.ts: evalCaseSchema (E1, #181). Labels must name rules in the rule table,
 * so a typo fails loudly, and each case needs at least one file. Saved cases keep the old rule
 * IDs, read as today's (S8-C1).
 */
import { describe, expect, it } from 'vitest'
import { evalCaseSchema } from '../schemas/rule-eval'

const VALID = {
  id: 'redirect-from-query',
  description: 'After sign-in, go to the ?next= URL',
  source: 'realistic, written for E1',
  expected: ['R09'],
  files: [
    {
      filename: 'src/pages/sign-in/redirect.ts',
      status: 'modified',
      patch: '@@ -3 +3 @@\n+  window.location.href = next',
    },
  ],
}

describe('evalCaseSchema', () => {
  it('accepts a valid case, with or without notes and with no expected rules', () => {
    expect(evalCaseSchema.safeParse(VALID).success).toBe(true)
    expect(evalCaseSchema.safeParse({ ...VALID, notes: 'why' }).success).toBe(true)
    expect(evalCaseSchema.safeParse({ ...VALID, expected: [] }).success).toBe(true)
  })

  it("reads a saved case's old rule IDs as today's", () => {
    const parsed = evalCaseSchema.parse({ ...VALID, expected: ['R015', 'R01', 'R007'] })

    expect(parsed.expected).toEqual(['R09', 'R01', 'R03'])
  })

  it.each<[string, Record<string, unknown>]>([
    ['an unknown rule ID', { expected: ['R999'] }],
    ['a rule ID typo', { expected: ['r09'] }],
    ['a retired rule ID', { expected: ['R003'] }],
    ['no files', { files: [] }],
    ['an empty filename', { files: [{ ...VALID.files[0], filename: '' }] }],
    ['an unknown file status', { files: [{ ...VALID.files[0], status: 'moved' }] }],
    ['a file with no patch', { files: [{ filename: 'a.ts', status: 'added' }] }],
    ['an empty id', { id: '' }],
    ['an empty description', { description: '' }],
    ['an empty source', { source: '' }],
  ])('rejects %s', (_, overrides) => {
    expect(evalCaseSchema.safeParse({ ...VALID, ...overrides }).success).toBe(false)
  })

  it.each(['id', 'description', 'source', 'expected', 'files'])('requires %s', (key) => {
    const { [key as keyof typeof VALID]: _, ...rest } = VALID

    expect(evalCaseSchema.safeParse(rest).success).toBe(false)
  })
})

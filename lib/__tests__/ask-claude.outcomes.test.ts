/**
 * "Ask Claude" (S7-T1, S7-T5): each finding's outcome and the reasons there is no prompt. One
 * fixture per outcome; the 3-per-rule cap spread across files; the preview without code.
 * What must never be sent: ask-claude.security.test.ts. The size limit: ask-claude.size.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { toPreview } from '@/lib/llm/ask-claude'
import { OUTCOMES, RULE_OUTCOMES } from '@/lib/llm/outcomes'
import { ASK_CLAUDE_OUTCOMES } from '@/lib/types/llm/ask-claude'
import { added, ask, file, finding, outcomes, promptOf, requestOf } from './fixtures/ask-claude'
import { MOCK_SECRETS } from './fixtures/rules'

const redirect = (name: string, lines = 1) =>
  file(name, added(Array.from({ length: lines }, (_, i) => `window.location.href = next${i}`)))

describe('buildAskClaude outcomes', () => {
  // One PR with a finding for every outcome.
  const result = ask(
    [
      redirect('src/sent.ts'),
      redirect('src/keys.ts'),
      redirect('src/redirect.test.ts'),
      redirect('db/migrations/001.ts'),
      redirect('src/many.ts', 4),
    ],
    [
      finding('R09', 'src/sent.ts', 1),
      finding('R03', 'src/keys.ts', 1),
      finding('R01', 'src/auth/login.ts'),
      finding('R09', 'db/migrations/001.ts', 1),
      finding('R09', 'src/redirect.test.ts', 1),
      finding('R09', 'src/sent.ts', 9, 'not-in-patch'),
      ...[1, 2, 3].map((line) => finding('R10', 'src/many.ts', line, `many-${line}`)),
      finding('R10', 'src/many.ts', 4, 'many-4'),
    ],
  )

  it.each([
    ['R09:src/sent.ts', OUTCOMES.sent],
    ['R03:src/keys.ts', RULE_OUTCOMES.R03],
    ['R01:src/auth/login.ts', RULE_OUTCOMES.R01],
    ['R09:db/migrations/001.ts', OUTCOMES.neverSentPath],
    ['R09:src/redirect.test.ts', OUTCOMES.test],
    ['not-in-patch', OUTCOMES.notInPatch],
    ['many-4', OUTCOMES.limit],
  ])('gives %s its outcome and reason', (id, eligibility) => {
    expect(result.findings.find((f) => f.id === id)).toEqual({ id, ...eligibility })
  })

  it('lists every finding once, in the analysis order', () => {
    expect(result.findings).toHaveLength(10)
    expect(result.findings[0].id).toBe('R09:src/sent.ts')
  })

  // The one outcome left: a secret in a comment by the line (more in the security tests).
  it('has a fixture for every outcome', () => {
    const withSecret = ask(
      [file('src/a.ts', added(['window.location.href = next', `// ${MOCK_SECRETS.ghp}`]))],
      [finding('R09', 'src/a.ts', 1)],
    )
    const seen = new Set([
      ...Object.values(outcomes(result)),
      ...Object.values(outcomes(withSecret)),
    ])

    expect([...seen].sort()).toEqual([...ASK_CLAUDE_OUTCOMES].sort())
  })
})

describe('the 3-per-rule cap', () => {
  it('sends 3 findings of one rule and marks the fourth not-sent-limit', () => {
    const findings = [1, 2, 3, 4].map((line) => finding('R02', 'src/a.ts', line, `a${line}`))
    const result = ask([redirect('src/a.ts', 4)], findings)

    expect(outcomes(result)).toEqual({ a1: 'sent', a2: 'sent', a3: 'sent', a4: 'not-sent-limit' })
    expect(requestOf(result).areas).toEqual([
      expect.objectContaining({ area: 'authentication and authorization', omittedFindings: 1 }),
    ])
  })

  it('spreads the 3 across files: the first of each file, then the second', () => {
    const result = ask(
      [redirect('src/a.ts', 2), redirect('src/b.ts'), redirect('src/c.ts')],
      [
        finding('R09', 'src/a.ts', 1, 'a1'),
        finding('R09', 'src/a.ts', 2, 'a2'),
        finding('R09', 'src/b.ts', 1, 'b1'),
        finding('R09', 'src/c.ts', 1, 'c1'),
      ],
    )

    expect(outcomes(result)).toEqual({ a1: 'sent', a2: 'not-sent-limit', b1: 'sent', c1: 'sent' })
  })

  // 12 findings in all: the cap is per rule, not per prompt or area. Each of these rules has its
  // own area since R11, R14 and R16 were renamed (the user, 2026-12-28).
  it('caps each rule on its own', () => {
    const rules = ['R02', 'R11', 'R14', 'R16']
    const findings = rules.flatMap((ruleId) =>
      [1, 2, 3].map((line) => finding(ruleId, 'src/a.ts', line, `${ruleId}-${line}`)),
    )
    const result = ask([redirect('src/a.ts', 3)], findings)

    expect(Object.values(outcomes(result)).every((o) => o === 'sent')).toBe(true)
    expect(requestOf(result).areas).toHaveLength(rules.length)
  })
})

describe('no prompt', () => {
  it('gives a private repository its reason, with no findings and no size', () => {
    const result = ask([redirect('src/a.ts')], [finding('R09', 'src/a.ts', 1)], {
      isPrivate: true,
    })

    expect(result).toEqual({ reason: 'private-repo', findings: [] })
  })

  it('says nothing-eligible when no finding can be sent, and still lists their outcomes', () => {
    const result = ask(
      [redirect('src/keys.ts')],
      [finding('R03', 'src/keys.ts', 1), finding('R04', 'src/keys.ts')],
    )

    expect(result).toEqual({
      reason: 'nothing-eligible',
      findings: [
        { id: 'R03:src/keys.ts', ...RULE_OUTCOMES.R03 },
        { id: 'R04:src/keys.ts', ...RULE_OUTCOMES.R04 },
      ],
    })
  })

  // With JS/TS code to send, a PR with no findings gets a general review instead (S8-C18;
  // ask-claude.general-review.test.ts).
  it('says nothing-eligible for a PR with no findings and only tests to send', () => {
    expect(ask([redirect('src/a.test.ts')], [])).toEqual({
      reason: 'nothing-eligible',
      findings: [],
    })
  })
})

describe('toPreview', () => {
  const sent = ask([redirect('src/a.ts')], [finding('R09', 'src/a.ts', 1)])

  it('keeps the outcomes and sizes, and drops the prompt', () => {
    const preview = toPreview(sent)
    const prompt = promptOf(sent)

    expect(preview).toEqual({
      available: true,
      findings: sent.findings,
      promptBytes: new TextEncoder().encode(prompt).length,
      promptChars: prompt.length,
      mode: 'findings',
    })
  })

  it('holds no prompt text and no code', () => {
    const text = JSON.stringify(toPreview(sent))

    expect(text).not.toContain('window.location')
    expect(text).not.toContain('You are helping')
    expect(text).not.toContain('snippets')
  })

  it('passes the reason on when there is no prompt', () => {
    expect(toPreview({ reason: 'private-repo', findings: [] })).toEqual({
      available: false,
      reason: 'private-repo',
      findings: [],
    })
  })
})

/**
 * "Ask Claude" (S7-T4): which list each finding goes in and the line beside it
 * (app/components/_lib/llm-rows.ts). Pure, so it renders the same in the prerender as in the
 * browser. The section's state: llm-view.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { buildAskRows, rowsIn } from '@/app/components/_lib/llm-rows'
import { LLM_QUESTIONS } from '@/lib/shared/llm-questions'
import type { AskClaudeOutcome } from '@/lib/types/llm/ask-claude'
import type { PRReport } from '@/types/ui/report'
import { buildReport, mixedReport } from './fixtures'
import {
  getFourHashFiles,
  getHeldBackReport,
  getReadyReport,
  getReviewSizeOnlyReport,
  replaceOutcome,
  replacePreview,
} from './llm-fixtures'

const getRows = (report: PRReport) => buildAskRows(report.analysis)
const getCondition = (report: PRReport, ruleId: string) =>
  report.analysis.analysis.aggregate.ruleCounts.find((rule) => rule.ruleId === ruleId)?.condition

describe('buildAskRows', () => {
  it("lists each finding of the preview with its rule's name and the reason", () => {
    const report = mixedReport()
    const rows = getRows(report)

    expect(rows.map((row) => row.outcome)).toEqual(
      report.analysis.askClaude.findings.map((finding) => finding.outcome),
    )
    for (const row of rows) {
      expect(row.condition).toBe(getCondition(report, row.ruleId))
      expect(row.reason).toBeTruthy()
    }
    expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length)
  })

  it('gives no "Not sent" line to outcomes whose reason says it', () => {
    const labels = getRows(mixedReport()).map((row) => [row.outcome, row.label])

    expect(labels).toEqual(
      expect.arrayContaining([
        ['sent', undefined],
        ['excluded-security', undefined],
        ['deterministic', undefined],
      ]),
    )
  })

  it('labels a left-out file by why it was left out', () => {
    const rows = getRows(getHeldBackReport()).filter((row) => row.outcome === 'excluded-file')

    expect(rows.map((row) => [row.location, row.label])).toEqual([
      ['src/keys.ts:2', 'Not sent: file with a possible secret'],
      ['db/migrations/001_init.ts:1', 'Not sent: config, environment or migration file'],
    ])
  })

  it('labels the fourth finding of one rule as over the limit', () => {
    const rows = getRows(buildReport(getFourHashFiles()))

    expect(rows.map((row) => row.label)).toEqual([
      undefined,
      undefined,
      undefined,
      'Not sent: over 3 for this rule',
    ])
  })

  it.each([
    ['excluded-test', 'Not sent: test code'],
    ['possible-secret', 'Not sent: possible secret'],
    ['line-not-found', 'Not sent: Line not found in the diff'],
  ] as const)('labels %s "%s"', (outcome, label) => {
    const [row] = getRows(replaceOutcome(getReadyReport(), 0, outcome))

    expect(row.label).toBe(label)
    expect(row.reason).toBe(`Reason for ${outcome}.`)
  })

  // The user, 2026-12-29: a sent finding shows what Claude is asked about it.
  it("gives a sent finding its rule's question, and the others the server's reason", () => {
    const rows = getRows(mixedReport())

    expect(rows.map((row) => [row.ruleId, row.outcome, row.reason])).toEqual([
      ['R03', 'excluded-security', expect.stringContaining('looks like a secret')],
      ['R01', 'deterministic', 'Decided by the rule alone: it has no line of code to send.'],
      ['R07', 'sent', LLM_QUESTIONS.R07],
      ['R06', 'sent', LLM_QUESTIONS.R06],
    ])
  })

  it('shows severity and place from the finding: file and line, or just the file', () => {
    const rows = getRows(mixedReport())

    expect(rows.map((row) => [row.ruleId, row.severity, row.location])).toEqual([
      ['R03', 'critical', 'src/config.ts:1'],
      ['R01', 'low', 'auth.config.ts'],
      ['R07', 'medium', 'src/users/password.ts:1'],
      ['R06', 'high', 'src/hash.ts:1'],
    ])
  })

  // R04 has no finding in the analysis, only its rule count and the review size.
  it('lists R04 for the whole PR, named by its size', () => {
    const [row] = getRows(getReviewSizeOnlyReport())

    expect(row).toMatchObject({
      ruleId: 'R04',
      severity: 'low',
      location: 'Whole PR',
      condition: 'Review size: 120 lines to review',
      outcome: 'deterministic',
      reason: 'Decided by the rule alone: it has no line of code to send.',
      label: undefined,
    })
  })

  it("names a finding the analysis doesn't hold by its id's rule", () => {
    const report = replacePreview(getReadyReport(), {
      findings: [
        { id: 'R06:src/gone.ts:9', outcome: 'sent', reason: 'Sent.' },
        { id: 'R99:src/x.ts:1', outcome: 'sent', reason: 'Sent.' },
      ],
    })
    const rows = getRows(report)

    expect(rows.map((row) => [row.ruleId, row.severity, row.location])).toEqual([
      ['R06', 'high', undefined],
      ['R99', undefined, undefined],
    ])
    expect(rows.map((row) => row.condition)).toEqual([getCondition(report, 'R06'), 'R99'])
    // A rule with no question keeps the server's reason.
    expect(rows.map((row) => row.reason)).toEqual([LLM_QUESTIONS.R06, 'Sent.'])
  })
})

describe('rowsIn', () => {
  const GROUPS: [AskClaudeOutcome, string][] = [
    ['sent', 'sent'],
    ['excluded-security', 'security'],
    ['excluded-file', 'security'],
    ['possible-secret', 'security'],
    ['deterministic', 'purpose'],
    ['excluded-test', 'purpose'],
    ['not-sent-limit', 'purpose'],
    ['line-not-found', 'lineNotFound'],
  ]

  it.each(GROUPS)('puts %s in the %s list, and in no other', (outcome, group) => {
    const rows = getRows(replaceOutcome(getReadyReport(), 0, outcome))
    const listsWithIt = ['sent', 'security', 'purpose', 'lineNotFound'].filter(
      (key) => rowsIn(rows, key as 'sent').length > 0,
    )

    expect(listsWithIt).toEqual([group])
  })
})

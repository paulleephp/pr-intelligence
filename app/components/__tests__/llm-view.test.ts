/**
 * "Ask Claude" (S7-T4): the section's state, whether the prompt is too long for the prompt link, and
 * the size shown in KB (app/components/_lib/llm-view.ts). The lists: llm-rows.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { buildAskRows } from '@/app/components/_lib/llm-rows'
import { chooseView, formatKb, isLongPrompt } from '@/app/components/_lib/llm-view'
import { MAX_LINK_CHARS } from '@/lib/shared/ask-claude-limits'
import type { PRReport } from '@/types/ui/report'
import { buildReport, mixedReport } from './fixtures'
import {
  ASK_FILES,
  getAllDeterministicReport,
  getGeneralReviewReport,
  getHeldBackGeneralReport,
  getHeldBackReport,
  getNoFindingsReport,
  getPrivateReport,
  getReadyReport,
  getReviewSizeNothingSentReport,
  getReviewSizeOnlyReport,
  getTooLargeReport,
  replacePreview,
} from './llm-fixtures'

const getView = (report: PRReport) => chooseView(report.analysis, buildAskRows(report.analysis))

describe('chooseView', () => {
  it('is ready with the sent count when a prompt is available', () => {
    expect(getView(mixedReport())).toEqual({ kind: 'ready', sentCount: 2, longPrompt: false })
  })

  it.each([
    [MAX_LINK_CHARS, false],
    [MAX_LINK_CHARS + 1, true],
  ])(`takes longPrompt from the preview's %i characters: %s`, (chars, longPrompt) => {
    expect(getView(getReadyReport(chars))).toMatchObject({ kind: 'ready', longPrompt })
  })

  it.each([
    ['private', getPrivateReport(), { kind: 'private' }],
    [
      'too-large',
      getTooLargeReport(),
      { kind: 'too-large', sentCount: 1, promptBytes: 58_400, general: false },
    ],
    ['no-findings', getNoFindingsReport(), { kind: 'no-findings' }],
    ['all-deterministic', getAllDeterministicReport(), { kind: 'all-deterministic' }],
    ['held-back', getHeldBackReport(), { kind: 'held-back' }],
  ])('is %s', (_, report, view) => {
    expect(getView(report)).toEqual(view)
  })

  // R04 (review size) is a finding with no row in the preview (#291 review).
  it('is all-deterministic, not no-findings, when R04 is the only finding and nothing is sent', () => {
    const report = getReviewSizeNothingSentReport()

    expect(report.analysis.analysis.aggregate.totalFindings).toBe(1)
    expect(getView(report)).toEqual({ kind: 'all-deterministic' })
    // Before the preview had R04's row (#291), the PR's total alone decided.
    const noRows = replacePreview(report, { findings: [] })
    expect(getView(noRows)).toEqual({ kind: 'all-deterministic' })
  })

  it('is held-back, not all-deterministic, when one finding is left out for another reason', () => {
    const report = buildReport([ASK_FILES.authPath, ASK_FILES.migration])

    expect(getView(report)).toEqual({ kind: 'held-back' })
  })
})

describe('chooseView for a general review (S8-C18)', () => {
  const LEFT_OUT = [{ file: 'src/huge.ts', reason: 'too large to fit' as const }]

  it('is ready, with nothing held back, for a PR with no findings', () => {
    expect(getView(getGeneralReviewReport(LEFT_OUT))).toMatchObject({
      kind: 'ready',
      sentCount: 0,
      general: { heldBack: false, notIncluded: LEFT_OUT },
    })
  })

  // R04 is a whole-PR row, not a flagged line.
  it('is ready, with nothing held back, when R04 is the only finding', () => {
    expect(getView(getReviewSizeOnlyReport())).toMatchObject({
      kind: 'ready',
      general: { heldBack: false, notIncluded: [] },
    })
  })

  it('says findings were held back when a line finding could not be sent', () => {
    expect(getView(getHeldBackGeneralReport())).toMatchObject({
      kind: 'ready',
      general: { heldBack: true },
    })
  })

  it('has no general review for the findings prompt', () => {
    expect(getView(mixedReport())).toMatchObject({ kind: 'ready', general: undefined })
  })

  it('marks a general review that is too large', () => {
    const report = replacePreview(getGeneralReviewReport(), {
      available: false,
      reason: 'too-large',
      promptBytes: 60_000,
    })

    expect(getView(report)).toEqual({
      kind: 'too-large',
      sentCount: 0,
      promptBytes: 60_000,
      general: true,
    })
  })
})

describe('formatKb', () => {
  it.each([
    [1, '1 KB'],
    [50_000, '50 KB'],
    [50_001, '51 KB'],
    [58_400, '59 KB'],
  ])('shows %i bytes as %s, rounded up', (bytes, text) => {
    expect(formatKb(bytes)).toBe(text)
  })
})

describe('isLongPrompt', () => {
  it(`fits ${MAX_LINK_CHARS} characters in the link, not one more`, () => {
    expect(MAX_LINK_CHARS).toBe(14_000)
    expect(isLongPrompt(MAX_LINK_CHARS)).toBe(false)
    expect(isLongPrompt(MAX_LINK_CHARS + 1)).toBe(true)
  })
})

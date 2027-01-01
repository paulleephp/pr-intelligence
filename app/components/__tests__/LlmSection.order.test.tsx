/**
 * "AI assessment" order (S8-C33): the "Ask Claude" panel comes first in the DOM, right after the
 * heading, in every state, so Tab and screen readers meet it before the lists or the callout, as
 * on a phone. Where it sits from 1024 px up: e2e/ai-assessment.spec.ts.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { generalReviewLine } from '@/app/components/_lib/llm-general'
import { LlmSection } from '@/app/components/llm/LlmSection'
import type { PRReport } from '@/types/ui/report'
import { DISABLED_STATES } from './disabled-panel'
import {
  ASK_FILES,
  getGeneralReviewReport,
  getHeldBackGeneralReport,
  getReadyReport,
} from './llm-fixtures'
import { buildReport } from './report-fixtures'

const READY_STATES: [string, () => PRReport][] = [
  ['one finding sent', getReadyReport],
  ['a finding sent and one not sent', () => buildReport([ASK_FILES.hash, ASK_FILES.authPath])],
  ['a general review', () => getGeneralReviewReport()],
  ['a general review of held-back findings', getHeldBackGeneralReport],
]

const isBefore = (first: Element, second: Element) =>
  (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

// A general review has no list heading: its list starts with this line.
const GENERAL_LINES = [generalReviewLine(false), generalReviewLine(true)]

/**
 * What comes after the panel: every list heading, a general review's line, and the callout
 * that describes the button.
 */
const getContentAfterPanel = (askButton: HTMLElement): Element[] => {
  const lists = [
    ...screen.queryAllByRole('heading', { level: 3 }),
    ...GENERAL_LINES.flatMap((line) => screen.queryAllByText(line)),
  ]
  const calloutId = askButton.getAttribute('aria-describedby')
  if (calloutId === null) return lists

  const callout = document.getElementById(calloutId)
  expect(callout).not.toBeNull()

  return [...lists, callout as Element]
}

const expectPanelFirst = (report: PRReport) => {
  render(<LlmSection report={report} />)
  const title = screen.getByRole('heading', { level: 2, name: 'AI assessment' })
  const askButton = screen.getByRole('button', { name: 'Ask Claude' })
  const after = getContentAfterPanel(askButton)

  expect(after.length).toBeGreaterThan(0)
  expect(isBefore(title, askButton)).toBe(true)
  for (const element of after) expect(isBefore(askButton, element)).toBe(true)
}

describe('"AI assessment" puts the "Ask Claude" panel first', () => {
  it.each(READY_STATES)('for %s', (_, getReport) => {
    expectPanelFirst(getReport())
  })

  it.each(DISABLED_STATES)('for %s, before the callout', (_, getReport) => {
    expectPanelFirst(getReport())
  })
})

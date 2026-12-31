/**
 * The two lines that differ in a general review (S8-C24; the user's wording, 2026-12-31): the
 * dialog's summary names our instructions first, so "without tests" doesn't read as leaving them
 * out, and the line above "Copy for Claude" names the PR's changes, since there are no findings.
 * Findings mode keeps both lines, and is the default when `general` isn't passed.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AskPanel } from '@/app/components/llm/AskPanel'
import { getGeneralReviewReport, getReadyReport } from './llm-fixtures'

const GENERAL_CONTENTS = `the PR's JavaScript and TypeScript changes, without tests`
const FILLED_IN = 'then open Claude with it filled in.'
const EMPTY_MESSAGE = 'then open Claude with an empty message for you to paste it into.'

const renderGeneral = (longPrompt: boolean) =>
  render(
    <AskPanel
      report={getGeneralReviewReport()}
      contents={GENERAL_CONTENTS}
      general
      longPrompt={longPrompt}
    />,
  )

const renderFindings = (longPrompt: boolean) =>
  render(<AskPanel report={getReadyReport()} contents="1 finding" longPrompt={longPrompt} />)

/** The dialog's summary paragraph, found by its opening words. */
const getSummary = () => screen.getByText(/^We'll copy a prompt with /).textContent

describe('AskPanel - general review copy', () => {
  it.each([
    [false, FILLED_IN],
    [true, EMPTY_MESSAGE],
  ])('names our instructions first in the dialog (long prompt: %s)', (longPrompt, opens) => {
    renderGeneral(longPrompt)

    expect(getSummary()).toMatch(
      new RegExp(`^We'll copy a prompt with our instructions and ${GENERAL_CONTENTS}, ${opens}`),
    )
  })

  it.each([
    [false, FILLED_IN],
    [true, EMPTY_MESSAGE],
  ])('keeps the findings order in the dialog (long prompt: %s)', (longPrompt, opens) => {
    renderFindings(longPrompt)

    expect(getSummary()).toMatch(
      new RegExp(`^We'll copy a prompt with 1 finding and our instructions, ${opens}`),
    )
  })

  it(`offers to copy the PR's changes, not findings, in a general review`, () => {
    renderGeneral(false)

    expect(
      screen.getByText(`Or copy the PR's changes and our instructions yourself.`),
    ).toBeInTheDocument()
    expect(screen.queryByText(/copy the findings/)).toBeNull()
  })

  it('offers to copy the findings when findings are sent', () => {
    renderFindings(false)

    expect(
      screen.getByText('Or copy the findings and our instructions yourself.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/copy the PR's changes/)).toBeNull()
  })
})

/**
 * "AI assessment" for a general review (S8-C18; the user's wording, 2026-12-30): one line on what
 * Claude gets in place of the "Will be sent" list, the files left out behind one line per reason,
 * and the panel as for findings. The lines themselves: llm-general.test.ts.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LlmSection } from '@/app/components/llm/LlmSection'
import {
  getGeneralReviewReport,
  getHeldBackGeneralReport,
  getReadyReport,
  getReviewSizeOnlyReport,
  replacePreview,
} from './llm-fixtures'

const CONTENTS = `the PR's JavaScript and TypeScript changes, without tests`
const NO_LINES = /^No lines were flagged, so Claude gets/
const INCLUDED_GENERAL = `Included: the PR's title and description, a list of its JavaScript and TypeScript files without tests, and each file's full changes, as many files as fit.`
const COMPLETE = 'The rule results above are complete.'

/** The <details> whose summary starts with `line`. */
const getGroup = (line: RegExp) => screen.getByText(line).closest('details') as HTMLElement

describe('LlmSection - general review', () => {
  it(`replaces the "Will be sent" list with one line, and keeps the button`, () => {
    render(<LlmSection report={getGeneralReviewReport()} />)

    expect(screen.getByText(NO_LINES)).toBeInTheDocument()
    expect(screen.queryByText(/^Will be sent/)).toBeNull()
    expect(screen.getByText('Optional. The rules above already ran.')).toBeInTheDocument()
    expect(screen.queryByText(/Claude can help judge/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Ask Claude' })).toBeInTheDocument()
  })

  it('says in the panel and the dialog what the prompt carries', () => {
    render(<LlmSection report={getGeneralReviewReport()} />)

    expect(screen.getByText(`${CONTENTS}, with our instructions`)).toBeInTheDocument()
    expect(
      screen.getByText(
        new RegExp(`^We'll copy a prompt with our instructions and ${CONTENTS}, then open Claude`),
      ),
    ).toBeInTheDocument()
  })

  it('gives R04 alone a general review, and still lists its row', () => {
    render(<LlmSection report={getReviewSizeOnlyReport()} />)

    expect(screen.getByText(NO_LINES)).toBeInTheDocument()
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles).toEqual(['Not sent, on purpose (1)'])
  })

  it('says lines were flagged when every finding was held back', () => {
    render(<LlmSection report={getHeldBackGeneralReport()} />)

    expect(screen.getByText(/^Lines were flagged, but none could be sent here/)).toBeInTheDocument()
  })

  it('shows no left-out line when every file went in', () => {
    render(<LlmSection report={getGeneralReviewReport()} />)

    expect(screen.queryByText(/isn't included|aren't included/)).toBeNull()
  })

  it('lists the files left out, one collapsed group per reason', () => {
    const report = getGeneralReviewReport([
      { file: 'src/huge.ts', reason: 'too large to fit' },
      { file: 'src/keys.ts', reason: 'may hold a secret' },
      { file: 'src/big.ts', reason: 'too large to fit' },
    ])
    render(<LlmSection report={report} />)

    const tooLarge = getGroup(/^2 files didn't fit in the prompt/)
    const secret = getGroup(/^1 file may hold a secret and isn't included/)
    expect(tooLarge).not.toHaveAttribute('open')
    expect(
      within(tooLarge)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['src/huge.ts', 'src/big.ts'])
    expect(within(secret).getByRole('listitem')).toHaveTextContent('src/keys.ts')
    expect(screen.queryByText(/no diff from GitHub/)).toBeNull()
  })

  it(`says in the dialog's "Included" bullet that whole changes go in, as many as fit`, () => {
    render(<LlmSection report={getGeneralReviewReport()} />)

    expect(screen.getByText(INCLUDED_GENERAL)).toBeInTheDocument()
    expect(screen.queryByText(/around the findings/)).toBeNull()
  })

  it(`keeps the findings "Included" bullet when findings are sent`, () => {
    render(<LlmSection report={getReadyReport()} />)

    expect(screen.getByText(/^Included: .* around the findings or in full/)).toBeInTheDocument()
    expect(screen.queryByText(INCLUDED_GENERAL)).toBeNull()
  })

  it.each([
    [60_000, `Not even one file's changes fit: the smallest prompt comes to 60 KB. ${COMPLETE}`],
    [undefined, `Not even one file's changes fit. ${COMPLETE}`],
  ])(
    'says not even one file fits when the general review is too large (%s bytes)',
    (promptBytes, body) => {
      const report = replacePreview(getGeneralReviewReport(), {
        available: false,
        reason: 'too-large',
        promptBytes,
      })
      render(<LlmSection report={report} />)

      expect(screen.getByText(body)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Ask Claude' })).toBeNull()
    },
  )
})

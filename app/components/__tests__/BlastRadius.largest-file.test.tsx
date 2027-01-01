/**
 * BlastRadiusDetails: the "Largest file" row between Modules and Tests (D20, S7-T26 UI, #166): the
 * JS/TS file with the most counted lines, its count and its level. With no lines to count, a
 * sentence and no level.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BlastRadiusLevel } from '@/lib/types/diff/blast-radius'
import { PRResults } from '../PRResults'
import { renderDetails, row, rowBadge } from './blast-radius-utils'
import { buildReport } from './report-fixtures'
import { linesFile } from './review-size-fixtures'

const largest = (lines: number, level: BlastRadiusLevel = 'contained') => ({
  largestFile: { filename: 'src/catalog/shelves.ts', lines, level },
})

describe('BlastRadiusDetails largest file', () => {
  it('sits between Modules and Tests', () => {
    renderDetails()

    const labels = [...document.querySelectorAll('dt')].map((dt) => dt.textContent)
    expect(labels.slice(labels.indexOf('Modules'), labels.indexOf('Modules') + 3)).toEqual([
      'Modules',
      'Largest file',
      'Tests',
    ])
  })

  it('shows the file and its counted lines', () => {
    renderDetails(largest(142))

    expect(row('Largest file').getByText('src/catalog/shelves.ts')).toBeInTheDocument()
    expect(
      row('Largest file').getByText('142 lines, not counting tests, config or formatting'),
    ).toBeInTheDocument()
  })

  // #183, user's check: at 375 px the file name was split mid-word. It may break only after a "/".
  it('lets the path break only after a "/"', () => {
    renderDetails({
      largestFile: { filename: 'app/(auth)/login/[id]/page.tsx', lines: 12, level: 'contained' },
    })

    const path = row('Largest file').getByText('app/(auth)/login/[id]/page.tsx')
    expect(path.innerHTML).toBe('app/<wbr>(auth)/<wbr>login/<wbr>[id]/<wbr>page.tsx')
  })

  it('says "1 line" for one line', () => {
    renderDetails(largest(1))

    expect(
      row('Largest file').getByText('1 line, not counting tests, config or formatting'),
    ).toBeInTheDocument()
  })

  it.each<[BlastRadiusLevel, string]>([
    ['contained', 'Contained'],
    ['moderate', 'Moderate'],
    ['wide', 'Wide'],
  ])('shows the %s level as a badge', (level, badge) => {
    renderDetails(largest(150, level))

    expect(rowBadge('Largest file')?.textContent).toBe(badge)
  })

  it('with no JS/TS lines to count, says so and shows no level', () => {
    renderDetails({ largestFile: null })

    expect(row('Largest file').getByText('No JS/TS lines to count')).toBeInTheDocument()
    expect(rowBadge('Largest file')).toBeNull()
    expect(row('Largest file').queryByText(/not counting/)).toBeNull()
  })

  it.each([
    [100, 'Contained'],
    [101, 'Moderate'],
    [400, 'Moderate'],
    [401, 'Wide'],
  ])('in a report, a %i-line file is %s', (lines, badge) => {
    render(
      <PRResults
        report={buildReport([linesFile('src/catalog/shelves.ts', lines)])}
        loading={false}
      />,
    )

    expect(row('Largest file').getByText('src/catalog/shelves.ts')).toBeInTheDocument()
    expect(rowBadge('Largest file')?.textContent).toBe(badge)
    expect(
      screen.getByText(`${lines} lines, not counting tests, config or formatting`),
    ).toBeInTheDocument()
  })
})

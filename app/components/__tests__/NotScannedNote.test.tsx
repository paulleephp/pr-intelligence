/**
 * NotScannedNote (D19, S7-T32): the line under Files by severity, on a result (FilesBySeverity) and
 * on the landing samples. The reason words and their order: unscanned-reasons.test.ts.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { UnscannedFile, UnscannedReason } from '@/lib/types/pr/metadata'
import { NotScannedNote } from '../severity/NotScannedNote'

const filesOf = (...reasons: UnscannedReason[]): UnscannedFile[] =>
  reasons.map((reason, i) => ({ filename: `file-${i}`, reason }))

describe('NotScannedNote', () => {
  it('renders nothing when every file was scanned', () => {
    const { container } = render(<NotScannedNote files={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it.each([
    [filesOf('binary'), 'Not scanned: 1 file (1 binary)'],
    [filesOf('not-js-ts', 'not-js-ts'), 'Not scanned: 2 files (2 not JS or TS)'],
    [
      filesOf('no-patch', 'not-js-ts', 'no-patch'),
      'Not scanned: 3 files (2 no diff, 1 not JS or TS)',
    ],
  ])('says %#: "%s"', (files, text) => {
    render(<NotScannedNote files={files} />)

    expect(screen.getByText(text, { exact: true })).toBeInTheDocument()
  })
})

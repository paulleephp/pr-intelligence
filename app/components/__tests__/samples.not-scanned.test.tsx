/**
 * The landing samples' Not scanned line (S7-T32): each findings sample lists its 2 files that
 * aren't JS or TS (a migration and package.json) under Files by severity, as a result does. They
 * sit in no bar, so the bars plus these give the sample's changed files: 8 and 9.
 */
import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { SampleWithFindings, SeverityCountMap } from '@/types/ui/report'
import { SampleCarousel } from '../landing/SampleCarousel'
import { SAMPLES } from '../landing/samples'

const withFindings = SAMPLES.filter((s): s is SampleWithFindings => s.kind === 'findings')
const sum = (counts: SeverityCountMap) =>
  Object.values(counts).reduce((total: number, n) => total + (n ?? 0), 0)
const cards = () =>
  [...(document.querySelector('ul.sample-list') as HTMLUListElement).children] as HTMLElement[]

describe('sample data', () => {
  it.each([
    ['Add password reset by email', 8],
    ['Add checkout payments', 9],
  ])('%s: 2 files not scanned, %i changed files in all', (title, changed) => {
    const sample = withFindings.find((s) => s.title === title) as SampleWithFindings

    expect(sample.unscanned.map(({ reason }) => reason)).toEqual(['not-js-ts', 'not-js-ts'])
    expect(sample.unscanned.map(({ filename }) => filename)).toEqual([
      expect.stringMatching(/^db\/migrations\/.+\.sql$/),
      'package.json',
    ])
    expect(sum(sample.filesBySeverity) + sample.unscanned.length).toBe(changed)
  })

  it('gives the no-findings sample no unscanned files', () => {
    const none = SAMPLES.find((s) => s.kind === 'no-findings')

    expect(none).not.toHaveProperty('unscanned')
  })
})

describe('sample cards', () => {
  it('shows the line under Files by severity on both findings samples', () => {
    render(<SampleCarousel />)
    const [high, critical] = cards()

    for (const card of [high, critical]) {
      const note = within(card).getByText('Not scanned: 2 files (2 not JS or TS)', { exact: true })
      const chart = within(card).getByText('Files by severity').parentElement as HTMLElement
      expect(chart).toContainElement(note)
    }
  })

  it('shows no line on the no-findings sample', () => {
    render(<SampleCarousel />)
    const none = cards()[2]

    expect(within(none).queryByText(/^Not scanned:/)).toBeNull()
  })
})

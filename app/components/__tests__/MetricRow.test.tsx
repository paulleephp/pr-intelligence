/**
 * app/components/blast-radius/MetricRow.tsx: one metric of the Blast radius details. With `wide`
 * and a level (Largest file, #178), the value moves to its own full-width line under the label and
 * badge from 1024 to 1279 px, where the details are a narrow third. jsdom has no layout, so these
 * check the classes; the look at each width is the user's manual check.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BlastRadiusLevel } from '@/lib/types/diff/blast-radius'
import { MetricRow } from '../blast-radius/MetricRow'
import { renderDetails, row } from './blast-radius-utils'

const STACK_PREFIX = 'lg:max-xl:'

const renderRow = (wide: boolean, level?: BlastRadiusLevel) =>
  render(
    <dl>
      <MetricRow label="Largest file" level={level} wide={wide}>
        <p>src/catalog/shelves.ts</p>
      </MetricRow>
    </dl>,
  )

const parts = () => {
  const dt = screen.getByText('Largest file', { selector: 'dt' })
  const value = screen.getByText('src/catalog/shelves.ts').parentElement as HTMLElement
  return { dt, dd: dt.nextElementSibling as HTMLElement, value }
}

/** Every class in the row that only applies from 1024 to 1279 px. */
const stackClasses = (el: Element) =>
  [el, ...el.querySelectorAll('*')].flatMap((node) =>
    [...node.classList].filter((name) => name.startsWith(STACK_PREFIX)),
  )

describe('MetricRow', () => {
  it('with wide and a level, puts the value on its own full-width line from 1024 to 1279 px', () => {
    renderRow(true, 'moderate')
    const { dt, dd, value } = parts()

    expect(dt).toHaveClass('lg:max-xl:col-start-1', 'lg:max-xl:row-start-1')
    expect(dd).toHaveClass('lg:max-xl:col-span-2', 'lg:max-xl:col-start-1', 'lg:max-xl:row-start-1')
    expect(value).toHaveClass('lg:max-xl:order-last', 'lg:max-xl:basis-full')
    expect(value.parentElement).toHaveClass('lg:max-xl:flex-wrap', 'lg:max-xl:justify-end')
  })

  it('keeps the badge after the value in the markup, so it reads label, value, level', () => {
    renderRow(true, 'wide')
    const { value } = parts()

    expect(value.nextElementSibling).toHaveTextContent('Wide')
  })

  it.each<[string, boolean, BlastRadiusLevel | undefined]>([
    ['wide with no level (no JS/TS lines)', true, undefined],
    ['not wide, with a level', false, 'contained'],
    ['not wide, with no level', false, undefined],
  ])('keeps the two-column layout at every width when %s', (_, wide, level) => {
    const { container } = renderRow(wide, level)

    expect(stackClasses(container)).toEqual([])
  })
})

describe('BlastRadiusDetails rows', () => {
  it('stacks only the Largest file row from 1024 to 1279 px', () => {
    const { container } = renderDetails()

    const stacked = [...container.querySelectorAll('dt')]
      .filter((dt) => stackClasses(dt.parentElement as Element).length > 0)
      .map((dt) => dt.textContent)
    expect(stacked).toEqual(['Largest file'])
  })

  it('with no JS/TS lines, leaves the Largest file row unstacked', () => {
    renderDetails({ largestFile: null })

    const dt = screen.getByText('Largest file', { selector: 'dt' })
    expect(stackClasses(dt.parentElement as Element)).toEqual([])
    expect(row('Largest file').getByText('No JS/TS lines to count')).toBeInTheDocument()
  })
})

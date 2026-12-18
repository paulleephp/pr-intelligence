/**
 * app/components/blast-radius/MetricRow.tsx: one metric of the Blast radius details. With `wide`
 * and a level (Largest file), the value moves to its own full-width line under the label and badge
 * where the value column is narrow: 640 px and below (#183) and 1024 to 1279 px (#178). happy-dom
 * has no layout, so these check the classes; the look at each width is the user's manual check.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BlastRadiusLevel } from '@/lib/types/diff/blast-radius'
import { MetricRow } from '../blast-radius/MetricRow'
import { renderDetails, row } from './blast-radius-utils'

// The two ranges where a wide row stacks: 640 px and below, and 1024 to 1279 px.
const STACK_PREFIXES = ['max-[641px]:', 'lg:max-xl:']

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

/** Every class in the row that only applies where a wide row stacks. */
const stackClasses = (el: Element) =>
  [el, ...el.querySelectorAll('*')].flatMap((node) =>
    [...node.classList].filter((name) => STACK_PREFIXES.some((p) => name.startsWith(p))),
  )

const prefixed = (prefix: string, names: string[]): string[] => names.map((n) => `${prefix}${n}`)

describe('MetricRow', () => {
  it.each([
    ['at 640 px and below', 'max-[641px]:'],
    ['from 1024 to 1279 px', 'lg:max-xl:'],
  ])('with wide and a level, puts the value on its own full-width line %s', (_, prefix) => {
    renderRow(true, 'moderate')
    const { dt, dd, value } = parts()

    expect(dt).toHaveClass(...prefixed(prefix, ['col-start-1', 'row-start-1']))
    expect(dd).toHaveClass(...prefixed(prefix, ['col-span-2', 'col-start-1', 'row-start-1']))
    expect(value).toHaveClass(...prefixed(prefix, ['order-last', 'basis-full']))
    expect(value.parentElement).toHaveClass(...prefixed(prefix, ['flex-wrap', 'justify-end']))
  })

  it('stacks in no other range: 641 to 1023 px and from 1280 px keep two columns', () => {
    const { container } = renderRow(true, 'moderate')
    const prefixes = new Set(stackClasses(container).map((name) => name.split(':')[0]))

    expect([...prefixes].sort()).toEqual(['lg', 'max-[641px]'])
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
  it('stacks only the Largest file row', () => {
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

/**
 * S7.4-T1 (D30): from 1024 px Files by type ends the column that is shorter without it, a tie
 * going right. shorterColumn is the choice; useShorterColumn measures, with happy-dom's layout
 * stubbed: each card's bottom comes from its data-bottom, and every column's top is 0.
 * Where the copies go in the results: PRResults.layout.test.tsx.
 */
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOVING_CARD_ATTR, shorterColumn, useShorterColumn } from '../_lib/use-shorter-column'

const MOVING_CARD = { [MOVING_CARD_ATTR]: '' }

/** Each card's bottom in px; `moving` adds the moving card at the column's end, much taller. */
interface ColumnCards {
  bottoms: number[]
  moving?: boolean
}

const TALL_MOVING_CARD = 5000

function Grid({ left, right }: { left: ColumnCards; right: ColumnCards }) {
  const { column, leftRef, rightRef } = useShorterColumn()
  const cards = ({ bottoms, moving }: ColumnCards) => (
    <>
      {bottoms.map((bottom) => (
        <div key={bottom} data-bottom={bottom} />
      ))}
      {moving && <div data-bottom={TALL_MOVING_CARD} {...MOVING_CARD} />}
    </>
  )
  return (
    <>
      <output>{column}</output>
      <div ref={leftRef}>{cards(left)}</div>
      <div ref={rightRef}>{cards(right)}</div>
    </>
  )
}

const chosen = () => screen.getByRole('status').textContent

let twoColumns = true
let resized: (() => void)[] = []

beforeEach(() => {
  twoColumns = true
  resized = []
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return { top: 0, bottom: Number(this.getAttribute('data-bottom') ?? 0) } as DOMRect
  })
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: twoColumns, media: query }) as MediaQueryList,
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized.push(callback)
      }
      observe() {}
      disconnect() {}
    },
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('shorterColumn', () => {
  it('picks the left column when it is shorter', () => {
    expect(shorterColumn(300, 400)).toBe('left')
  })

  it('picks the right column when it is shorter', () => {
    expect(shorterColumn(400, 300)).toBe('right')
  })

  it('picks the right column on a tie', () => {
    expect(shorterColumn(300, 300)).toBe('right')
  })
})

describe('useShorterColumn', () => {
  it('picks the column that ends higher, measured before the first paint', () => {
    render(<Grid left={{ bottoms: [100, 300] }} right={{ bottoms: [200, 400] }} />)

    expect(chosen()).toBe('left')
  })

  // Measuring to the last other card: moving the card can't change the next measurement.
  it('leaves the moving card out of the measuring', () => {
    render(<Grid left={{ bottoms: [300], moving: true }} right={{ bottoms: [400] }} />)

    expect(chosen()).toBe('left')
  })

  // Unrounded, the left one would be shorter.
  it('rounds the heights, so both rounding to the same pixel is a tie', () => {
    render(<Grid left={{ bottoms: [299.6] }} right={{ bottoms: [300.4] }} />)

    expect(chosen()).toBe('right')
  })

  it('keeps the right column below 1024 px, without measuring', () => {
    twoColumns = false
    render(<Grid left={{ bottoms: [100] }} right={{ bottoms: [400] }} />)

    expect(chosen()).toBe('right')
  })

  it('measures again when a column changes size', () => {
    render(<Grid left={{ bottoms: [400] }} right={{ bottoms: [300] }} />)
    expect(chosen()).toBe('right')
    expect(resized).toHaveLength(1)

    // A card on the right grows (e.g. fonts loading); the observer reports it.
    const rightCard = document.querySelector('[data-bottom="300"]') as HTMLElement
    rightCard.setAttribute('data-bottom', '500')
    act(() => resized[0]())

    expect(chosen()).toBe('left')
  })
})

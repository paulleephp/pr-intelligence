import { useLayoutEffect, useRef, useState } from 'react'
import type { ResultsColumn, ShorterColumnState } from '@/types/ui/components'

// The results grid has two columns from Tailwind's lg (RESULTS_GRID): 64rem, 1024 px at the
// default font size. In rem, so it matches the grid whatever the browser's font size.
const TWO_COLUMNS_QUERY = '(min-width: 64rem)'

/** Marks each copy of the card that moves (Files by type), so the measuring skips it. */
export const MOVING_CARD_ATTR = 'data-moving-card'

/** The choice: two column heights in (whole px), a column out. A tie goes right. */
export function shorterColumn(left: number, right: number): ResultsColumn {
  return left < right ? 'left' : 'right'
}

/**
 * A column's height down to its last card other than the moving one, rounded (D30). Moving
 * the card doesn't change it, so placing the card can't start another move.
 */
function heightWithoutMovingCard(column: HTMLElement): number {
  const cards = [...column.children].filter((card) => !card.hasAttribute(MOVING_CARD_ATTR))
  const last = cards.at(-1)
  if (!last) return 0
  return Math.round(last.getBoundingClientRect().bottom - column.getBoundingClientRect().top)
}

/**
 * S7.4-T1 (D30): from 1024 px, which column the moving card goes at the end of: the one that
 * is shorter without it. Decided before the first paint and again whenever a column changes
 * size (fonts loading, the window crossing 1024 px, a card growing). Below 1024 px the
 * columns are `display: contents` and the choice is kept but has no effect. Right until
 * measured.
 */
export function useShorterColumn(): ShorterColumnState {
  const leftRef = useRef<HTMLDivElement>(null)
  const rightRef = useRef<HTMLDivElement>(null)
  const [column, setColumn] = useState<ResultsColumn>('right')

  useLayoutEffect(() => {
    const left = leftRef.current
    const right = rightRef.current
    if (!left || !right) return

    // Setting the same column again doesn't re-render, so a settled grid stays put.
    const place = () => {
      if (!window.matchMedia(TWO_COLUMNS_QUERY).matches) return
      setColumn(shorterColumn(heightWithoutMovingCard(left), heightWithoutMovingCard(right)))
    }

    place()
    // Crossing 1024 px resizes the columns too (`contents` to flex), so no media listener.
    const observer = new ResizeObserver(place)
    observer.observe(left)
    observer.observe(right)
    return () => observer.disconnect()
  }, [])

  return { column, leftRef, rightRef }
}

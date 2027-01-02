import type { ReviewSizeBand } from '@/lib/types/diff/review-size'
import { formatCount, pluralize } from './format'

// Review size: the PR's counted JS/TS lines, a summary tile of its own and not a risk. The largest
// file in Blast radius counts the same lines.

/** Shown in place of a count when no JS/TS lines were counted. */
export const NO_COUNTED_LINES_LABEL = 'No JS/TS lines to count'

/** The band's name on the tile's neutral badge. */
export const REVIEW_SIZE_BAND_LABELS: Record<ReviewSizeBand, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  'very-large': 'Very large',
}

/** "1,284 JS/TS lines, not counting tests, fixtures, config or generated files". */
export const describeReviewSizeLines = (lines: number): string => {
  const counted = `${formatCount(lines)} JS/TS ${lines === 1 ? 'line' : 'lines'}`

  return `${counted}, not counting tests, fixtures, config or generated files`
}

/** "142 lines, not counting tests, config or formatting". */
export const describeLargestFileLines = (lines: number): string =>
  `${pluralize(lines, 'line')}, not counting tests, config or formatting`

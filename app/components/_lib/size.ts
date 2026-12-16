import { pluralize } from './format'

// D20 (#162): review size (R008), the first finding for the whole PR, and the largest file
// in Blast radius. Both count the same JS/TS lines (S7-T26).
export const REVIEW_SIZE_RULE_ID = 'R008'

/** In place of a count: R008 isn't tied to a file. */
export const WHOLE_PR_LABEL = 'Whole PR'

export const REVIEW_SIZE_WHY =
  'Reviewers catch fewer bugs past 200 changed lines. Counts JS/TS lines, not tests, config, fixtures, mocks, locales, stories or formatting.'

export const NO_LARGEST_FILE_LABEL = 'No JS/TS lines to count'

/** "Review size: 391 lines to review". */
export const describeReviewSize = (lines: number): string =>
  `Review size: ${pluralize(lines, 'line')} to review`

/** "142 lines, not counting tests, config or formatting". */
export const describeLargestFileLines = (lines: number): string =>
  `${pluralize(lines, 'line')}, not counting tests, config or formatting`

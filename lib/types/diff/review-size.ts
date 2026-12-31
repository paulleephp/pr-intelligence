export const REVIEW_SIZE_BAND_NAMES = ['small', 'medium', 'large', 'very-large'] as const

export type ReviewSizeBand = (typeof REVIEW_SIZE_BAND_NAMES)[number]

// Review size: the counted JS/TS lines of the whole PR (S7-T26), shown on its own, not as a risk
// (S8-C19). `band` is null with no lines to count.
export interface ReviewSize {
  lines: number
  band: ReviewSizeBand | null
}

// Counted lines per JS/TS file, after the review-size exclusions.
export type ReviewLines = Map<string, number>

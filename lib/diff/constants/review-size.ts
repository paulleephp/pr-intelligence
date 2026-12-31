import type { ReviewSizeBand } from '@/lib/types/diff/review-size'

// Review size bands (S8-C19; thresholds the user's, 2026-12-12; names the user's, 2026-12-30):
// 1–99 lines small, 100–199 medium, 200–400 large, over 400 very large. 0 counted lines has no
// band. Each entry is the lowest line count of its band, largest band first. Size isn't a risk:
// it isn't a finding and doesn't change the overall severity.
export const REVIEW_SIZE_BANDS: readonly { from: number; band: ReviewSizeBand }[] = [
  { from: 401, band: 'very-large' },
  { from: 200, band: 'large' },
  { from: 100, band: 'medium' },
  { from: 1, band: 'small' },
]

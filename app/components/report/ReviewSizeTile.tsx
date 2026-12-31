import type { ReviewSizeTileProps } from '@/types/ui/components'
import { LEVEL_BADGE_STYLE } from '../_lib/blast-radius'
import {
  describeReviewSizeLines,
  NO_COUNTED_LINES_LABEL,
  REVIEW_SIZE_BAND_LABELS,
} from '../_lib/size'
import { PILL } from '../_lib/surfaces'
import { StatTile } from './StatTile'

/**
 * Review size (S8-C19, D35): its band on the neutral badge, like Blast radius, since size isn't
 * a risk. With no JS/TS lines counted there's no band, only "0".
 */
export function ReviewSizeTile({ reviewSize, className }: ReviewSizeTileProps) {
  const { lines, band } = reviewSize
  if (!band) {
    return (
      <StatTile label="Review size" value={0} hint={NO_COUNTED_LINES_LABEL} className={className} />
    )
  }

  return (
    <StatTile
      label="Review size"
      value={
        <span className={`${PILL} ${LEVEL_BADGE_STYLE}`}>{REVIEW_SIZE_BAND_LABELS[band]}</span>
      }
      hint={describeReviewSizeLines(lines)}
      className={className}
    />
  )
}

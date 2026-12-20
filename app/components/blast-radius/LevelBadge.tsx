import type { LevelBadgeProps } from '@/types/ui/components'
import { BLAST_RADIUS_LEVEL_LABELS, LEVEL_BADGE_STYLE } from '../_lib/blast-radius'
import { PILL } from '../_lib/surfaces'

export function LevelBadge({ level }: LevelBadgeProps) {
  return <span className={`${PILL} ${LEVEL_BADGE_STYLE}`}>{BLAST_RADIUS_LEVEL_LABELS[level]}</span>
}

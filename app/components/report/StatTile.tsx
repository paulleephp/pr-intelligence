import type { StatTileProps } from '@/types/ui/components'
import { cn } from '../_lib/cn'
import { INSET, LABEL } from '../_lib/surfaces'

// Inline: on phones, label and value share a line, so the tile is shorter (D9).
const INLINE_TILE = 'flex items-center justify-between px-4 py-2 min-[641px]:block min-[641px]:p-4'
const INLINE_VALUE = 'text-lg min-[641px]:mt-1 min-[641px]:text-2xl'

export function StatTile({
  label,
  value,
  tone = 'text-primary',
  hint,
  inline,
  className,
}: StatTileProps) {
  return (
    <div className={cn(inline ? INLINE_TILE : 'p-4', INSET, className)}>
      <p className={LABEL}>{label}</p>
      <p
        className={`font-bold leading-[normal] tabular-nums ${inline ? INLINE_VALUE : 'mt-1 text-2xl'} ${tone}`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-faint text-xs">{hint}</p>}
    </div>
  )
}

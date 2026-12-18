import type { StartCutPathProps } from '@/types/ui/components'
import { cn } from '../_lib/cn'
import { BreakablePath } from './BreakablePath'

// Cut from the start when a path doesn't fit, so the file name shows: "…auth/session.ts"
// (user, 2026-12-18). An rtl box puts the ellipsis on the left; the ltr <bdi> keeps the
// path itself in reading order. text-left keeps a short path on the left.
const START_CUT = '[direction:rtl] truncate text-left'
// Above 640 px only: on phones the full path wraps after a "/" (Changed files, #178).
const START_CUT_ABOVE_PHONE =
  '[overflow-wrap:anywhere] min-[641px]:truncate min-[641px]:text-left min-[641px]:[direction:rtl]'

export function StartCutPath({ path, wrapOnPhone = false, className }: StartCutPathProps) {
  return (
    <span className={cn(wrapOnPhone ? START_CUT_ABOVE_PHONE : START_CUT, className)} title={path}>
      <bdi dir="ltr">
        <BreakablePath filename={path} />
      </bdi>
    </span>
  )
}

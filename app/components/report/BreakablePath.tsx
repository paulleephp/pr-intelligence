import { Fragment } from 'react'
import type { BreakablePathProps } from '@/types/ui/components'

/**
 * A path that may break after each "/" (Changed files' phone list, Files to look at).
 * overflow-wrap alone can't break between "/" and a digit, so the browser would break at the
 * first slash instead ("db/ | migrations/002_x.sql").
 */
export function BreakablePath({ filename }: BreakablePathProps) {
  // The position right after each `/`, so the split keeps the `/` on the part before it.
  //   Matches: `.github/workflows/ci.yml` (2 positions)  (ChangedFilesTable.list.test.tsx)
  //   Doesn't match: `README.md` (no test)
  const parts = filename.split(/(?<=\/)/)
  let prefix = ''
  return parts.map((part, i) => {
    prefix += part
    return (
      <Fragment key={prefix}>
        {part}
        {i < parts.length - 1 && <wbr />}
      </Fragment>
    )
  })
}

import { useId } from 'react'
import type { FilesPagerProps } from '@/types/ui/changed-files'
import { cn } from '../_lib/cn'
import { SECONDARY, SECONDARY_DISABLED } from '../_lib/surfaces'

interface PagerButtonProps {
  label: string
  /** First page for Previous, last page for Next. */
  atEnd: boolean
  pageOfId: string
  onPress: () => void
}

// At either end the button stays in the tab order, aria-disabled and described by
// "Page n of m", and does nothing. On phones the two buttons share the width.
function PagerButton({ label, atEnd, pageOfId, onPress }: PagerButtonProps) {
  return (
    <button
      type="button"
      aria-disabled={atEnd ? 'true' : undefined}
      aria-describedby={atEnd ? pageOfId : undefined}
      onClick={atEnd ? undefined : onPress}
      className={cn(SECONDARY, 'max-[640px]:flex-[1_1_0]', atEnd && SECONDARY_DISABLED)}
    >
      {label}
    </button>
  )
}

/** Previous, "Page n of m", Next: no page numbers, since the search finds a file faster. */
export function FilesPager({ page, pageCount, onPageChange }: FilesPagerProps) {
  const pageOfId = useId()

  return (
    <nav
      aria-label="Changed files pages"
      className="mt-4 flex items-center justify-between gap-3 border-border border-t pt-3"
    >
      <PagerButton
        label="Previous"
        atEnd={page === 1}
        pageOfId={pageOfId}
        onPress={() => onPageChange(page - 1)}
      />
      <p id={pageOfId} className="text-secondary text-sm">
        Page {page} of {pageCount}
      </p>
      <PagerButton
        label="Next"
        atEnd={page === pageCount}
        pageOfId={pageOfId}
        onPress={() => onPageChange(page + 1)}
      />
    </nav>
  )
}

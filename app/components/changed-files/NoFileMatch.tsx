import type { NoFileMatchProps } from '@/types/ui/changed-files'
import { cn } from '../_lib/cn'
import { INSET } from '../_lib/surfaces'
import { SECONDARY } from '../llm/styles'

/** In place of the list and the pager when the search matches no file. */
export function NoFileMatch({ listId, onClear }: NoFileMatchProps) {
  return (
    <div id={listId} className={cn('grid justify-items-center gap-2 px-4 py-6 text-center', INSET)}>
      <p className="max-w-[48ch] text-secondary">
        The search looks for that text anywhere in a file’s path, in any case. Check the spelling,
        or try a shorter part of the path.
      </p>
      <button type="button" onClick={onClear} className={SECONDARY}>
        Clear search
      </button>
    </div>
  )
}

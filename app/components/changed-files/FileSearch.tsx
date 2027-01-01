import { type KeyboardEvent, useId } from 'react'
import type { FileSearchProps } from '@/types/ui/changed-files'
import { cn } from '../_lib/cn'

// The search and the "Showing" line share a row, the line at its foot; on phones the search
// is full width with the line under it.
const TOOLS =
  'mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 max-[640px]:flex-col max-[640px]:items-stretch'

const FIELD = 'grid w-[min(100%,24rem)] gap-1.5 max-[640px]:w-full'

// 1rem, so phones don't zoom in on focus; room on the right for Clear. The browser's own
// cross is hidden, so Clear looks the same everywhere.
const INPUT = cn(
  'w-full rounded-control border-2 border-input-border bg-card py-2 pr-[72px] pl-3 text-base text-primary placeholder-placeholder',
  '[&::-webkit-search-cancel-button]:appearance-none',
  'focus:border-focus focus:outline-3 focus:outline-focus focus:outline-offset-1',
)

const CLEAR =
  'absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded-control px-2 py-1 font-medium text-secondary text-sm underline underline-offset-2 hover:text-cta'

const SHOWING = 'mb-2 text-secondary text-sm max-[640px]:mb-0'

/** "Find a file": filters as you type; Esc or Clear empties it. */
export function FileSearch({
  query,
  onQueryChange,
  onClear,
  showing,
  listId,
  inputRef,
}: FileSearchProps) {
  const inputId = useId()

  // With text in the box, Esc clears it and goes no further; an empty box lets Esc through.
  const clearOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape' || query === '') return

    event.preventDefault()
    onQueryChange('')
  }

  return (
    <div className={TOOLS}>
      <div className={FIELD}>
        <label htmlFor={inputId} className="font-medium text-sm">
          Find a file
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={clearOnEscape}
            placeholder="Part of the path, like auth/session"
            autoComplete="off"
            spellCheck={false}
            aria-controls={listId}
            className={INPUT}
          />
          {query !== '' && (
            <button type="button" onClick={onClear} className={CLEAR}>
              Clear<span className="sr-only"> search</span>
            </button>
          )}
        </div>
      </div>
      <p role="status" className={SHOWING}>
        {showing}
      </p>
    </div>
  )
}

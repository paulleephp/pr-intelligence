import type { CheckKeyProps } from '@/types/ui/components'
import type { CheckKind } from '@/types/ui/report'
import { cn } from '../_lib/cn'
import { CHECK_KINDS } from './check-kinds'

// D29 (design/many-findings.html): one sentence before the file blocks says the rows are the
// PR's changes, not ours, and explains only the signs this rule shows. Each sign sits on its
// row's tint, so the sentence reads as the rows' key. Signs go −, +, ! as in the design.
const SENTENCE_ORDER: readonly CheckKind[] = ['removed', 'changed', 'opened']

export function CheckKey({ kinds, linked }: CheckKeyProps) {
  const shown = SENTENCE_ORDER.filter((kind) => kinds.has(kind))
  return (
    <p className="px-3 pt-2.5 text-secondary text-xs leading-normal">
      Changes this PR makes to authorization:{' '}
      {shown.map((kind, index) => (
        <span key={kind}>
          {index > 0 && ', '}
          <span
            aria-hidden="true"
            className={cn(
              'inline-block min-w-[1.25em] rounded-[3px] text-center font-mono font-semibold',
              CHECK_KINDS[kind].row,
              CHECK_KINDS[kind].sign,
            )}
          >
            {CHECK_KINDS[kind].mark}
          </span>{' '}
          {CHECK_KINDS[kind].meaning}
        </span>
      ))}
      .{linked && ' Each file name opens its diff on GitHub.'}
    </p>
  )
}

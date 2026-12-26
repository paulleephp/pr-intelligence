import type { CheckKind } from '@/types/ui/report'

// Rows read like a GitHub diff (STYLEGUIDE "Diff rows"): red "−" for a removed line, green "+"
// for a changed check's new line. A route made public is neither, so it gets an amber "!".
// D29: each row and the sentence above the files name the PR as the one making the change.
export const CHECK_KINDS: Record<
  CheckKind,
  {
    mark: string
    /** Screen reader text before the row's code. */
    label: string
    /** What the sign means, in the sentence above the files. */
    meaning: string
    row: string
    sign: string
  }
> = {
  removed: {
    mark: '−',
    label: 'This PR removes: ',
    meaning: 'a check it removes',
    row: 'bg-diff-removed-bg',
    sign: 'text-status-removed',
  },
  opened: {
    mark: '!',
    label: 'This PR adds, making the route public: ',
    meaning: 'a decorator it adds that makes a route public',
    row: 'bg-diff-warning-bg',
    sign: 'text-diff-warning',
  },
  changed: {
    mark: '+',
    label: 'This PR changes it to: ',
    meaning: 'a check it changes',
    row: 'bg-diff-added-bg',
    sign: 'text-status-added',
  },
}

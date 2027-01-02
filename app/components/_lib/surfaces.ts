// Class lists several sections share (design/css/components.css: .card, .card-title, .label,
// .inset, .count). Phone styles come first; 641 px and up is the desktop layout.
export const CARD = 'rounded-card border border-border bg-card p-4 min-[641px]:p-6'

export const CARD_TITLE = 'mb-4 font-display font-semibold text-[1.3rem] leading-[normal]'

export const LABEL = 'text-faint text-xs uppercase tracking-[0.06em]'

export const INSET = 'rounded-inset border border-border bg-inset'

// A neutral pill: the Blast radius level badges and the Files to look at kinds (D19).
export const PILL =
  'inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-px font-medium text-xs'

// A small mono tag: a module in Blast radius, a topic in Project info
// (design/css/components.css .chip).
export const CHIP =
  'rounded border border-border px-1.5 py-px font-mono text-secondary text-xs leading-[normal]'

export const COUNT = 'shrink-0 rounded-full bg-page px-2 py-px font-semibold text-xs tabular-nums'

// A row of the blast radius card: label, then value and level badge.
export const METRIC_ROW =
  'grid grid-cols-[4.25rem_minmax(0,1fr)] gap-2 px-3 py-2.5 min-[641px]:grid-cols-[5.5rem_minmax(0,1fr)] min-[641px]:gap-3'

// A row of "Files by type" (D11): label, number of files, lines. The fixed last column
// keeps the numbers in line across rows and fits six-digit counts. Striped like the phone
// file list, so a label and its numbers read as one row (user, #115).
export const FILE_TYPE_ROW =
  'grid grid-cols-[minmax(0,1fr)_2.5rem_7.5rem] items-center gap-3 px-2 py-2.5 text-secondary odd:bg-inset'

// Page content: 1280 px at most, clear of the paper's feed holes (--strip, globals.css).
export const PAGE_WRAP =
  'mx-auto w-full max-w-[calc(80rem+2*var(--strip))] px-4 min-[641px]:px-[calc(var(--strip)+1.5rem)]'

// D22: the results grid. From 1024 px two independent columns, each stacking its cards with
// no gaps (design/css/analysis.css .sections, .col). Below 1024 px the columns are
// `display: contents`, so the cards form one column in DOM order (D16) with no reordering.
export const RESULTS_GRID = 'grid grid-cols-1 items-start gap-8 lg:grid-cols-2'

export const RESULTS_COLUMN = 'contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8'

// S7.2-T8: a card shown in one place below 1024 px and in another from 1024 px. Each copy
// is `display: none` at the other width, so screen readers and Tab follow the screen.
export const RESULTS_CELL_BELOW_LG = 'min-w-0 lg:hidden'

export const RESULTS_CELL_FROM_LG = 'hidden min-w-0 lg:block'

// .btn-secondary: the outlined button, for actions that shouldn't compete with a filled one.
export const SECONDARY =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-control border-2 border-input-border bg-card px-4 py-1.5 font-medium text-base leading-[normal] transition-colors hover:border-cta hover:text-cta'

// .btn-secondary[aria-disabled="true"]: still in the tab order; joined after SECONDARY with cn().
export const SECONDARY_DISABLED =
  'cursor-not-allowed border-border text-faint hover:border-border hover:text-faint'

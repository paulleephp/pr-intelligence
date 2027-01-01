// Class lists of the "Ask Claude" section (design/css/ai.css, design/css/ask-dialog.css).

export const AI_HEADING = 'font-display font-semibold text-[1.3rem] leading-[normal]'

export const AI_NOTE = 'max-w-[70ch] text-secondary'

export const SMALL_TEXT = 'text-[0.8125rem]'

// .hint-row: a quiet line beside the button, with room for an icon.
export const HINT_ROW = `flex gap-2 text-secondary ${SMALL_TEXT}`

// .cta: the filled button, "Ask Claude" and "Open Claude".
export const CTA =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-control bg-cta px-4 py-2.5 font-medium text-base text-cta-text leading-[normal] no-underline transition-colors hover:bg-cta-hover'

// .cta[aria-disabled="true"] (S8-C31): the colours of .btn:disabled, with no hover change.
// Joined after CTA with cn(), so these replace its colours, hover and cursor.
export const CTA_DISABLED = 'cursor-not-allowed bg-border text-secondary hover:bg-border'

// .btn-secondary: outlined, below "Ask Claude" so it doesn't compete with it (D18).
export const SECONDARY =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-control border-2 border-input-border bg-card px-4 py-1.5 font-medium text-base leading-[normal] transition-colors hover:border-cta hover:text-cta'

// .btn-secondary.is-done: "Copied". The label changes too, so it never relies on colour.
export const SECONDARY_DONE = 'border-cta text-cta'

// .btn-secondary[aria-disabled="true"] (S8-C31), joined after SECONDARY with cn().
export const SECONDARY_DISABLED =
  'cursor-not-allowed border-border text-faint hover:border-border hover:text-faint'

// .ai-grid: the list or callout, and the panel beside it from lg up.
export const AI_GRID = 'grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'

// S8-C33: from lg up, the panel in the right column and the lists in the left one, both on the
// first row; grid placement, so the DOM keeps the panel first.
export const AI_PANEL_CELL = 'lg:col-start-2 lg:row-start-1'

export const AI_LISTS_CELL = 'grid gap-6 lg:col-start-1 lg:row-start-1'

// .ico: a letter in a ring, for the state callouts and the "Copied" tick.
export const RING_ICON =
  'inline-grid size-5 flex-none place-items-center rounded-full border-[1.5px] border-current font-bold text-[0.6875rem] leading-none'

export const SMALL_RING_ICON =
  'inline-grid size-4 flex-none place-items-center rounded-full border-[1.5px] border-current font-bold text-[0.625rem] leading-none'

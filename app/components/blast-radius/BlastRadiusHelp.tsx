import type { HelpProps } from '@/types/ui/components'
import { BLAST_RADIUS_HELP_LABEL, BLAST_RADIUS_HELP_TEXT } from '../_lib/blast-radius'
import { HelpIcon } from '../icons'

// D15: a 24 px target around a 16 px icon, outside the heading so its name stays
// "Blast radius". The negative margin keeps the row as tall as the text beside it.
export function BlastRadiusHelpButton({ help }: HelpProps) {
  return (
    <button
      type="button"
      aria-label={BLAST_RADIUS_HELP_LABEL}
      aria-expanded={help.open}
      aria-controls={help.popupId}
      aria-describedby={help.popupId}
      className="-my-1 inline-grid size-6 flex-none cursor-pointer place-items-center rounded-full text-secondary hover:bg-page aria-expanded:bg-page"
      {...help.buttonProps}
    >
      <HelpIcon className="size-4" />
    </button>
  )
}

// D15: hangs from the heading row or the summary's tile row (its parent is `relative`),
// up to 24rem and never wider than that row, so it stays in the card at 375 px. No arrow.
export function BlastRadiusHelpPopup({ help }: HelpProps) {
  return (
    <div
      id={help.popupId}
      hidden={!help.open}
      className="absolute top-[calc(100%+8px)] left-0 z-[5] w-96 max-w-full rounded-card border border-status-border bg-card px-4 py-3 font-normal text-secondary text-sm normal-case tracking-normal shadow-float"
      {...help.popupProps}
    >
      {BLAST_RADIUS_HELP_TEXT}
    </div>
  )
}

// The skeleton keeps the button's place so nothing moves when results arrive.
export function BlastRadiusHelpPlaceholder() {
  return <span aria-hidden="true" className="-my-1 inline-block size-6 flex-none" />
}

import type { AskStatus, ReadyShareButtonsProps, ShareButtonsProps } from '@/types/ui/llm'
import { cn } from '../_lib/cn'
import { SECONDARY, SECONDARY_DISABLED } from '../_lib/surfaces'
import { SECONDARY_DONE, SMALL_RING_ICON, SMALL_TEXT } from './styles'

const SHARE_BOX = `grid gap-2 border-border border-t pt-3 text-secondary ${SMALL_TEXT}`

const SHARE_ROW = 'flex flex-wrap gap-2 *:flex-auto'

// A general review (S8-C18) has no findings to copy (S8-C24).
const copyYourselfLine = (general: boolean): string =>
  general
    ? `Or copy the PR's changes and our instructions yourself.`
    : 'Or copy the findings and our instructions yourself.'

const copiedLine = (status: AskStatus): string =>
  status.kind === 'copied' ? 'Copied. Paste it into a new chat with Claude.' : ''

/**
 * S8-C31: nothing can be sent, so there's no prompt to copy. aria-disabled, not disabled, so Tab
 * still reaches the buttons and the callout they're described by says why; they have no handler.
 */
function DisabledShareButtons({ describedBy }: { describedBy: string }) {
  const className = cn(SECONDARY, SECONDARY_DISABLED)

  return (
    <div className={SHARE_BOX}>
      <div className={SHARE_ROW}>
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={describedBy}
          className={className}
        >
          Copy for Claude
        </button>
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={describedBy}
          className={className}
        >
          Download prompt
        </button>
      </div>
    </div>
  )
}

function ReadyShareButtons({
  status,
  general = false,
  onCopy,
  onDownload,
}: ReadyShareButtonsProps) {
  const copied = status.kind === 'copied'

  return (
    <div className={SHARE_BOX}>
      <p>{copyYourselfLine(general)}</p>
      <div className={SHARE_ROW}>
        <button
          type="button"
          onClick={onCopy}
          className={`${SECONDARY} ${copied ? SECONDARY_DONE : ''}`}
        >
          {copied ? (
            <>
              <span aria-hidden="true" className={SMALL_RING_ICON}>
                ✓
              </span>
              Copied
            </>
          ) : (
            'Copy for Claude'
          )}
        </button>
        <button type="button" onClick={onDownload} className={SECONDARY}>
          Download prompt
        </button>
      </div>
      <p role="status" className="text-primary empty:sr-only">
        {copiedLine(status)}
      </p>
    </div>
  )
}

/** "Copy for Claude" and "Download prompt", below "Ask Claude" so they don't compete with it. */
export function ShareButtons(props: ShareButtonsProps) {
  if ('disabledBy' in props) return <DisabledShareButtons describedBy={props.disabledBy} />

  return <ReadyShareButtons {...props} />
}

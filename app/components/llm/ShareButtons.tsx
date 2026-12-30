import type { AskStatus, ShareButtonsProps } from '@/types/ui/llm'
import { SECONDARY, SECONDARY_DONE, SMALL_RING_ICON, SMALL_TEXT } from './styles'

const copiedLine = (status: AskStatus): string =>
  status.kind === 'copied' ? 'Copied. Paste it into a new chat with Claude.' : ''

/** "Copy for Claude" and "Download JSON" (D25), below "Ask Claude" so they don't compete with it. */
export function ShareButtons({ status, onCopy, onDownload }: ShareButtonsProps) {
  const copied = status.kind === 'copied'

  return (
    <div className={`grid gap-2 border-border border-t pt-3 text-secondary ${SMALL_TEXT}`}>
      <p>Or copy the findings and our instructions yourself.</p>
      <div className="flex flex-wrap gap-2 *:flex-auto">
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
          Download JSON
        </button>
      </div>
      <p role="status" className="text-primary empty:sr-only">
        {copiedLine(status)}
      </p>
    </div>
  )
}

import type { AskPanelProps, AskStatus } from '@/types/ui/ask-claude'
import { buildClaudeUrl } from '../_lib/ask-claude'
import { pluralize } from '../_lib/format'
import { INSET } from '../_lib/surfaces'
import { useAskClaude } from '../_lib/use-ask-claude'
import { MaskIcon } from '../icons/MaskIcon'
import { AskCallout } from './AskCallout'
import { AskDialog } from './AskDialog'
import { CTA, SECONDARY, SECONDARY_DONE, SMALL_RING_ICON, SMALL_TEXT } from './styles'

const HINT_ROW = `flex gap-2 text-secondary ${SMALL_TEXT}`

// What happened after "Open Claude" (ai-states.html). Without the copy, it doesn't say "Copied".
const openedLine = (status: AskStatus, longPrompt: boolean): string => {
  if (status.kind !== 'opened') return ''

  if (longPrompt) {
    return 'Copied. Claude is opening with an empty message: paste the prompt (⌘V or Ctrl+V), check it and press send.'
  }

  if (!status.copied)
    return 'Claude is opening with the prompt ready. Check it there and press send.'

  return 'Copied, and Claude is opening with the prompt ready. Check it there and press send. Nothing opened? Paste it into a new chat with Claude.'
}

const copiedLine = (status: AskStatus): string =>
  status.kind === 'copied' ? 'Copied. Paste it into a new chat with Claude.' : ''

function AskHint({ longPrompt }: { longPrompt: boolean }) {
  return (
    <div className={HINT_ROW}>
      <MaskIcon src="/images/icons/lock.svg" className="mt-0.5 size-3.5 flex-none" />
      {longPrompt ? (
        <span>
          <b className="font-semibold text-primary">This prompt is too long to fill in for you.</b>{' '}
          We copy it, and Claude opens with an empty message: paste it there (⌘V or Ctrl+V), check
          it and press send.
        </span>
      ) : (
        <span>
          Claude opens with the prompt ready. The link carries the prompt to Claude; it's sent as a
          message only when you press send. Claude answers on your own Claude plan. The prompt is
          also copied, in case you need to paste it.
        </span>
      )}
    </div>
  )
}

function AskProblem({ status }: { status: AskStatus }) {
  if (status.kind === 'copy-blocked') {
    return (
      <div role="alert">
        <AskCallout
          warning
          title="Couldn't copy the prompt"
          body="Your browser blocked the clipboard. Use Download JSON below and paste its contents into Claude."
        />
      </div>
    )
  }

  if (status.kind === 'error') {
    return (
      <div role="alert">
        <AskCallout warning title="Couldn't get the prompt" body={status.message} />
      </div>
    )
  }

  return null
}

/** The "Ask Claude" panel (D25, D33): one button, after a confirmation, then copy and download. */
export function AskPanel({ report, sentCount, longPrompt: previewLongPrompt }: AskPanelProps) {
  const ask = useAskClaude(report, previewLongPrompt)
  const { status, prompt, longPrompt } = ask
  const claudeUrl = prompt.kind === 'ready' ? buildClaudeUrl(prompt.prompt) : null
  const opened = openedLine(status, longPrompt)
  const copied = status.kind === 'copied'

  return (
    <div className={`grid gap-3 p-4 ${INSET}`}>
      <p className={`text-secondary ${SMALL_TEXT}`}>
        {pluralize(sentCount, 'finding')}, with our instructions
      </p>
      <button type="button" onClick={ask.openDialog} className={CTA}>
        Ask Claude
      </button>
      {/* Kept in the page while empty: a live region announces only text added later. */}
      <p role="status" className="text-primary empty:sr-only">
        {opened}
      </p>
      {!opened && <AskHint longPrompt={longPrompt} />}
      <p className={`${HINT_ROW} pl-[22px]`}>Use Claude at your own risk.</p>
      <AskProblem status={status} />
      <div className={`grid gap-2 border-border border-t pt-3 text-secondary ${SMALL_TEXT}`}>
        <p>Or copy the findings and our instructions yourself.</p>
        <div className="flex flex-wrap gap-2 *:flex-auto">
          <button
            type="button"
            onClick={ask.copyForClaude}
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
          <button type="button" onClick={ask.downloadJson} className={SECONDARY}>
            Download JSON
          </button>
        </div>
        <p role="status" className="text-primary empty:sr-only">
          {copiedLine(status)}
        </p>
      </div>
      <AskDialog
        open={ask.dialogOpen}
        sentCount={sentCount}
        longPrompt={longPrompt}
        prompt={prompt}
        claudeUrl={claudeUrl}
        onConfirm={ask.confirm}
        onClose={ask.closeDialog}
      />
    </div>
  )
}

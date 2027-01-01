import type { AskPanelProps, ReadyAskPanelProps } from '@/types/ui/llm'
import { cn } from '../_lib/cn'
import { buildPromptUrl } from '../_lib/prompt-link'
import { INSET } from '../_lib/surfaces'
import { useLlmPrompt } from '../_lib/use-llm-prompt'
import { AskDialog } from './AskDialog'
import { AskHint } from './AskHint'
import { AskProblem, OpenedLine } from './AskStatus'
import { ShareButtons } from './ShareButtons'
import { CTA, CTA_DISABLED, HINT_ROW, SMALL_TEXT } from './styles'

const PANEL = `grid gap-3 p-4 ${INSET}`

const OWN_RISK = 'Use Claude at your own risk.'

/**
 * S8-C31: the panel keeps its place where nothing can be sent. The button is described by the
 * state's callout and has no handler, so it fetches nothing; with no hint above it, the
 * own-risk line starts at the panel's edge.
 */
function DisabledAskPanel({ describedBy }: { describedBy: string }) {
  return (
    <div className={PANEL}>
      <button
        type="button"
        aria-disabled="true"
        aria-describedby={describedBy}
        className={cn(CTA, CTA_DISABLED)}
      >
        Ask Claude
      </button>
      <p className={HINT_ROW}>{OWN_RISK}</p>
      <ShareButtons disabledBy={describedBy} />
    </div>
  )
}

function ReadyAskPanel({
  report,
  contents,
  general = false,
  longPrompt: previewLongPrompt,
}: ReadyAskPanelProps) {
  const ask = useLlmPrompt(report, previewLongPrompt)
  const { status, prompt, longPrompt } = ask
  const promptUrl = prompt.kind === 'ready' ? buildPromptUrl(prompt.prompt) : null

  return (
    <div className={PANEL}>
      <p className={`text-secondary first-letter:uppercase ${SMALL_TEXT}`}>
        {contents}, with our instructions
      </p>
      <button type="button" onClick={ask.openDialog} className={CTA}>
        Ask Claude
      </button>
      <OpenedLine status={status} longPrompt={longPrompt} />
      {status.kind !== 'opened' && <AskHint longPrompt={longPrompt} />}
      <p className={`${HINT_ROW} pl-[22px]`}>{OWN_RISK}</p>
      <AskProblem status={status} />
      <ShareButtons
        status={status}
        general={general}
        onCopy={ask.copyPrompt}
        onDownload={ask.downloadPrompt}
      />
      <AskDialog
        open={ask.dialogOpen}
        contents={contents}
        general={general}
        longPrompt={longPrompt}
        prompt={prompt}
        promptUrl={promptUrl}
        onConfirm={ask.confirm}
        onClose={ask.closeDialog}
      />
    </div>
  )
}

/** The "Ask Claude" panel (D25, D33): one button, after a confirmation, then copy and download. */
export function AskPanel(props: AskPanelProps) {
  if ('disabledBy' in props) return <DisabledAskPanel describedBy={props.disabledBy} />

  return <ReadyAskPanel {...props} />
}

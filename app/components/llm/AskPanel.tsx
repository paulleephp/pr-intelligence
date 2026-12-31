import type { AskPanelProps } from '@/types/ui/llm'
import { buildPromptUrl } from '../_lib/prompt-link'
import { INSET } from '../_lib/surfaces'
import { useLlmPrompt } from '../_lib/use-llm-prompt'
import { AskDialog } from './AskDialog'
import { AskHint } from './AskHint'
import { AskProblem, OpenedLine } from './AskStatus'
import { ShareButtons } from './ShareButtons'
import { CTA, HINT_ROW, SMALL_TEXT } from './styles'

/** The "Ask Claude" panel (D25, D33): one button, after a confirmation, then copy and download. */
export function AskPanel({
  report,
  contents,
  general = false,
  longPrompt: previewLongPrompt,
}: AskPanelProps) {
  const ask = useLlmPrompt(report, previewLongPrompt)
  const { status, prompt, longPrompt } = ask
  const promptUrl = prompt.kind === 'ready' ? buildPromptUrl(prompt.prompt) : null

  return (
    <div className={`grid gap-3 p-4 ${INSET}`}>
      <p className={`text-secondary first-letter:uppercase ${SMALL_TEXT}`}>
        {contents}, with our instructions
      </p>
      <button type="button" onClick={ask.openDialog} className={CTA}>
        Ask Claude
      </button>
      <OpenedLine status={status} longPrompt={longPrompt} />
      {status.kind !== 'opened' && <AskHint longPrompt={longPrompt} />}
      <p className={`${HINT_ROW} pl-[22px]`}>Use Claude at your own risk.</p>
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

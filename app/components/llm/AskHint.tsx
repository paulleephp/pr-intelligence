import type { AskHintProps } from '@/types/ui/llm'
import { MaskIcon } from '../icons/MaskIcon'
import { HINT_ROW } from './styles'

/** What "Ask Claude" will do (ai-assessment.html, ai-states.html): fill the prompt in, or paste. */
export function AskHint({ longPrompt }: AskHintProps) {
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

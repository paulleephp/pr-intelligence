import type { AskProblemProps, OpenedLineProps } from '@/types/ui/llm'
import { AskCallout } from './AskCallout'

// What happened after "Open Claude" (ai-states.html). Without the copy, it doesn't say "Copied".
const describeOpened = ({ status, longPrompt }: OpenedLineProps): string => {
  if (status.kind !== 'opened') return ''

  if (longPrompt) {
    return 'Copied. Claude is opening with an empty message: paste the prompt (⌘V or Ctrl+V), check it and press send.'
  }

  if (!status.copied)
    return 'Claude is opening with the prompt ready. Check it there and press send.'

  return 'Copied, and Claude is opening with the prompt ready. Check it there and press send. Nothing opened? Paste it into a new chat with Claude.'
}

/** The line after "Open Claude": announced, and it stays. Empty until then. */
export function OpenedLine(props: OpenedLineProps) {
  return (
    // Kept in the page while empty: a live region announces only text added later.
    <p role="status" className="text-primary empty:sr-only">
      {describeOpened(props)}
    </p>
  )
}

/** A callout when the copy was blocked or the prompt couldn't be fetched. */
export function AskProblem({ status }: AskProblemProps) {
  if (status.kind === 'copy-blocked') {
    return (
      <div role="alert">
        <AskCallout
          warning
          title="Couldn't copy the prompt"
          body="Your browser blocked the clipboard. Use Download prompt below and paste its contents into Claude."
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

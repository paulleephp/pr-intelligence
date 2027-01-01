import { type RefObject, useEffect, useId, useRef } from 'react'
import type { AskDialogProps } from '@/types/ui/llm'
import { MaskIcon } from '../icons/MaskIcon'
import { AI_HEADING, CTA, SECONDARY, SMALL_TEXT } from './styles'

// D33: a native modal, a little narrower than a phone at most, on a dimmed page.
const DIALOG =
  'm-auto w-[min(32rem,calc(100vw-32px))] rounded-card border border-border bg-card p-0 text-primary shadow-float backdrop:bg-[rgb(12_53_41/45%)]'

const OPEN_PROMPT_PENDING = 'Getting the prompt…'

// What the prompt holds besides our instructions: code around the findings, or for a general
// review (S8-C18) whole patches, file by file, until the prompt is full.
const INCLUDED = {
  findings: `Included: the PR's title and description, a list of its JavaScript and TypeScript files, and code from its changes, around the findings or in full for a small PR.`,
  general: `Included: the PR's title and description, a list of its JavaScript and TypeScript files without tests, and each file's full changes, as many files as fit.`,
} as const

// A general review names our instructions first, so the changes' "without tests" doesn't read
// as leaving the instructions out too (S8-C24; the user, 2026-12-31).
const promptHolds = (contents: string, general: boolean): string =>
  general ? `our instructions and ${contents},` : `${contents} and our instructions,`

const summaryFor = (contents: string, general: boolean, longPrompt: boolean): string => {
  const holds = promptHolds(contents, general)
  if (longPrompt) {
    return `We'll copy a prompt with ${holds} then open Claude with an empty message for you to paste it into. You paste the prompt into Claude; it's sent as a message only when you press send. Claude answers on your own Claude plan.`
  }

  return `We'll copy a prompt with ${holds} then open Claude with it filled in. The link carries the prompt to Claude; it's sent as a message only when you press send. Claude answers on your own Claude plan.`
}

function OpenPromptLink({ promptUrl, onConfirm }: Pick<AskDialogProps, 'promptUrl' | 'onConfirm'>) {
  if (!promptUrl) {
    return (
      <button type="button" disabled className={`${CTA} cursor-not-allowed opacity-70`}>
        {OPEN_PROMPT_PENDING}
      </button>
    )
  }

  // A real link, so the browser opens the tab itself; the click also copies the prompt.
  return (
    <a
      href={promptUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onConfirm}
      className={CTA}
    >
      <span>Open Claude</span>
      <MaskIcon src="/images/icons/external-dark.svg" className="size-4" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}

// Opened with showModal(), so focus stays inside and Esc cancels; focus starts on Cancel.
function useModal(
  open: boolean,
  onClose: () => void,
  cancelRef: RefObject<HTMLButtonElement | null>,
) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      cancelRef.current?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open, cancelRef])

  // The padding is on the inner box, so a click on the dialog element itself is on the backdrop.
  // Esc is the keyboard's way out, built into the modal.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const closeOnBackdrop = (event: globalThis.MouseEvent) => {
      if (event.target === dialog) onClose()
    }
    dialog.addEventListener('click', closeOnBackdrop)
    return () => dialog.removeEventListener('click', closeOnBackdrop)
  }, [onClose])

  return dialogRef
}

// What goes into the prompt and what's left out.
function PromptParts({ general }: Pick<AskDialogProps, 'general'>) {
  return (
    <ul className="grid list-disc gap-1.5 pl-5 text-secondary">
      <li>{general ? INCLUDED.general : INCLUDED.findings}</li>
      <li>
        Left out: test files, migrations, <code className="font-mono">.env</code> and production
        config files, and anything that looks like a secret.
      </li>
    </ul>
  )
}

/**
 * "Ask Claude about this PR?" (D33): a modal, so focus stays inside and Esc cancels. Focus
 * starts on Cancel; a click outside the box cancels too.
 */
export function AskDialog({
  open,
  contents,
  general,
  longPrompt,
  prompt,
  promptUrl,
  onConfirm,
  onClose,
}: AskDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useModal(open, onClose, cancelRef)
  const titleId = useId()

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} className={DIALOG} onClose={onClose}>
      <div className="grid gap-3 p-4 min-[641px]:p-6">
        <h2 id={titleId} className={AI_HEADING}>
          Ask Claude about this PR?
        </h2>
        <p>{summaryFor(contents, general, longPrompt)}</p>
        <PromptParts general={general} />
        <p className={`text-secondary ${SMALL_TEXT}`}>Use Claude at your own risk.</p>
        {prompt.kind === 'error' && (
          <p role="alert" className="text-sev-critical">
            {prompt.message}
          </p>
        )}
        <div className="mt-1 flex flex-wrap justify-end gap-3 max-[640px]:*:flex-[1_1_100%]">
          <button ref={cancelRef} type="button" onClick={onClose} className={SECONDARY}>
            Cancel
          </button>
          {prompt.kind !== 'error' && (
            <OpenPromptLink promptUrl={promptUrl} onConfirm={onConfirm} />
          )}
        </div>
      </div>
    </dialog>
  )
}

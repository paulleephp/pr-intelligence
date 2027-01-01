import { useCallback, useEffect, useRef, useState } from 'react'
import type { AskStatus, LoadedPrompt } from '@/types/ui/llm'
import type { PRReport } from '@/types/ui/report'
import { copyText, downloadText } from './clipboard'
import { downloadFileName } from './llm-download'
import { isLongPrompt } from './llm-view'
import { usePromptFetch } from './use-prompt-fetch'

/** How long "Copy for Claude" says "Copied" (D18). */
export const COPIED_MS = 3000

const promptText = async (loading: Promise<LoadedPrompt>): Promise<string> => {
  const loaded = await loading
  if (loaded.kind === 'error') throw new Error(loaded.message)

  return loaded.prompt
}

// The status line under the buttons; "Copied" goes back to idle after COPIED_MS.
function useAskStatus() {
  const [status, setStatus] = useState<AskStatus>({ kind: 'idle' })
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(copiedTimerRef.current), [])

  const stopCopiedTimer = useCallback(() => clearTimeout(copiedTimerRef.current), [])

  const showCopied = useCallback(() => {
    setStatus({ kind: 'copied' })
    copiedTimerRef.current = setTimeout(() => setStatus({ kind: 'idle' }), COPIED_MS)
  }, [])

  return { status, setStatus, stopCopiedTimer, showCopied }
}

/**
 * The LLM panel's actions (S7-T4). The prompt is fetched once, when the dialog opens or a
 * button needs it, so "Open Claude" can copy it and open the link during its own click (D33).
 * Whether it's too long for the link comes from the preview until the prompt arrives, then from
 * the prompt itself: the route fetches the PR again, and the PR may have changed in between.
 */
export function useLlmPrompt(report: PRReport, previewLongPrompt: boolean) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const { prompt, loadPrompt } = usePromptFetch(report.metadata.html_url)
  const { status, setStatus, stopCopiedTimer, showCopied } = useAskStatus()

  const openDialog = useCallback(() => {
    setDialogOpen(true)
    void loadPrompt()
  }, [loadPrompt])

  const closeDialog = useCallback(() => setDialogOpen(false), [])

  // The link itself opens Claude; this copies the prompt in the same click and closes the dialog.
  const confirm = useCallback(() => {
    setDialogOpen(false)
    if (prompt.kind !== 'ready') return

    const promptIsLong = isLongPrompt(prompt.prompt.length)
    void copyText(prompt.prompt).then((copied) => {
      const blocked = promptIsLong && !copied
      setStatus(blocked ? { kind: 'copy-blocked' } : { kind: 'opened', copied })
    })
  }, [prompt, setStatus])

  const copyPrompt = useCallback(async () => {
    stopCopiedTimer()
    const loading = loadPrompt()
    const copied = await copyText(promptText(loading))
    const loaded = await loading
    if (loaded.kind === 'error') {
      setStatus({ kind: 'error', message: loaded.message })
      return
    }

    if (!copied) {
      setStatus({ kind: 'copy-blocked' })
      return
    }

    showCopied()
  }, [loadPrompt, setStatus, stopCopiedTimer, showCopied])

  // The same text "Copy for Claude" copies, byte for byte (S8-C17).
  const downloadPrompt = useCallback(async () => {
    const loaded = await loadPrompt()
    if (loaded.kind === 'error') {
      setStatus({ kind: 'error', message: loaded.message })
      return
    }

    downloadText(loaded.prompt, downloadFileName(report))
  }, [loadPrompt, report, setStatus])

  const longPrompt =
    prompt.kind === 'ready' ? isLongPrompt(prompt.prompt.length) : previewLongPrompt

  return {
    longPrompt,
    dialogOpen,
    prompt,
    status,
    openDialog,
    closeDialog,
    confirm,
    copyPrompt,
    downloadPrompt,
  }
}

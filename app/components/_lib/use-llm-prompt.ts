import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchAskClaudePrompt } from '@/lib/api'
import type { AskStatus, PromptState } from '@/types/ui/llm'
import type { PRReport } from '@/types/ui/report'
import { copyText, downloadText } from './clipboard'
import { downloadFileName } from './llm-download'
import { isLongPrompt } from './llm-view'

/** How long "Copy for Claude" says "Copied" (D18). */
export const COPIED_MS = 3000

const FALLBACK_ERROR = `Couldn't get the prompt. Please try again.`

type Loaded = Extract<PromptState, { kind: 'ready' | 'error' }>

const toError = (message: string | null): Loaded => ({
  kind: 'error',
  message: message ?? FALLBACK_ERROR,
})

const promptText = async (loading: Promise<Loaded>): Promise<string> => {
  const loaded = await loading
  if (loaded.kind === 'error') throw new Error(loaded.message)

  return loaded.prompt
}

/**
 * The LLM panel's actions (S7-T4). The prompt is fetched once, when the dialog opens or a
 * button needs it, so "Open Claude" can copy it and open the link during its own click (D33).
 * Whether it's too long for the link comes from the preview until the prompt arrives, then from
 * the prompt itself: the route fetches the PR again, and the PR may have changed in between.
 */
export function useLlmPrompt(report: PRReport, previewLongPrompt: boolean) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [prompt, setPrompt] = useState<PromptState>({ kind: 'idle' })
  const [status, setStatus] = useState<AskStatus>({ kind: 'idle' })
  const loadingRef = useRef<Promise<Loaded> | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const prUrl = report.metadata.html_url

  useEffect(
    () => () => {
      controllerRef.current?.abort()
      clearTimeout(copiedTimerRef.current)
    },
    [],
  )

  // A failed fetch is tried again on the next press; a fetched prompt is kept.
  const loadPrompt = useCallback((): Promise<Loaded> => {
    if (loadingRef.current) return loadingRef.current

    const controller = new AbortController()
    controllerRef.current = controller
    setPrompt({ kind: 'loading' })

    const loading = fetchAskClaudePrompt(prUrl, { signal: controller.signal }).then(
      (result): Loaded => {
        // Only the prompt: its version and sizes have no use on the page.
        const loaded: Loaded = result.data
          ? { kind: 'ready', prompt: result.data.prompt }
          : toError(result.error)
        if (loaded.kind === 'error') loadingRef.current = null
        setPrompt(loaded)
        return loaded
      },
    )
    loadingRef.current = loading
    return loading
  }, [prUrl])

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
  }, [prompt])

  const copyPrompt = useCallback(async () => {
    clearTimeout(copiedTimerRef.current)
    const loading = loadPrompt()
    const copied = await copyText(promptText(loading))
    const loaded = await loading
    if (loaded.kind === 'error') {
      setStatus({ kind: 'error', message: loaded.message })
      return
    }

    setStatus(copied ? { kind: 'copied' } : { kind: 'copy-blocked' })
    if (!copied) return

    copiedTimerRef.current = setTimeout(() => setStatus({ kind: 'idle' }), COPIED_MS)
  }, [loadPrompt])

  // The same text "Copy for Claude" copies, byte for byte (S8-C17).
  const downloadPrompt = useCallback(async () => {
    const loaded = await loadPrompt()
    if (loaded.kind === 'error') {
      setStatus({ kind: 'error', message: loaded.message })
      return
    }

    downloadText(loaded.prompt, downloadFileName(report))
  }, [loadPrompt, report])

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

import { useCallback, useEffect, useRef, useState } from 'react'
import type { LoadedPrompt, PromptState } from '@/types/ui/llm'
import { fetchAskClaudePrompt } from './api'

const FALLBACK_ERROR = `Couldn't get the prompt. Please try again.`

const toError = (message: string | null): LoadedPrompt => ({
  kind: 'error',
  message: message ?? FALLBACK_ERROR,
})

/**
 * The "Ask Claude" prompt for the PR, fetched on the first call to loadPrompt and kept. A failed
 * fetch is tried again on the next call. The fetch is aborted if the panel leaves the page.
 */
export function usePromptFetch(prUrl: string) {
  const [prompt, setPrompt] = useState<PromptState>({ kind: 'idle' })
  const loadingRef = useRef<Promise<LoadedPrompt> | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  const loadPrompt = useCallback((): Promise<LoadedPrompt> => {
    if (loadingRef.current) return loadingRef.current

    const controller = new AbortController()
    controllerRef.current = controller
    setPrompt({ kind: 'loading' })

    const loading = fetchAskClaudePrompt(prUrl, { signal: controller.signal }).then(
      (result): LoadedPrompt => {
        // Only the prompt: its version and sizes have no use on the page.
        const loaded: LoadedPrompt = result.data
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

  return { prompt, loadPrompt }
}

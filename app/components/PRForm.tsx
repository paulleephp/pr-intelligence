'use client'

import { type FormEvent, useEffect, useId, useRef } from 'react'
import type { PRFormProps } from '@/types/ui/components'

export function PRForm({
  url,
  setUrl,
  loading,
  paused = false,
  error,
  onAnalyze,
  focusOnMount = false,
}: PRFormProps) {
  const trimmedUrl = url.trim()
  const isDisabled = !trimmedUrl || loading || paused
  const hintId = useId()
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const focusOnMountRef = useRef(focusOnMount)

  // The form comes back after an error or "Analyze another PR", in place of the PR line,
  // which took the focus with it. Take it unless the visitor has focused something else.
  // Only once: React re-runs this effect when a hidden <Activity> shows the page again,
  // and a visitor coming back to the page keeps their focus.
  useEffect(() => {
    const focused = document.activeElement
    if (focusOnMountRef.current && (!focused || focused === document.body)) {
      inputRef.current?.focus()
    }
    focusOnMountRef.current = false
  }, [])

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isDisabled) return

    onAnalyze(trimmedUrl)
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="relative">
        <input
          ref={inputRef}
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter your PR URL"
          aria-label="GitHub pull request URL"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          className={`w-full rounded-control border-2 bg-card px-4 py-3 text-lg placeholder-placeholder transition-colors focus:outline-3 focus:outline-focus focus:outline-offset-1 min-[641px]:pr-40 ${
            error ? 'border-sev-critical-mark' : 'border-input-border focus:border-focus'
          }`}
          disabled={loading}
        />
        <button
          type="submit"
          disabled={isDisabled}
          className={`mt-3 w-full rounded-control p-3 font-medium text-base leading-[normal] transition-colors min-[641px]:absolute min-[641px]:top-1/2 min-[641px]:right-2 min-[641px]:mt-0 min-[641px]:w-auto min-[641px]:-translate-y-1/2 min-[641px]:px-6 min-[641px]:py-2 ${
            isDisabled
              ? 'cursor-not-allowed bg-border text-secondary'
              : 'bg-cta text-cta-text hover:bg-cta-hover'
          }`}
        >
          Analyze PR
        </button>
      </div>
      <p id={hintId} className="mt-3 pl-1 text-base text-secondary">
        Paste the link to a public GitHub pull request, then press Analyze PR.
      </p>
      {error && (
        <p id={errorId} role="alert" className="mt-2 pl-1 text-base text-sev-critical">
          {error}
        </p>
      )}
    </form>
  )
}

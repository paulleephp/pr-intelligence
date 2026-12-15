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
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const wasLoadingRef = useRef(loading)
  const focusOnMountRef = useRef(focusOnMount)

  // "Analyze another PR" brings the form back in place of the button that had the focus.
  useEffect(() => {
    if (focusOnMountRef.current) inputRef.current?.focus()
  }, [])

  // Disabling the input while loading drops its focus. After an error it gets the focus
  // back, unless the visitor has focused something outside the form.
  useEffect(() => {
    const failed = wasLoadingRef.current && !loading && error !== null
    wasLoadingRef.current = loading
    if (!failed) return
    const focused = document.activeElement
    if (!focused || focused === document.body || formRef.current?.contains(focused)) {
      inputRef.current?.focus()
    }
  }, [loading, error])

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isDisabled) return
    onAnalyze(trimmedUrl)
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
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

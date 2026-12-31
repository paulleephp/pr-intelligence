// Which state the LLM section is in (S7-T4; design/ai-states.html). Pure, so it renders the same on
// the server.

import { MAX_LINK_CHARS } from '@/lib/shared/ask-claude-limits'
import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { AskRow, AskView, GeneralReview } from '@/types/ui/llm'
import { rowsIn } from './llm-rows'

const BYTES_PER_KB = 1000

/** Whether a prompt this long opens Claude empty, for the visitor to paste into. */
export const isLongPrompt = (promptChars: number): boolean => promptChars > MAX_LINK_CHARS

// With no findings at all, "all deterministic" would claim something about findings that don't
// exist.
const unavailableView = (rows: AskRow[], totalFindings: number): AskView => {
  if (totalFindings === 0) return { kind: 'no-findings' }

  const allDeterministic = rows.every((row) => row.outcome === 'deterministic')
  return allDeterministic ? { kind: 'all-deterministic' } : { kind: 'held-back' }
}

// A general review (S8-C18) says whether the PR had line findings, all held back.
const generalReview = (analysis: PRAnalysisResponse, rows: AskRow[]): GeneralReview | undefined => {
  const { mode, notIncluded = [] } = analysis.askClaude
  if (mode !== 'general-review') return undefined

  const heldBack = rows.length > 0
  return { heldBack, notIncluded }
}

/** What the section shows in place of the "Will be sent" list and the panel. */
export const chooseView = (analysis: PRAnalysisResponse, rows: AskRow[]): AskView => {
  const { available, reason, promptBytes, promptChars = 0, mode } = analysis.askClaude
  const sentCount = rowsIn(rows, 'sent').length
  const longPrompt = isLongPrompt(promptChars)

  if (available) {
    return { kind: 'ready', sentCount, longPrompt, general: generalReview(analysis, rows) }
  }

  if (reason === 'private-repo') return { kind: 'private' }

  if (reason === 'too-large') {
    return { kind: 'too-large', sentCount, promptBytes, general: mode === 'general-review' }
  }

  return unavailableView(rows, analysis.analysis.aggregate.totalFindings)
}

/** "58 KB", rounded up, so a prompt over the limit never reads as at it. */
export const formatKb = (bytes: number): string => `${Math.ceil(bytes / BYTES_PER_KB)} KB`

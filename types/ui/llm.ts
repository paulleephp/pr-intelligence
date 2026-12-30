import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type { AskClaudeOutcome } from '@/lib/types/llm/ask-claude'
import type { PRReport } from './report'

/** The lists of the LLM section (D33, D34), in page order. */
export type AskGroupKey = 'sent' | 'security' | 'purpose' | 'lineNotFound'

/** One finding as the section lists it: the analysis's finding with its outcome for the LLM. */
export interface AskRow {
  key: string
  ruleId: string
  severity?: PatternSeverity
  /** The file and line, or "Whole PR" for R04. */
  location?: string
  outcome: AskClaudeOutcome
  /** The short "Not sent: …" line, for outcomes that need one beside the reason. */
  label?: string
  reason: string
  /** The rule's name, from the analysis's rule counts. */
  condition: string
}

/** What the section shows in place of the "Will be sent" list and the panel (ai-states.html). */
export type AskView =
  | { kind: 'ready'; sentCount: number; longPrompt: boolean }
  | { kind: 'private' }
  | { kind: 'no-findings' }
  | { kind: 'all-deterministic' }
  | { kind: 'held-back' }
  | { kind: 'too-large'; sentCount: number; promptBytes?: number }

/** The panel's last action and how it went; the lines under the buttons follow it. */
export type AskStatus =
  | { kind: 'idle' }
  | { kind: 'opened'; copied: boolean }
  | { kind: 'copy-blocked' }
  | { kind: 'copied' }
  | { kind: 'error'; message: string }

/** The prompt route's answer as the panel holds it, while the dialog is open. */
export type PromptState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; prompt: string; promptVersion: string }
  | { kind: 'error'; message: string }

export interface LlmSectionProps {
  report: PRReport
}

export interface AskFindingListProps {
  title: string
  rows: AskRow[]
  note?: string
}

export interface AskPanelProps {
  report: PRReport
  sentCount: number
  longPrompt: boolean
}

export interface AskDialogProps {
  open: boolean
  sentCount: number
  longPrompt: boolean
  prompt: PromptState
  promptUrl: string | null
  onConfirm: () => void
  onClose: () => void
}

export interface AskHintProps {
  longPrompt: boolean
}

export interface OpenedLineProps {
  status: AskStatus
  longPrompt: boolean
}

export interface AskProblemProps {
  status: AskStatus
}

export interface ShareButtonsProps {
  status: AskStatus
  onCopy: () => void
  onDownload: () => void
}

export interface AskCalloutProps {
  title: string
  body?: string
  warning?: boolean
}

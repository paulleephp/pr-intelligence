import type { ReactNode } from 'react'
import type { PatternSeverity } from '@/lib/types/diff/pattern'
import type {
  AskClaudeOutcome,
  NotIncludedFile,
  NotIncludedReason,
} from '@/lib/types/llm/ask-claude'
import type { PRReport } from './report'

/** The lists of the LLM section (D33, D34), in page order. */
export type AskGroupKey = 'sent' | 'security' | 'purpose' | 'lineNotFound'

/** One finding as the section lists it: the analysis's finding with its outcome for the LLM. */
export interface AskRow {
  key: string
  ruleId: string
  severity?: PatternSeverity
  /** The file and line. */
  location?: string
  outcome: AskClaudeOutcome
  /** The short "Not sent: …" line, for outcomes that need one beside the reason. */
  label?: string
  reason: string
  /** The rule's name, from the analysis's rule counts. */
  condition: string
}

/** A general review (S8-C18): whether findings were held back, and the files left out. */
export interface GeneralReview {
  heldBack: boolean
  notIncluded: NotIncludedFile[]
}

/** The files left out for one reason, with the line that names them. */
export interface NotIncludedGroup {
  reason: NotIncludedReason
  line: string
  files: string[]
}

/** What the section shows in place of the "Will be sent" list and the panel (ai-states.html). */
export type AskView =
  | { kind: 'ready'; sentCount: number; longPrompt: boolean; general?: GeneralReview }
  | { kind: 'private' }
  | { kind: 'no-findings' }
  | { kind: 'all-deterministic' }
  | { kind: 'held-back' }
  | { kind: 'too-large'; sentCount: number; promptBytes?: number; general: boolean }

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
  | { kind: 'ready'; prompt: string }
  | { kind: 'error'; message: string }

/** A finished fetch of the prompt: the prompt, or why there's none. */
export type LoadedPrompt = Extract<PromptState, { kind: 'ready' | 'error' }>

export interface LlmSectionProps {
  report: PRReport
}

export interface AskColumnsProps {
  /** The Ask Claude panel, ready or disabled. */
  panel: ReactNode
  /** The list or the state's callout, then the "Not sent" lists. */
  children: ReactNode
}

export interface AskFindingListProps {
  title: string
  rows: AskRow[]
  note?: string
}

/** S8-C31: nothing can be sent, so the panel shows disabled; the id of the callout saying why. */
export interface DisabledAskProps {
  disabledBy: string
}

export interface ReadyAskPanelProps {
  report: PRReport
  /** What the prompt carries: "3 findings", or the PR's changes for a general review. */
  contents: string
  /** A general review (S8-C18): the dialog says whole patches go in, as many as fit. */
  general?: boolean
  longPrompt: boolean
}

export type AskPanelProps = ReadyAskPanelProps | DisabledAskProps

export interface AskDialogProps {
  open: boolean
  contents: string
  general: boolean
  longPrompt: boolean
  prompt: PromptState
  promptUrl: string | null
  onConfirm: () => void
  onClose: () => void
}

export interface GeneralReviewListProps {
  general: GeneralReview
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

export interface ReadyShareButtonsProps {
  status: AskStatus
  /** A general review (S8-C18): there are no findings to copy. */
  general?: boolean
  onCopy: () => void
  onDownload: () => void
}

export type ShareButtonsProps = ReadyShareButtonsProps | DisabledAskProps

export interface AskCalloutProps {
  title: string
  body?: string
  warning?: boolean
}

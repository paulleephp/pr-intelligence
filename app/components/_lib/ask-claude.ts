// "Ask Claude" (S7-T4; D25, D33, D34): which list each finding goes in, the line beside it, which
// state the section is in, and the Claude link. Pure, so it renders the same on the server.

import { MAX_FINDINGS_PER_RULE, MAX_LINK_CHARS } from '@/lib/shared/ask-claude-limits'
import { ASK_CLAUDE_QUESTIONS } from '@/lib/shared/ask-claude-questions'
import { buildFindingId } from '@/lib/shared/finding-id'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { AskClaudeOutcome } from '@/lib/types/llm/ask-claude'
import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { AskGroupKey, AskRow, AskView } from '@/types/ui/ask-claude'
import type { PRReport } from '@/types/ui/report'
import { describeReviewSize, REVIEW_SIZE_RULE_ID, WHOLE_PR_LABEL } from './size'

/** Claude on the web: a new chat, with the prompt filled in by `q` up to MAX_LINK_CHARS. */
export const CLAUDE_NEW_CHAT_URL = 'https://claude.ai/new'

// The secrets rule: a file with one of its findings sends nothing (S7-T1).
const SECRETS_RULE_ID = 'R03'

const BYTES_PER_KB = 1000

/** The list each outcome goes in (D33; D34: a line not found is neither security nor on purpose). */
const OUTCOME_GROUP: Record<AskClaudeOutcome, AskGroupKey> = {
  sent: 'sent',
  'excluded-security': 'security',
  'excluded-file': 'security',
  'possible-secret': 'security',
  deterministic: 'purpose',
  'excluded-test': 'purpose',
  'not-sent-limit': 'purpose',
  'line-not-found': 'lineNotFound',
}

/** The lists in page order, with their headings and notes (design/ai-assessment.html). */
export const ASK_GROUPS: { key: Exclude<AskGroupKey, 'sent'>; title: string; note: string }[] = [
  {
    key: 'security',
    title: 'Not sent, for security reasons',
    note: "Only the PR's title and description, the names of its JavaScript and TypeScript files and code from them, from public repositories, are sent. Migrations, .env and production config files are left out, and so is anything that looks like a secret.",
  },
  {
    key: 'purpose',
    title: 'Not sent, on purpose',
    note: `The rule names a file or the whole PR rather than a line, the code is a test, or the rule already sends ${MAX_FINDINGS_PER_RULE} findings.`,
  },
  {
    key: 'lineNotFound',
    title: 'Not sent, line not found',
    note: "We couldn't find these findings' lines in the patch, so there's no code around them to send.",
  },
]

// The "Not sent: …" line beside the reason. The rule's own outcomes need none: the reason says it.
const OUTCOME_LABEL: Partial<Record<AskClaudeOutcome, string>> = {
  'excluded-test': 'Not sent: test code',
  'possible-secret': 'Not sent: possible secret',
  'not-sent-limit': `Not sent: over ${MAX_FINDINGS_PER_RULE} for this rule`,
  'line-not-found': 'Not sent: Line not found in the diff',
}

// A left-out file is either one with a secrets finding or a config, environment or migration file.
const SECRETS_FILE_LABEL = 'Not sent: file with a possible secret'
const NEVER_SENT_FILE_LABEL = 'Not sent: config, environment or migration file'

const labelFor = (
  outcome: AskClaudeOutcome,
  filename: string | undefined,
  secretFiles: Set<string>,
): string | undefined => {
  if (outcome !== 'excluded-file') return OUTCOME_LABEL[outcome]

  const hasSecret = filename !== undefined && secretFiles.has(filename)
  return hasSecret ? SECRETS_FILE_LABEL : NEVER_SENT_FILE_LABEL
}

const secretFilesOf = (findings: Pattern[]): Set<string> => {
  const secretFindings = findings.filter((finding) => finding.ruleId === SECRETS_RULE_ID)
  return new Set(secretFindings.map((finding) => finding.filename))
}

// The preview names each finding by the id the analysis gave it.
const findingsById = (findings: Pattern[]): Map<string, Pattern> => {
  const entries = findings.map((finding): [string, Pattern] => [
    finding.id ?? buildFindingId(finding),
    finding,
  ])
  return new Map(entries.reverse())
}

// Where the finding is: the file and its line, the old file's line for a removed one, or the
// whole PR for R04.
const describeLocation = (finding: Pattern | undefined, ruleId: string): string | undefined => {
  if (!finding) return ruleId === REVIEW_SIZE_RULE_ID ? WHOLE_PR_LABEL : undefined

  const { filename, line, oldLine } = finding
  if (line) return `${filename}:${line}`

  if (oldLine) return `${filename}, removed line ${oldLine}`

  return filename
}

// A sent finding shows what Claude is asked to judge (the user, 2026-12-29).
const reasonFor = (ruleId: string, outcome: AskClaudeOutcome, reason: string): string => {
  if (outcome !== 'sent') return reason

  return ASK_CLAUDE_QUESTIONS[ruleId] ?? reason
}

/** Each finding of the preview, with what the page lists beside it. */
export const buildAskRows = (analysis: PRAnalysisResponse): AskRow[] => {
  const { aggregate, reviewSize } = analysis.analysis
  const byId = findingsById(aggregate.findings)
  const secretFiles = secretFilesOf(aggregate.findings)
  const rules = new Map(aggregate.ruleCounts.map((rule) => [rule.ruleId, rule]))

  return analysis.askClaude.findings.map(({ id, outcome, reason }, index) => {
    const finding = byId.get(id)
    // R04 has no finding in the analysis, only its rule count (D20).
    const ruleId = finding?.ruleId ?? id.split(':')[0]
    const rule = rules.get(ruleId)
    const isReviewSize = ruleId === REVIEW_SIZE_RULE_ID && reviewSize
    return {
      key: `${index}:${id}`,
      ruleId,
      severity: finding?.severity ?? rule?.severity,
      location: describeLocation(finding, ruleId),
      outcome,
      label: labelFor(outcome, finding?.filename, secretFiles),
      reason: reasonFor(ruleId, outcome, reason),
      condition: isReviewSize ? describeReviewSize(reviewSize.lines) : (rule?.condition ?? ruleId),
    }
  })
}

/** The rows of one list. */
export const rowsIn = (rows: AskRow[], group: AskGroupKey): AskRow[] =>
  rows.filter((row) => OUTCOME_GROUP[row.outcome] === group)

/** Whether a prompt this long opens Claude empty, for the visitor to paste into. */
export const isLongPrompt = (promptChars: number): boolean => promptChars > MAX_LINK_CHARS

// With no findings at all, "all deterministic" would claim something about findings that don't
// exist. R04 (review size) counts as a finding but isn't in the preview, so the PR's total
// decides, not the rows: an R04-only PR is all deterministic.
const unavailableView = (rows: AskRow[], totalFindings: number): AskView => {
  if (totalFindings === 0) return { kind: 'no-findings' }

  const allDeterministic = rows.every((row) => row.outcome === 'deterministic')
  return allDeterministic ? { kind: 'all-deterministic' } : { kind: 'held-back' }
}

/** What the section shows in place of the "Will be sent" list and the panel. */
export const chooseView = (analysis: PRAnalysisResponse, rows: AskRow[]): AskView => {
  const { available, reason, promptBytes, promptChars = 0 } = analysis.askClaude
  const sentCount = rowsIn(rows, 'sent').length

  if (available) return { kind: 'ready', sentCount, longPrompt: isLongPrompt(promptChars) }

  if (reason === 'private-repo') return { kind: 'private' }

  if (reason === 'too-large') return { kind: 'too-large', sentCount, promptBytes }

  return unavailableView(rows, analysis.analysis.aggregate.totalFindings)
}

/** "58 KB", rounded up, so a prompt over the limit never reads as at it. */
export const formatKb = (bytes: number): string => `${Math.ceil(bytes / BYTES_PER_KB)} KB`

/** The Claude link: the prompt in `q` up to MAX_LINK_CHARS, an empty chat above it. */
export const buildClaudeUrl = (prompt: string): string => {
  if (isLongPrompt(prompt.length)) return CLAUDE_NEW_CHAT_URL

  // encodeURIComponent, not URLSearchParams: a space must arrive as %20, never as "+".
  return `${CLAUDE_NEW_CHAT_URL}?q=${encodeURIComponent(prompt)}`
}

/** "prrev-<owner>-<repo>-<number>.json" (D25). */
export const downloadFileName = ({ metadata }: PRReport): string => {
  const repo = metadata.repository.fullName.replace('/', '-')
  return `prrev-${repo}-${metadata.number}.json`
}

/** Download JSON's document: the prompt as Claude gets it, its version and the PR. */
export const buildDownloadJson = (
  { metadata }: PRReport,
  prompt: string,
  promptVersion: string,
): string => {
  const document = { promptVersion, pr: { url: metadata.html_url }, prompt }
  return JSON.stringify(document, null, 2)
}

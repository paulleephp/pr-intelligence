// The LLM section's rows (S7-T4; D33, D34): which list each finding goes in, and what the page
// shows beside it. Pure, so it renders the same on the server.

import { MAX_FINDINGS_PER_RULE } from '@/lib/shared/ask-claude-limits'
import { buildFindingId } from '@/lib/shared/finding-id'
import { LLM_QUESTIONS } from '@/lib/shared/llm-questions'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { AskClaudeOutcome } from '@/lib/types/llm/ask-claude'
import type { PRAnalysisResponse } from '@/lib/types/pr/metadata'
import type { AskGroupKey, AskRow } from '@/types/ui/llm'
import { describeReviewSize, REVIEW_SIZE_RULE_ID, WHOLE_PR_LABEL } from './size'

// The secrets rule: a file with one of its findings sends nothing (S7-T1).
const SECRETS_RULE_ID = 'R03'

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
    note: `Only the PR's title and description, the names of its JavaScript and TypeScript files and code from them, from public repositories, are sent. Migrations, .env and production config files are left out, and so is anything that looks like a secret.`,
  },
  {
    key: 'purpose',
    title: 'Not sent, on purpose',
    note: `The rule names a file or the whole PR rather than a line, the code is a test, or the rule already sends ${MAX_FINDINGS_PER_RULE} findings.`,
  },
  {
    key: 'lineNotFound',
    title: 'Not sent, line not found',
    note: `We couldn't find these findings' lines in the patch, so there's no code around them to send.`,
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

// A sent finding shows what the LLM is asked to judge (the user, 2026-12-29).
const reasonFor = (ruleId: string, outcome: AskClaudeOutcome, reason: string): string => {
  if (outcome !== 'sent') return reason

  return LLM_QUESTIONS[ruleId] ?? reason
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

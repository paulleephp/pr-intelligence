// "Ask Claude" (S7-T1; the user, 2026-12-28): the prompt a visitor copies into their own Claude,
// built from the PR on our server, so every exclusion and the secret scan run before any code
// leaves it. Pure: GitHub's data in, the prompt or the reason there is none out.

import type { Pattern } from '@/lib/types/diff/pattern'
import type {
  AskClaude,
  AskClaudePreview,
  Eligibility,
  FindingEligibility,
  PullText,
} from '@/lib/types/llm/ask-claude'
import type { MarkedFinding, PrText } from '@/lib/types/llm/message'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { areaOf } from './areas'
import {
  MAX_DESCRIPTION_CHARS,
  MAX_FINDINGS_PER_RULE,
  MAX_PROMPT_BYTES,
  SNIPPET_CONTEXT,
} from './constants'
import {
  FINDING_ELIGIBILITY,
  fileEligibility,
  isSentRule,
  ruleEligibility,
  SECRETS_RULE,
} from './eligibility'
import { hasLongLine, hasSecret, textHasSecret } from './exclusions'
import { markedLine } from './patch-lines'
import { messageFor } from './prompt'
import { buildRequest } from './request'
import { windowLines, windowOf } from './snippet'

// The detectors take a file name; the PR's own text has none.
const PR_TEXT_NAME = 'pull-request.txt'

const utf8 = new TextEncoder()

const findingId = ({ id, ruleId, filename }: Pattern): string => id ?? `${ruleId}:${filename}`

/** The title and the cut description, each left out when it may hold a secret. */
export const toPrText = ({ title, body }: PullText): PrText => {
  const description = body?.trim().slice(0, MAX_DESCRIPTION_CHARS)
  return {
    ...(!textHasSecret(title, PR_TEXT_NAME) && { title }),
    ...(description && !textHasSecret(description, PR_TEXT_NAME) && { description }),
  }
}

type Candidate = { finding: Pattern; marked: MarkedFinding }

// A finding's outcome before the cap, or its place in the message. Its prompt id is a short
// number, which the snippet's gutter shows.
const toCandidate = (
  finding: Pattern,
  patches: Map<string, string>,
  secretFiles: Set<string>,
  nextId: () => string,
): Candidate | Eligibility => {
  const { ruleId, filename } = finding
  if (!isSentRule(ruleId)) return ruleEligibility(ruleId)
  const fileOutcome = fileEligibility(filename, secretFiles)
  if (fileOutcome) return fileOutcome
  const window = windowOf(patches.get(filename) ?? '', finding, SNIPPET_CONTEXT)
  if (!window) return FINDING_ELIGIBILITY.notInPatch
  const shown = windowLines(window)
  if (hasLongLine(shown)) return FINDING_ELIGIBILITY.longLine
  if (hasSecret(shown, filename)) return FINDING_ELIGIBILITY.possibleSecret
  const id = nextId()
  const item = { id, file: filename, line: markedLine(window.lines[window.index]) }
  return { finding, marked: { item, area: areaOf(ruleId), window, capKey: ruleId } }
}

const isCandidate = (value: Candidate | Eligibility): value is Candidate => 'marked' in value

/** The prompt for a PR, or why there is none, with each finding's outcome. */
export const buildAskClaude = (
  pull: PullText,
  files: ChangedFile[],
  findings: Pattern[],
  repoIsPrivate: boolean,
): AskClaude => {
  if (repoIsPrivate) return { reason: 'private-repo', findings: [] }
  const patches = new Map(files.map((file) => [file.filename, file.patch]))
  const secretFiles = new Set(
    findings.filter((f) => f.ruleId === SECRETS_RULE).map((f) => f.filename),
  )
  let count = 0
  const nextId = () => String(++count)
  const decided = findings.map((finding) => toCandidate(finding, patches, secretFiles, nextId))
  const candidates = decided.filter(isCandidate)
  // A file with a secrets finding sends nothing, not even its name in the file list.
  const sendableFiles = files.filter((file) => !secretFiles.has(file.filename))
  const built = buildRequest(
    toPrText(pull),
    candidates.map((c) => c.marked),
    sendableFiles,
    { cap: MAX_FINDINGS_PER_RULE },
  )
  const outcomeOf = (decision: Candidate | Eligibility): Eligibility => {
    if (!isCandidate(decision)) return decision
    return built.sent.includes(decision.marked)
      ? FINDING_ELIGIBILITY.sent
      : FINDING_ELIGIBILITY.limit
  }
  const eligibility = findings.map(
    (finding, index): FindingEligibility => ({
      id: findingId(finding),
      ...outcomeOf(decided[index]),
    }),
  )
  if (built.sent.length === 0) return { reason: 'nothing-eligible', findings: eligibility }
  const prompt = messageFor(built.request, { context: SNIPPET_CONTEXT })
  const size = { promptBytes: utf8.encode(prompt).length, promptChars: prompt.length }
  if (size.promptBytes > MAX_PROMPT_BYTES)
    return { reason: 'too-large', ...size, findings: eligibility }
  return { prompt, ...size, findings: eligibility }
}

/** The analysis response's view of it: no prompt text, no code. */
export const toPreview = (askClaude: AskClaude): AskClaudePreview =>
  'prompt' in askClaude
    ? {
        available: true,
        findings: askClaude.findings,
        promptBytes: askClaude.promptBytes,
        promptChars: askClaude.promptChars,
      }
    : { available: false, ...askClaude }

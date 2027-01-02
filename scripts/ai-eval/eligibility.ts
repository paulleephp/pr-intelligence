// The AI eval's Part 1: how often would the AI section appear? Applies "Ask Claude"'s eligibility
// steps 2–7 to our own findings for one PR. No AI, no key, no app code changed.
import { analyzeDiff } from '@/lib/diff/core'
import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import { isTestOrFixture } from '@/lib/diff/util/file-kind'
import { RISK_RULES } from '@/lib/diff/util/risk-scoring'
import { toPatchLines } from '@/lib/llm/patch-lines'
import { isEnvConfigOrMigration } from '@/lib/llm/paths'
import { patchMayHoldSecret } from '@/lib/llm/secret-scan'
import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { PRAnalysis } from '@/lib/types/pr/metadata'
import { cutSnippet } from './snippet'
import type { CandidateFinding, EvalPr, ExclusionReason, PayloadEntry, PrResult } from './types'

/** The rules Part 1 counted as sent; "Ask Claude" sends more (lib/llm/outcomes.ts). */
const SENT_RULES: readonly string[] = [
  RULE_IDS.AUTH_CHECK,
  RULE_IDS.CRYPTO_ALGO,
  RULE_IDS.PASSWORD_HASHING,
  RULE_IDS.UNSAFE_NAVIGATION,
  RULE_IDS.DANGEROUS_CODE,
]

/** A finding of these keeps its whole file out; the rest of the first list is retired. */
const FILE_EXCLUDING_RULES: readonly string[] = [RULE_IDS.SECRET]

type Outcome = { entry: PayloadEntry } | { excluded: ExclusionReason }

const conditionOf = (ruleId: string): string =>
  RISK_RULES[ruleId as keyof typeof RISK_RULES]?.condition ?? ruleId

const toOutcome = (
  finding: Pattern,
  patches: Map<string, string>,
  excludedFiles: Set<string>,
): Outcome => {
  const { filename, ruleId } = finding
  if (!JS_TS_FILE_PATTERN.test(filename)) return { excluded: 'not-js-ts' }

  if (excludedFiles.has(filename)) return { excluded: 'excluded-file-rule' }

  if (isEnvConfigOrMigration(filename)) return { excluded: 'excluded-file-path' }

  const snippet = cutSnippet(toPatchLines(patches.get(filename) ?? ''), finding)
  if (!snippet) return { excluded: 'unlocated' }

  if (patchMayHoldSecret(snippet, filename)) return { excluded: 'possible-secret' }

  const text = snippet.map((line) => line.text).join('\n')
  const id = finding.id ?? `${ruleId}:${filename}`
  return { entry: { id, ruleId, condition: conditionOf(ruleId), filename, snippet: text } }
}

const countBy = (values: string[]): Record<string, number> => {
  const counts: Record<string, number> = {}
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1
  return counts
}

const toCandidate = (finding: Pattern, outcome: Outcome): CandidateFinding => ({
  id: finding.id ?? `${finding.ruleId}:${finding.filename}`,
  ruleId: finding.ruleId,
  filename: finding.filename,
  line: finding.line ?? null,
  // "Ask Claude" didn't exclude test files then; counted to show how many eligible findings are
  // in tests.
  inTestFile: isTestOrFixture(finding.filename),
  eligible: 'entry' in outcome,
  exclusion: 'excluded' in outcome ? outcome.excluded : null,
})

/** The JSON "Ask Claude" would build for the PR's eligible findings, measured in UTF-8 bytes. */
export const payloadBytes = (entries: PayloadEntry[]): number =>
  entries.length === 0 ? 0 : Buffer.byteLength(JSON.stringify(entries), 'utf8')

/** Runs our analysis on one PR and works out what "Ask Claude" would send. */
export const evaluatePr = ({
  repo,
  number,
  url,
  files,
}: EvalPr): PrResult & { analysis: PRAnalysis } => {
  const analysis = analyzeDiff(files)
  const { findings } = analysis.aggregate
  const patches = new Map(files.map((file) => [file.filename, file.patch ?? '']))
  const excludedFiles = new Set(
    findings.filter((f) => FILE_EXCLUDING_RULES.includes(f.ruleId)).map((f) => f.filename),
  )
  const sent = findings.filter((finding) => SENT_RULES.includes(finding.ruleId))
  const outcomes = sent.map((finding) => toOutcome(finding, patches, excludedFiles))
  const payload = outcomes.flatMap((outcome) => ('entry' in outcome ? [outcome.entry] : []))
  return {
    repo,
    number,
    url,
    filesChanged: files.length,
    findingsByRule: countBy(findings.map((finding) => finding.ruleId)),
    candidates: sent.map((finding, index) => toCandidate(finding, outcomes[index])),
    payload,
    payloadBytes: payloadBytes(payload),
    analysis,
  }
}

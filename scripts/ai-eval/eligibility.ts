// S7-T16 Part 1: how often would the AI section appear? Applies S7-T1's eligibility steps 2–7
// (SPRINT7-TASKS.md) to our own findings for one PR. No AI, no key, no app code changed.
import { analyzeDiff } from '@/lib/diff/core'
import { JS_TS_FILE_PATTERN } from '@/lib/diff/regex/file'
import { CONFIG_FILE_PATTERNS, ENV_FILE_PATTERN, MIGRATION_PATHS } from '@/lib/diff/regex/paths'
import { detectAPIKeys, detectPasswords, detectSecrets, detectSSHKeys } from '@/lib/diff/secret'
import { basename } from '@/lib/diff/util/changed-file'
import { RISK_RULES } from '@/lib/diff/util/risk-scoring'
import { isTestFile, isTestPath } from '@/lib/diff/util/test-path'
import type { DiffHunks } from '@/types/diff/hunk'
import type { Pattern } from '@/types/diff/pattern'
import type { PRAnalysis } from '@/types/pr/metadata'
import { cutSnippet, toPatchLines } from './snippet'
import type {
  CandidateFinding,
  EvalPr,
  ExclusionReason,
  PatchLine,
  PayloadEntry,
  PrResult,
} from './types'

/** The rules whose findings S7-T1 sends to Claude. */
export const SENT_RULES = ['R002', 'R012', 'R013', 'R015', 'R016']

/** A finding of one of these on a file keeps the whole file out (R003, R004 and R009 are retired). */
const FILE_EXCLUDING_RULES = ['R003', 'R004', 'R007', 'R009']

const SECRET_DETECTORS = [detectSecrets, detectAPIKeys, detectPasswords, detectSSHKeys]

type Outcome = { entry: PayloadEntry } | { excluded: ExclusionReason }

const matchesAny = (value: string, patterns: readonly RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(value))

// Migration, `.env*` and production-config paths, with the patterns files-to-review.ts uses.
// There is no schema path pattern yet, so schema files aren't excluded here.
export const isExcludedPath = (filename: string): boolean => {
  const name = basename(filename).toLowerCase()
  return (
    ENV_FILE_PATTERN.test(name) ||
    matchesAny(name, CONFIG_FILE_PATTERNS) ||
    matchesAny(`/${filename.toLowerCase()}`, MIGRATION_PATHS)
  )
}

/** Every snippet line is scanned as if added, so removed and context lines are checked too. */
export const hasSecret = (snippet: PatchLine[], filename: string): boolean => {
  const hunks: DiffHunks = {
    added: snippet.map(({ text }) => text.slice(1)),
    removed: [],
    context: [],
  }
  return SECRET_DETECTORS.some((detect) => detect(hunks, filename) !== null)
}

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
  if (isExcludedPath(filename)) return { excluded: 'excluded-file-path' }
  const snippet = cutSnippet(toPatchLines(patches.get(filename) ?? ''), finding)
  if (!snippet) return { excluded: 'unlocated' }
  if (hasSecret(snippet, filename)) return { excluded: 'possible-secret' }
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
  // S7-T1 doesn't exclude test files; counted to show how many eligible findings are in tests.
  inTestFile: isTestPath(finding.filename) || isTestFile(finding.filename),
  eligible: 'entry' in outcome,
  exclusion: 'excluded' in outcome ? outcome.excluded : null,
})

/** The JSON S7-T1 would build for the PR's eligible findings, measured in UTF-8 bytes. */
export const payloadBytes = (entries: PayloadEntry[]): number =>
  entries.length === 0 ? 0 : Buffer.byteLength(JSON.stringify(entries), 'utf8')

/** Runs our analysis on one PR and works out what S7-T1 would send. */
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

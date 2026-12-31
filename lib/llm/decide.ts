// What "Ask Claude" decides for each finding before the cap (S7-T1). The checks run in order,
// and the order is the security story: a finding reaches the prompt only past every one.

import { isTestOrFixture } from '@/lib/diff/util/file-kind'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { Eligibility } from '@/lib/types/llm/ask-claude'
import type { Decision, HeldFinding } from '@/lib/types/llm/decide'
import type { MarkedFinding } from '@/lib/types/llm/message'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { areaOf } from './areas'
import { SNIPPET_CONTEXT } from './constants'
import { mayBeSent, OUTCOMES, outcomeForRule, SECRETS_RULE } from './outcomes'
import { markedLine } from './patch-lines'
import { isSendableFile } from './paths'
import { codeOf, detectorsMatch, hasLongLine } from './secret-scan'
import { excerptLines, excerptOf } from './snippet'

const held = (eligibility: Eligibility): HeldFinding => ({ kind: 'held', eligibility })

/** The files with a secrets (R03) finding, which send nothing at all. */
export const filesWithSecretFindings = (findings: Pattern[]): Set<string> => {
  const secretFindings = findings.filter((f) => f.ruleId === SECRETS_RULE)
  return new Set(secretFindings.map((f) => f.filename))
}

/** Why nothing from a file is sent, or undefined when its code may go in the prompt. */
export const fileLeftOutReason = (
  filename: string,
  secretFiles: Set<string>,
): Eligibility | undefined => {
  if (secretFiles.has(filename)) return OUTCOMES.secretsFile

  if (isTestOrFixture(filename)) return OUTCOMES.test

  if (!isSendableFile(filename)) return OUTCOMES.neverSentPath

  return undefined
}

const decideFinding = (
  finding: Pattern,
  patches: Map<string, string>,
  secretFiles: Set<string>,
): Decision => {
  const { ruleId, filename } = finding
  // Secrets (R03) and rules with no line are decided by the rule alone.
  if (!mayBeSent(ruleId)) return held(outcomeForRule(ruleId))

  // A secrets file, a test or fixture, or a path that's never sent.
  const fileReason = fileLeftOutReason(filename, secretFiles)
  if (fileReason) return held(fileReason)

  // The line couldn't be found in the patch GitHub sent.
  const excerpt = excerptOf(patches.get(filename) ?? '', finding, SNIPPET_CONTEXT)
  if (!excerpt) return held(OUTCOMES.notInPatch)

  const code = codeOf(excerptLines(excerpt))
  // A line too long for the secret scan to read whole.
  if (hasLongLine(code)) return held(OUTCOMES.longLine)

  // Anything the secret detectors match, comment lines included.
  if (detectorsMatch(code, filename)) return held(OUTCOMES.possibleSecret)

  return { kind: 'sendable', finding, excerpt }
}

/** One decision per finding, in the findings' order. */
export const decideFindings = (
  findings: Pattern[],
  files: ChangedFile[],
  secretFiles: Set<string>,
): Decision[] => {
  const patches = new Map(files.map((file) => [file.filename, file.patch]))
  return findings.map((finding) => decideFinding(finding, patches, secretFiles))
}

/**
 * The sendable findings, numbered 1, 2, 3… in order: the id the prompt and its gutter show,
 * shorter than the analysis's own. Keyed by finding.
 */
export const numberSendable = (decisions: Decision[]): Map<Pattern, MarkedFinding> => {
  const marked = new Map<Pattern, MarkedFinding>()
  for (const decision of decisions) {
    if (decision.kind !== 'sendable') continue
    const { finding, excerpt } = decision
    const item = {
      id: String(marked.size + 1),
      file: finding.filename,
      line: markedLine(excerpt.lines[excerpt.index]),
    }
    marked.set(finding, { item, area: areaOf(finding.ruleId), excerpt, capKey: finding.ruleId })
  }
  return marked
}

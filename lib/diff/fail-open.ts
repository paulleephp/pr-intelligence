// R16 (S8-C2): a catch that fails open, in a file whose patch has an auth check that R02 knows
// (AUTH_PATTERNS, AUTH_CHECK_PATTERNS) or a JWT verify call (the user, 2026-12-26) on any line,
// added, removed or unchanged. The catch is read in the new file's order, added and unchanged
// lines together, so a catch whose body is changed to `return true` counts as well as a new one.
// One finding per file, at the first.

import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import { AUTH_PATTERNS } from './change-detection'
import { AUTH_CHECK_PATTERNS } from './regex/auth-check'
import {
  CATCH_CLOSE,
  CATCH_FAIL_OPEN_LINE,
  CATCH_OPEN,
  FAIL_OPEN_LINE,
  NO_CODE_LINE,
  PROMISE_CATCH_FAIL_OPEN,
} from './regex/fail-open'
import { JWT_VERIFY_CALL } from './regex/jwt'
import { addLineNumber } from './util/finding-id'
import { matchLine } from './util/line-match'
import { RISK_RULES } from './util/risk-scoring'

/** A line of the new file the patch shows: its number, its text, and whether the PR added it. */
type NewLine = { number: number; text: string; added: boolean }

const hasAuthCheck = ({ added, removed, context }: DiffHunks): boolean =>
  [...added, ...removed, ...context].some(
    (line) =>
      Boolean(matchLine(line, AUTH_PATTERNS, AUTH_CHECK_PATTERNS)) || JWT_VERIFY_CALL.test(line),
  )

// The added and unchanged lines in the new file's order. A line with no number is left out.
const newFileLines = (hunks: DiffHunks): NewLine[] => {
  const lines: NewLine[] = [
    ...hunks.added.map((text, i) => ({
      number: hunks.addedLineNumbers?.[i] ?? 0,
      text,
      added: true,
    })),
    ...hunks.context.map((text, i) => ({
      number: hunks.contextLineNumbers?.[i] ?? 0,
      text,
      added: false,
    })),
  ]
  return lines.filter((line) => line.number > 0).sort((a, b) => a.number - b.number)
}

// The next line holding code after `index`, if the lines run on one after another in the new
// file: blank and comment lines are passed over.
const nextCodeLine = (lines: readonly NewLine[], index: number): NewLine | null => {
  for (let next = index + 1; next < lines.length; next++) {
    if (lines[next].number !== lines[next - 1].number + 1) return null

    if (!NO_CODE_LINE.test(lines[next].text)) return lines[next]
  }
  return null
}

/** A catch that fails open: the line to report (an added one) and the text to quote. */
type Hit = { line: number; text: string }

const failOpenAt = (lines: readonly NewLine[], index: number): Hit | null => {
  const { text, number, added } = lines[index]
  const oneLine = CATCH_FAIL_OPEN_LINE.exec(text) ?? PROMISE_CATCH_FAIL_OPEN.exec(text)
  if (oneLine) return added ? { line: number, text: oneLine[0] } : null

  if (!CATCH_OPEN.test(text)) return null

  const body = nextCodeLine(lines, index)
  if (!body || !(FAIL_OPEN_LINE.test(body.text) || CATCH_CLOSE.test(body.text))) return null

  const reported = added ? lines[index] : body
  if (!reported.added) return null

  return { line: reported.number, text: `${text.trim()} ${body.text.trim()}` }
}

export const findFailOpenCatch = (hunks: DiffHunks, filename: string): Pattern | null => {
  if (!hasAuthCheck(hunks)) return null

  const lines = newFileLines(hunks)
  for (const index of lines.keys()) {
    const hit = failOpenAt(lines, index)
    if (!hit) continue
    const finding: Pattern = {
      ruleId: RULE_IDS.FAIL_OPEN,
      severity: RISK_RULES[RULE_IDS.FAIL_OPEN].severity,
      filename,
      message: `Auth check may fail open in ${filename}: "${hit.text}"`,
      evidence: lines.find((line) => line.number === hit.line)?.text.trim() ?? hit.text,
    }
    return addLineNumber(finding, hit.line)
  }

  return null
}

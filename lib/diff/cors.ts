// R17 (S8-C2): CORS open to every site with credentials. Flagged when an added line allows any
// origin and credentials are on in the same cors() call's options, on that line or the added
// lines with it up to the call's `})`; or when an added line sets Access-Control-Allow-Origin
// from the request's Origin header without checking it against a list on that line. One finding
// per file, at the first.

import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import {
  ANY_ORIGIN,
  CORS_CALL,
  CREDENTIALS_ON,
  OPTIONS_END,
  ORIGIN_CHECKED,
  REFLECTED_ORIGIN,
} from './regex/cors'
import { addLineNumber } from './util/finding-id'
import { RISK_RULES } from './util/risk-scoring'

/** How many lines below a cors( call its options may run. */
const MAX_OPTION_LINES = 20

// The added lines of the cors() call opening at `start`: up to its `})`, or until an added line
// doesn't follow the one before in the new file.
const callLines = (
  added: readonly string[],
  lineNumbers: readonly number[] | undefined,
  start: number,
): string[] => {
  const lines = [added[start]]
  if (OPTIONS_END.test(added[start])) return lines

  const last = Math.min(added.length, start + MAX_OPTION_LINES + 1)
  for (let index = start + 1; index < last; index++) {
    const follows = lineNumbers?.[index] === (lineNumbers?.[index - 1] ?? Number.NaN) + 1
    if (!follows) break
    lines.push(added[index])
    if (OPTIONS_END.test(added[index])) break
  }
  return lines
}

// The text to quote when the line at `index` opens CORS to every site, else null.
const openCorsAt = ({ added, addedLineNumbers }: DiffHunks, index: number): string | null => {
  const line = added[index]
  const reflected = REFLECTED_ORIGIN.exec(line)
  if (reflected && !ORIGIN_CHECKED.test(line)) return reflected[0]

  const anyOrigin = ANY_ORIGIN.exec(line)
  if (anyOrigin && CREDENTIALS_ON.test(line)) return line.trim()

  if (!CORS_CALL.test(line)) return null

  const options = callLines(added, addedLineNumbers, index)
  const origin = options.map((option) => ANY_ORIGIN.exec(option)?.[0]).find(Boolean)
  const credentials = options.map((option) => CREDENTIALS_ON.exec(option)?.[0]).find(Boolean)
  return origin && credentials ? `cors({ ${origin}, ${credentials} })` : null
}

export const findOpenCors = (hunks: DiffHunks, filename: string): Pattern | null => {
  for (const index of hunks.added.keys()) {
    const text = openCorsAt(hunks, index)
    if (!text) continue
    const finding: Pattern = {
      ruleId: RULE_IDS.OPEN_CORS,
      severity: RISK_RULES[RULE_IDS.OPEN_CORS].severity,
      filename,
      message: `CORS open to every site with credentials in ${filename}: "${text}"`,
      evidence: hunks.added[index].trim(),
    }
    return addLineNumber(finding, hunks.addedLineNumbers?.[index])
  }

  return null
}

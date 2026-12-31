// R02: every removed or edited permission check in a file (S7.2-T15; the user, 2026-12-24).
// - A removed check gives a "removed" finding at its line in the old file.
// - A check edited in place, a removed and an added line in the same hunk that match the same
//   pattern, gives one "changed" finding at its line in the new file.
// - A check that is only added gives nothing, and neither does a moved line (matched by copy).
// - The exception: an added decorator that opens a route to everyone (`@Public()`) takes the
//   protection off it, so it's a "removed" finding, at its line in the new file.

import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { MessageFn } from '@/lib/types/diff/finding'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { AuthCheckChange, Pattern } from '@/lib/types/diff/pattern'
import { AUTH_PATTERNS } from './change-detection'
import {
  AUTH_CHECK_PATTERNS,
  OPEN_ROUTE_PATTERNS,
  REMOVED_AUTH_CHECK_PATTERNS,
} from './regex/auth-check'
import { addLineNumber, addOldLineNumber } from './util/finding-id'
import { type LineMatch, matchLine } from './util/line-match'
import { RISK_RULES } from './util/risk-scoring'

/** How far below a removed check line its throw may be and still count as the same check. */
const MAX_LINES_FROM_CHECK_TO_THROW = 3

const AUTH_CHECK_MESSAGE: Record<AuthCheckChange, MessageFn> = {
  removed: (f, m) => `Authentication/authorization check removed in ${f}: "${m}"`,
  changed: (f, m) => `Authentication/authorization logic changed in ${f}: "${m}"`,
}

const openRouteMessage: MessageFn = (f, m) =>
  `Authentication/authorization check removed in ${f}: route made public by "${m}"`

const authCheck = (
  filename: string,
  line: string,
  text: string,
  change: AuthCheckChange,
): Pattern => ({
  ruleId: RULE_IDS.AUTH_CHECK,
  severity: RISK_RULES[RULE_IDS.AUTH_CHECK].severity,
  filename,
  message: AUTH_CHECK_MESSAGE[change](filename, text),
  evidence: line.trim(),
  change,
})

// How many times each trimmed line appears, so a moved line cancels only one copy: a PR that
// removes 12 identical checks and adds one back still removes 11.
const countCopies = (lines: string[]): Map<string, number> => {
  const copies = new Map<string, number>()
  for (const line of lines) copies.set(line.trim(), (copies.get(line.trim()) ?? 0) + 1)
  return copies
}

// Uses up one copy of the line, if one is left: true when the line was moved, not removed or added.
const takeCopy = (copies: Map<string, number>, line: string): boolean => {
  const left = copies.get(line.trim()) ?? 0
  if (left === 0) return false

  copies.set(line.trim(), left - 1)
  return true
}

const countMatching = (lines: string[], regexes: readonly RegExp[]): number =>
  lines.filter((line) => regexes.some((regex) => regex.test(line))).length

// A throw edited in place (a new message, other quotes, split over lines) is removed and added
// again, so removed throws count only when the file loses more of them than it gains.
const removedThrowPatterns = ({ added, removed }: DiffHunks): readonly RegExp[] =>
  countMatching(removed, REMOVED_AUTH_CHECK_PATTERNS) >
  countMatching(added, REMOVED_AUTH_CHECK_PATTERNS)
    ? REMOVED_AUTH_CHECK_PATTERNS
    : []

/** An added line with a check, not the copy of a moved line, that an edited check can pair with. */
type AddedCheck = { index: number; hunk: number; match: LineMatch; paired: boolean }

const findAddedChecks = (hunks: DiffHunks): AddedCheck[] => {
  const removedCopies = countCopies(hunks.removed)
  return hunks.added.flatMap((line, index) => {
    if (takeCopy(removedCopies, line)) return []

    const match = matchLine(line, AUTH_PATTERNS, AUTH_CHECK_PATTERNS)
    return match ? [{ index, hunk: hunks.addedHunks?.[index] ?? 0, match, paired: false }] : []
  })
}

// The check an edited one became: the first unpaired added check in the same hunk that matches
// the same pattern. Each added check pairs at most once.
const pairEdit = (added: AddedCheck[], hunk: number, key: string): AddedCheck | undefined => {
  const edit = added.find(
    (check) => !check.paired && check.hunk === hunk && check.match.key === key,
  )
  if (edit) edit.paired = true
  return edit
}

// Each removed check, as "removed" at its old line or, when edited in place, as "changed" at
// the new line. A removed throw counts only when no removed check line comes shortly before it:
// `if (!user.hasPermission(…)) {` and its `throw new ForbiddenException(…)` are one check.
const findRemovedOrEditedChecks = (hunks: DiffHunks, filename: string): Pattern[] => {
  const addedCopies = countCopies(hunks.added)
  const addedChecks = findAddedChecks(hunks)
  const throwPatterns = removedThrowPatterns(hunks)
  const findings: Pattern[] = []
  let lastCheck = Number.NEGATIVE_INFINITY
  hunks.removed.forEach((line, index) => {
    if (takeCopy(addedCopies, line)) return

    const oldLine = hunks.removedLineNumbers?.[index]
    const position = oldLine ?? index
    const check = matchLine(line, AUTH_PATTERNS, AUTH_CHECK_PATTERNS)
    if (check) {
      lastCheck = position
      const edit = pairEdit(addedChecks, hunks.removedHunks?.[index] ?? 0, check.key)
      if (edit) {
        const addedLine = hunks.added[edit.index]
        const changed = authCheck(filename, addedLine, edit.match.text, 'changed')
        findings.push(addLineNumber(changed, hunks.addedLineNumbers?.[edit.index]))
        return
      }

      findings.push(addOldLineNumber(authCheck(filename, line, check.text, 'removed'), oldLine))
      return
    }

    const throwMatch = matchLine(line, [], throwPatterns)
    if (throwMatch && position - lastCheck > MAX_LINES_FROM_CHECK_TO_THROW) {
      findings.push(
        addOldLineNumber(authCheck(filename, line, throwMatch.text, 'removed'), oldLine),
      )
    }
  })
  return findings
}

// Each added decorator that opens a route to everyone, except the copy of a moved line: the
// route's protection is removed, though the line is added, so it has a new-file line only.
const findOpenedRoutes = (hunks: DiffHunks, filename: string): Pattern[] => {
  const removedCopies = countCopies(hunks.removed)
  return hunks.added.flatMap((line, index) => {
    if (takeCopy(removedCopies, line)) return []

    const match = matchLine(line, [], OPEN_ROUTE_PATTERNS)
    if (!match) return []

    const opened = {
      ...authCheck(filename, line, match.text, 'removed'),
      message: openRouteMessage(filename, match.text),
    }
    return [addLineNumber(opened, hunks.addedLineNumbers?.[index])]
  })
}

/** Every removed or edited check in the file, then every route opened to everyone. */
export const findAuthCheckChanges = (hunks: DiffHunks, filename: string): Pattern[] => [
  ...findRemovedOrEditedChecks(hunks, filename),
  ...findOpenedRoutes(hunks, filename),
]

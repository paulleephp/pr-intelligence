// R09: a write to window.location whose value could run script (a `javascript:` URL). A prefixed
// write (UNSAFE_NAVIGATION_PATTERNS) counts with any value that isn't a safe target. A bare
// `location = …` is often a local variable, so it counts only when its value comes from a source
// an attacker controls (S8-C10, the user, 2026-12-29): in the value itself, or one step back, when
// the value is an identifier that an earlier line of the patch assigns from a source. No deeper
// tracing. One finding per file, at the first (firstNonImportMatch).

import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { DiffHunks } from '@/lib/types/diff/hunk'
import type { Pattern } from '@/lib/types/diff/pattern'
import { ATTACKER_SOURCES } from './constants/navigation'
import {
  ATTACKER_SOURCE_PATTERNS,
  BARE_IDENTIFIER,
  BARE_LOCATION_WRITE,
  IDENTIFIER_ASSIGNMENT,
  UNSAFE_NAVIGATION_PATTERNS,
} from './regex/navigation'
import { firstNonImportMatch } from './util/first-non-import-match'
import { buildFindingObject } from './util/regex-finding'

const hasSource = (value: string): boolean =>
  ATTACKER_SOURCES.some((source) => value.includes(source)) ||
  ATTACKER_SOURCE_PATTERNS.some((pattern) => pattern.test(value))

// Where each line sits in the new file, so "earlier" can be compared. Without line numbers, every
// unchanged line comes first and the added lines follow in their order.
const addedPosition = (hunks: DiffHunks, index: number): number =>
  hunks.addedLineNumbers ? (hunks.addedLineNumbers[index] ?? 0) : index

const contextPosition = (hunks: DiffHunks, index: number): number =>
  hunks.addedLineNumbers ? (hunks.contextLineNumbers?.[index] ?? 0) : -1

/** Each name assigned from a source, with the earliest position that assigns it. */
type SourceNames = Map<string, number>

// One pass over the file's added and unchanged lines (S8-C10), so each bare write is a lookup and
// a file with many of them stays linear (kimchi, #289).
const sourceNames = (hunks: DiffHunks): SourceNames => {
  const names: SourceNames = new Map()
  // Adds each identifier the line assigns from a source to `names`, keeping the earliest position
  // seen for it: `const target = decodeURI(h)` at line 4 records target → 4.
  const record = (line: string, position: number): void => {
    const assignments = line.matchAll(IDENTIFIER_ASSIGNMENT)
    for (const { groups } of assignments) {
      if (!groups || !hasSource(groups.value)) continue

      const earliest = names.get(groups.name) ?? Number.POSITIVE_INFINITY
      names.set(groups.name, Math.min(earliest, position))
    }
  }

  for (const [i, line] of hunks.context.entries()) {
    record(line, contextPosition(hunks, i))
  }
  for (const [i, line] of hunks.added.entries()) {
    record(line, addedPosition(hunks, i))
  }
  return names
}

// A bare `location = …` on the added line at `index` that R09 counts: the text to quote, or null.
// It counts when its value holds a source itself, or is an identifier that an earlier line of the
// file assigns from a source (one step back, from getSourceNames). Any other bare write is left
// alone, as `location` is often a local variable.
const bareWriteMatch = (
  hunks: DiffHunks,
  index: number,
  getSourceNames: () => SourceNames,
): string | null => {
  const write = BARE_LOCATION_WRITE.exec(hunks.added[index])
  if (!write?.groups) return null

  const { value } = write.groups
  if (hasSource(value)) return write[0]

  const name = BARE_IDENTIFIER.exec(value)?.groups?.name
  if (name === undefined) return null

  const assignedAt = getSourceNames().get(name)
  const fromSource = assignedAt !== undefined && assignedAt < addedPosition(hunks, index)
  return fromSource ? write[0] : null
}

const prefixedWriteMatch = (line: string): string | null =>
  UNSAFE_NAVIGATION_PATTERNS.map((pattern) => pattern.exec(line)?.[0]).find(Boolean) ?? null

export const findUnsafeNavigation = (hunks: DiffHunks, filename: string): Pattern | null => {
  let names: SourceNames | undefined
  const getSourceNames = (): SourceNames => {
    names ??= sourceNames(hunks)
    return names
  }

  const unsafeNavigationIn = (line: string, index: number): string | null =>
    prefixedWriteMatch(line) ?? bareWriteMatch(hunks, index, getSourceNames)
  const hit = firstNonImportMatch(hunks.added, unsafeNavigationIn, hunks.addedLineNumbers)
  if (!hit) return null

  return buildFindingObject(hunks, filename, {
    hit,
    ruleId: RULE_IDS.UNSAFE_NAVIGATION,
    buildMessage: (f, m) =>
      `Unsafe navigation: window.location assigned from a dynamic value in ${f}: "${m}"`,
  })
}

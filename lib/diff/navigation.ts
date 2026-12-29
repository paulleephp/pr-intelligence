// R09: a write to window.location whose value could run script (a `javascript:` URL). A prefixed
// write (UNSAFE_NAVIGATION_PATTERNS) counts with any value that isn't a safe target. A bare
// `location = …` is often a local variable, so it counts only when its value comes from a source
// an attacker controls (S8-C10, the user, 2026-12-29): in the value itself, or one step back, when
// the value is an identifier that an earlier line of the patch assigns from a source. No deeper
// tracing. One finding per file, at the first (firstUse).
import type { DiffHunks } from '@/types/diff/hunk'
import type { Pattern } from '@/types/diff/pattern'
import { ATTACKER_SOURCES } from './constants/navigation'
import {
  ATTACKER_SOURCE_PATTERNS,
  BARE_IDENTIFIER,
  BARE_LOCATION_WRITE,
  IDENTIFIER_ASSIGNMENT,
  UNSAFE_NAVIGATION_PATTERNS,
} from './regex/navigation'
import { firstUse } from './util/first-use'
import { findingAt } from './util/regex-finding'

const hasSource = (value: string): boolean =>
  ATTACKER_SOURCES.some((source) => value.includes(source)) ||
  ATTACKER_SOURCE_PATTERNS.some((pattern) => pattern.test(value))

// The added and unchanged lines before the added line at `index` in the new file. Without line
// numbers, every unchanged line and the added lines before it.
const earlierLines = (hunks: DiffHunks, index: number): string[] => {
  const writeLine = hunks.addedLineNumbers?.[index]
  if (writeLine === undefined) return [...hunks.context, ...hunks.added.slice(0, index)]

  const before = (lines: readonly string[], numbers?: readonly number[]): string[] =>
    lines.filter((_, i) => (numbers?.[i] ?? 0) < writeLine)
  return [
    ...before(hunks.context, hunks.contextLineNumbers),
    ...before(hunks.added, hunks.addedLineNumbers),
  ]
}

const assignedFromSource = (lines: readonly string[], name: string): boolean =>
  lines.some((line) =>
    Array.from(line.matchAll(IDENTIFIER_ASSIGNMENT)).some(
      ({ groups }) => groups?.name === name && hasSource(groups.value),
    ),
  )

const bareWriteMatch = (hunks: DiffHunks, index: number): string | null => {
  const write = BARE_LOCATION_WRITE.exec(hunks.added[index])
  if (!write?.groups) return null

  const { value } = write.groups
  if (hasSource(value)) return write[0]

  const name = BARE_IDENTIFIER.exec(value)?.groups?.name
  const fromSource = name !== undefined && assignedFromSource(earlierLines(hunks, index), name)
  return fromSource ? write[0] : null
}

const prefixedWriteMatch = (line: string): string | null =>
  UNSAFE_NAVIGATION_PATTERNS.map((pattern) => pattern.exec(line)?.[0]).find(Boolean) ?? null

export const findUnsafeNavigation = (hunks: DiffHunks, filename: string): Pattern | null => {
  const matchOf = (line: string, index: number): string | null =>
    prefixedWriteMatch(line) ?? bareWriteMatch(hunks, index)
  const hit = firstUse(hunks.added, matchOf, hunks.addedLineNumbers)
  if (!hit) return null

  return findingAt(
    hunks,
    filename,
    hit,
    'R09',
    (f, m) => `Unsafe navigation: window.location assigned from a dynamic value in ${f}: "${m}"`,
  )
}

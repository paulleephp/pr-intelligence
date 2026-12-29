import type { AssignedName } from '@/lib/types/diff/secret'
import { ASSIGNED_NAME } from '../regex/secret/names'

// A type alias, as in `type Secret = "a" | "b"`, isn't a secret: the word before the name is
// `type`, followed by whitespace.
const isTypeAlias = (line: string, nameStart: number): boolean => {
  const before = line.slice(0, nameStart)
  const trimmed = before.trimEnd()
  return trimmed.length < before.length && /\btype$/i.test(trimmed)
}

// Every name on the line assigned a hard-coded value, lowercased, with its value (quotes kept).
// These are what the R03 name rules check. A type alias is skipped.
//   `const GH_TOKEN = "abcd1234";` gives [{ name: 'gh_token', value: '"abcd1234"' }]
//   `const gh_token = process.env.GH_TOKEN;` gives []
export const findAssignedNames = (line: string): AssignedName[] => {
  const found: AssignedName[] = []
  for (const { groups, index } of line.matchAll(ASSIGNED_NAME)) {
    if (!groups || isTypeAlias(line, index)) continue
    found.push({ name: groups.name.toLowerCase(), value: groups.value })
  }
  return found
}

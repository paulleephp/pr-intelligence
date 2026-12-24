// What the message names instead of the rule's condition (S7.2-T19): the area a flagged line is
// in, with no claim about what is wrong. "Authentication check potentially removed" says what we
// think; "authentication and authorization" only says where to look.

/** The area of each rule Part 2 asks about. */
export const AREAS: Readonly<Record<string, string>> = {
  R002: 'authentication and authorization',
  R012: 'cryptography',
  R013: 'password hashing',
  R015: 'redirects and navigation',
  R016: 'code execution and HTML rendering',
}

export const areaOf = (ruleId: string): string => {
  const area = AREAS[ruleId]
  if (!area) throw new Error(`No area for ${ruleId}: add it to part2/areas.ts`)
  return area
}

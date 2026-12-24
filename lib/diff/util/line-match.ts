import { verboseRegex } from '../regex/verbose'

// A pattern that is a single word (letters, digits, `_`), so it's matched as a whole word.
//   Matches: `md5`  Doesn't match: `pbkdf2Sync(`  (rules.R012.test.ts, rules.R013.test.ts)
const WORD_PATTERN = /^\w+$/

const lineMatches = (lowerLine: string, pattern: string): boolean => {
  const lowerPattern = pattern.toLowerCase()
  if (WORD_PATTERN.test(lowerPattern)) {
    // The word as a whole word, so `des` isn't found in `description`.
    //   Matches: `des` in `createCipheriv("des-ede3-cbc", …)`
    //   Doesn't match: `des` in `item.description`  (rules.R012.test.ts)
    return verboseRegex`\b ${lowerPattern} \b`.test(lowerLine)
  }
  return lowerLine.includes(lowerPattern)
}

/** What matched a line: which pattern (`key`), and the text to quote in the message. */
export type LineMatch = { key: string; text: string }

// The first plain pattern found in the line, else the first matching regex and the text it found.
export const matchLine = (
  line: string,
  patterns: readonly string[],
  regexes: readonly RegExp[],
): LineMatch | null => {
  const lowerLine = line.toLowerCase()
  for (const pattern of patterns) {
    if (lineMatches(lowerLine, pattern)) return { key: pattern, text: pattern }
  }
  for (const regex of regexes) {
    const regexMatch = regex.exec(line)
    if (regexMatch) return { key: regex.source, text: regexMatch[0].trim() }
  }
  return null
}

// The text to quote for the first match in the line, as matchLine finds it.
export const findMatch = (
  line: string,
  patterns: readonly string[],
  regexes: readonly RegExp[],
): string | null => matchLine(line, patterns, regexes)?.text ?? null

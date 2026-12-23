// Reads the verdict word from the first line of Claude's plain-text answer.
import { VERDICTS, type Verdict } from './types'

// "unclear" is #205's word for the same verdict, so it's accepted too.
const ALIASES: Partial<Record<string, Verdict>> = { unclear: 'unclear-from-diff' }

// Quotes, bold, a full stop or a colon a model may put around the verdict word.
const WRAPPING = new Set(['"', "'", '*', '`', '.', ':'])

const unwrap = (word: string): string => {
  let start = 0
  let end = word.length
  while (start < end && WRAPPING.has(word[start])) start++
  while (end > start && WRAPPING.has(word[end - 1])) end--
  return word.slice(start, end)
}

/** The verdict word on the first line; anything else is invalid output. */
export const parseVerdict = (
  text: string,
): { verdict: Verdict | 'invalid'; explanation: string } => {
  const [first = '', ...rest] = text.trim().split('\n')
  const word = unwrap(first.trim().toLowerCase())
  const verdict = VERDICTS.find((v) => v === word) ?? ALIASES[word] ?? 'invalid'
  return { verdict, explanation: (verdict === 'invalid' ? text : rest.join('\n')).trim() }
}

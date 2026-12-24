// Reads Claude's JSON answer for one PR (S7.2-T19): one verdict and explanation per finding id.
// A finding with no usable entry is invalid on its own; an answer that isn't JSON of this shape
// makes every finding of the PR invalid, with the whole answer kept as the explanation.
import { z } from 'zod'
import { type Answer, VERDICTS, type Verdict } from './types'

// "unclear" is #205's word for the same verdict, so it's accepted too.
const ALIASES: Partial<Record<string, Verdict>> = { unclear: 'unclear-from-diff' }

const responseSchema = z.object({
  findings: z.array(
    z.object({ id: z.string(), verdict: z.string(), explanation: z.string().optional() }),
  ),
})

// Claude may put the JSON in a ```json fence or say a word before it: take the outer braces.
const jsonOf = (text: string): unknown => {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end < start) return undefined
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return undefined
  }
}

const toVerdict = (word: string): Verdict | 'invalid' => {
  const lower = word.trim().toLowerCase()
  return VERDICTS.find((v) => v === lower) ?? ALIASES[lower] ?? 'invalid'
}

/** Each id's answer; an id the response leaves out, or a verdict it misspells, is invalid. */
export const parseAnswers = (text: string, ids: string[]): Record<string, Answer> => {
  const parsed = responseSchema.safeParse(jsonOf(text))
  if (!parsed.success) {
    const explanation = text.trim()
    return Object.fromEntries(
      ids.map((id) => [id, { verdict: 'invalid', ...(explanation && { explanation }) }]),
    )
  }
  const byId = new Map(parsed.data.findings.map((finding) => [finding.id, finding]))
  return Object.fromEntries(
    ids.map((id): [string, Answer] => {
      const finding = byId.get(id)
      if (!finding) return [id, { verdict: 'invalid', explanation: 'No answer for this finding.' }]
      const explanation = finding.explanation?.trim()
      return [id, { verdict: toVerdict(finding.verdict), ...(explanation && { explanation }) }]
    }),
  )
}

// Fixtures for "Ask Claude" (S7-T1, S7-T5). buildAskClaude is pure and takes findings as input,
// so they're written by hand: each points at one added line of a hand-written patch.
import { buildAskClaude } from '@/lib/llm/ask-claude'
import { SNIPPET_CONTEXT, WHOLE_PATCH_LIMIT } from '@/lib/llm/constants'
import { systemPrompt } from '@/lib/llm/prompt'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { AskClaude } from '@/lib/types/llm/ask-claude'
import type { PrRequest } from '@/lib/types/llm/message'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { MOCK_SECRETS } from './rules'

/** A line every secret detector knows by its format, whatever it's called. */
export const SECRET_LINE = `const id = '${MOCK_SECRETS.awsAccessKey}'`

/** An added line other-files.ts shows as context: it looks like an access check. */
export const AUTH_LINE = '  @Authorize(globalClaim(Edit))'

/**
 * A patch of one hunk that only adds `lines`, starting at line 1. GitHub may put a line of code
 * after a hunk header's line numbers; `headerContext` stands in for it.
 */
export const added = (lines: string[], headerContext = ''): string => {
  let header = `@@ -0,0 +1,${lines.length} @@`
  if (headerContext) header += ` ${headerContext}`

  const addedLines = lines.map((line) => `+${line}`)
  return [header, ...addedLines].join('\n')
}

/**
 * `count` lines of ordinary code, `const tag0 = 0`, `const tag1 = 1` and so on, so a test can
 * look for a given one in the prompt.
 */
export const plain = (tag: string, count: number): string[] => {
  const lines: string[] = []
  for (let i = 0; i < count; i++) {
    lines.push(`const ${tag}${i} = ${i}`)
  }
  return lines
}

/** A modified file as GitHub lists it; with no patch, as for a file GitHub leaves out. */
export const file = (filename: string, patch = '', additions = 1): ChangedFile => ({
  filename,
  status: 'modified',
  additions,
  deletions: 0,
  patch,
})

/**
 * A finding of `ruleId` on line `line` of `filename`, or on no line, like R01's. Without an id the
 * analysis names a finding `rule:file`, so give one where a file has several of one rule.
 */
export const finding = (ruleId: string, filename: string, line?: number, id?: string): Pattern => {
  const pattern: Pattern = {
    ruleId,
    severity: 'high',
    filename,
    message: `${ruleId} message, never sent`,
  }
  if (line !== undefined) pattern.line = line
  if (id) pattern.id = id
  return pattern
}

// A tenth of the limit in lines: 2,000 plain lines of about 20 characters make a patch of about
// 40,000, twice the 20,000 a PR's patches may add up to and still go whole.
const BIG_FILE_LINES = WHOLE_PATCH_LIMIT / 10

/** A file whose patch alone is over the whole-patch limit: with it, a PR goes as snippets. */
export const BIG_FILE = file('src/big.ts', added(plain('big', BIG_FILE_LINES)))

/** The PR's own text and its repository, as pulls.get gives them. */
export interface PullOptions {
  title?: string
  body?: string | null
  isPrivate?: boolean
}

/** "Ask Claude" for a PR with these files and findings. */
export const ask = (
  files: ChangedFile[],
  findings: Pattern[],
  { title = 'Tidy up redirects', body = null, isPrivate = false }: PullOptions = {},
): AskClaude => {
  const pull = { title, body }
  return buildAskClaude(pull, files, findings, isPrivate)
}

/** The prompt, or a failed test saying why there is none. */
export const promptOf = (result: AskClaude): string => {
  if (!('prompt' in result)) throw new Error(`no prompt: ${result.reason}`)
  return result.prompt
}

/** The request Claude reads: the prompt is the instructions, then the request as JSON. */
export const requestOf = (result: AskClaude): PrRequest => {
  const prompt = promptOf(result)
  // "Ask Claude" asks for a plain-text answer (prompt 7, S7-T3).
  const instructions = systemPrompt({ answerFormat: 'plain-text', context: SNIPPET_CONTEXT })
  if (!prompt.startsWith(instructions))
    throw new Error("the prompt doesn't start with the instructions")

  const json = prompt.slice(instructions.length)
  return JSON.parse(json)
}

/** Each finding's outcome, by the finding's id. */
export const outcomes = (result: AskClaude): Record<string, string> => {
  const outcomeById: Record<string, string> = {}
  for (const { id, outcome } of result.findings) {
    outcomeById[id] = outcome
  }
  return outcomeById
}

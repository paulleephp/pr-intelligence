// Fixtures for "Ask Claude" (S7-T1, S7-T5). buildAskClaude is pure and takes findings as input,
// so they're written by hand: each points at one added line of a hand-written patch.
import { buildAskClaude } from '@/lib/llm/ask-claude'
import { SNIPPET_CONTEXT, WHOLE_PATCH_LIMIT } from '@/lib/llm/constants'
import { systemPrompt } from '@/lib/llm/prompt'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { AskClaude } from '@/lib/types/llm/ask-claude'
import type { PrRequest } from '@/lib/types/llm/message'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { FAKE } from './rules'

/** A line every secret detector knows by its format, whatever it's called. */
export const SECRET_LINE = `const id = '${FAKE.awsAccessKey}'`

/** An added line other-files.ts shows as context: it looks like an access check. */
export const AUTH_LINE = '  @Authorize(globalClaim(Edit))'

/** An added-only hunk starting at line 1, with GitHub's optional header context. */
export const added = (lines: string[], headerContext = '') =>
  [
    `@@ -0,0 +1,${lines.length} @@${headerContext && ` ${headerContext}`}`,
    ...lines.map((l) => `+${l}`),
  ].join('\n')

/** `count` plain added lines named after `tag`, so a test can look for them in the prompt. */
export const plain = (tag: string, count: number) =>
  Array.from({ length: count }, (_, i) => `const ${tag}${i} = ${i}`)

export const file = (filename: string, patch = '', additions = 1): ChangedFile => ({
  filename,
  status: 'modified',
  additions,
  deletions: 0,
  ...(patch && { patch }),
})

/** Without an id, the analysis names a finding `rule:file`; give one where a file has several. */
export const finding = (ruleId: string, filename: string, line?: number, id?: string): Pattern => ({
  ruleId,
  severity: 'high',
  filename,
  message: `${ruleId} message, never sent`,
  ...(line !== undefined && { line }),
  ...(id && { id }),
})

/** A listed file whose patch alone is over the whole-patch limit, so the PR goes as snippets. */
export const BIG_FILE = file('src/big.ts', added(plain('big', WHOLE_PATCH_LIMIT / 10)))

export interface PullOptions {
  title?: string
  body?: string | null
  isPrivate?: boolean
}

export const ask = (
  files: ChangedFile[],
  findings: Pattern[],
  { title = 'Tidy up redirects', body = null, isPrivate = false }: PullOptions = {},
): AskClaude => buildAskClaude({ title, body }, files, findings, isPrivate)

/** The prompt, or a failed test saying why there is none. */
export const promptOf = (result: AskClaude): string => {
  if (!('prompt' in result)) throw new Error(`no prompt: ${result.reason}`)
  return result.prompt
}

/** The JSON after the instructions, as Claude reads it. */
export const requestOf = (result: AskClaude): PrRequest =>
  JSON.parse(promptOf(result).slice(systemPrompt({ context: SNIPPET_CONTEXT }).length))

/** Each finding's outcome, by its id. */
export const outcomes = (result: AskClaude): Record<string, string> =>
  Object.fromEntries(result.findings.map(({ id, outcome }) => [id, outcome]))

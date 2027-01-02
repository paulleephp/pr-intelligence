/**
 * The prompt templates in lib/llm/templates/: each file's gaps, its header, and every way the code
 * fills them. fillTemplate throws on a gap with no value or a value with no gap, so a prompt that
 * builds on every path shows the code and the templates agree. The wording itself is pinned in
 * llm.prompt.unchanged.test.ts.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SNIPPET_CONTEXT } from '@/lib/llm/constants'
import { type AnswerFormat, systemPrompt } from '@/lib/llm/prompt'
import { generalReviewMessage } from '@/lib/llm/prompt-general'
import type { GeneralReviewRequest } from '@/lib/types/llm/message'

const TEMPLATES_DIR = join(process.cwd(), 'lib/llm/templates')

// Each template and the gaps it has, in order of first use.
const TEMPLATE_GAPS: Readonly<Record<string, readonly string[]>> = {
  'findings-intro.txt': ['perAreaCap', 'inHunkReach', 'context'],
  'findings-per-area-cap.txt': ['maxPerArea'],
  'findings-verdicts.txt': [],
  'findings-answer-json.txt': ['maxExplanationWords'],
  'findings-answer-plain-text.txt': ['maxExplanationWords'],
  'general-review.txt': ['flagged', 'maxExplanationWords'],
  'general-flagged-held-back.txt': [],
  'general-flagged-nothing.txt': [],
}

const GAP = /\{\{(\w+)\}\}/g
const MAX_PER_AREA = 7
const EMPTY_REQUEST: GeneralReviewRequest = {
  pr: {},
  patches: [],
}

const readTemplate = (name: string): string => readFileSync(join(TEMPLATES_DIR, name), 'utf8')

const getGaps = (file: string): string[] => {
  const names = [...file.matchAll(GAP)].map(([, name]) => name)

  return [...new Set(names)]
}

const getHeader = (file: string): string[] => {
  const lines = file.split('\n')

  return lines.slice(0, lines.indexOf(''))
}

const FINDINGS_PATHS: readonly [AnswerFormat, number | undefined][] = [
  ['json', MAX_PER_AREA],
  ['json', undefined],
  ['plain-text', MAX_PER_AREA],
  ['plain-text', undefined],
]

describe('the prompt template files', () => {
  it('are the templates listed here, and no others', () => {
    const files = readdirSync(TEMPLATES_DIR).sort()

    expect(files).toEqual(Object.keys(TEMPLATE_GAPS).sort())
  })

  it.each(Object.entries(TEMPLATE_GAPS))('%s has the gaps %j', (name, gaps) => {
    expect(getGaps(readTemplate(name))).toEqual(gaps)
  })

  it.each(Object.keys(TEMPLATE_GAPS))(
    '%s says in its header what it is and to bump the version',
    (name) => {
      const header = getHeader(readTemplate(name))

      expect(header.length).toBeGreaterThan(0)
      expect(header.every((line) => line.startsWith('// '))).toBe(true)
      expect(header.join(' ')).toContain('raise its version in PROMPT_VERSIONS')
    },
  )

  it.each(Object.keys(TEMPLATE_GAPS))('%s has LF line ends and one final newline', (name) => {
    const file = readTemplate(name)

    expect(file).not.toContain('\r')
    expect(file.endsWith('\n')).toBe(true)
    expect(file.endsWith('\n\n')).toBe(false)
  })
})

describe('every way the code fills the templates', () => {
  it.each(FINDINGS_PATHS)(
    'builds the %s findings prompt with a per-area cap of %s',
    (answerFormat, maxPerArea) => {
      const prompt = systemPrompt({ answerFormat, context: SNIPPET_CONTEXT, maxPerArea })

      expect(prompt).not.toMatch(GAP)
      expect(prompt.includes(`at most ${MAX_PER_AREA} per area`)).toBe(maxPerArea !== undefined)
    },
  )

  it.each([true, false])('builds the general review with findings held back: %s', (heldBack) => {
    const message = generalReviewMessage(EMPTY_REQUEST, heldBack)

    expect(message).not.toMatch(GAP)
    expect(message.includes('none could be sent here')).toBe(heldBack)
    expect(message.includes('flagged no lines')).toBe(!heldBack)
  })
})

describe('a change to a template file alone', () => {
  afterEach(() => {
    vi.doUnmock('@/lib/llm/templates/findings-verdicts.txt?raw')
    vi.resetModules()
  })

  it('changes the prompt, with no change to the code', async () => {
    const edited = readTemplate('findings-verdicts.txt').replace(
      'Prefer this over guessing.',
      'Say so.',
    )
    vi.doMock('@/lib/llm/templates/findings-verdicts.txt?raw', () => ({ default: edited }))
    vi.resetModules()
    const { systemPrompt: editedPrompt } = await import('@/lib/llm/prompt')

    const prompt = editedPrompt({ answerFormat: 'plain-text', context: SNIPPET_CONTEXT })

    expect(prompt).toContain('Say so.')
    expect(prompt).not.toContain('Prefer this over guessing.')
  })
})

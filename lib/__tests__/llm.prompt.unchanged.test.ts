/**
 * Each "Ask Claude" prompt is pinned byte for byte to its version in PROMPT_VERSIONS: a change to
 * its text fails here until the version goes up and the hash is measured again. The eval's JSON
 * prompt has its own check in llm.prompt.test.ts.
 */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { SNIPPET_CONTEXT } from '@/lib/llm/constants'
import { PROMPT_VERSIONS, systemPrompt } from '@/lib/llm/prompt'
import { generalReviewMessage } from '@/lib/llm/prompt-general'
import type { GeneralReviewRequest } from '@/lib/types/llm/message'
import { added, ask, file, finding, requestOf } from './fixtures/ask-claude'

const getSha256 = (text: string): string => createHash('sha256').update(text).digest('hex')

const EMPTY_REQUEST: GeneralReviewRequest = {
  pr: {},
  patches: [],
}

// The SHA-256 of each prompt at the versions below, measured from the code.
const PINNED_VERSIONS = { findings: '8', general: '2' }
const PROMPT_SHA256 = {
  findings: '6a3f579c7215e31817171f3b2c1b6b63f70d89400269f71d96467905f8dc4a57',
  generalNothing: '67abcddc0a8e3e1d9772c24ce0d8ec12de982c5c8c7d7262bf4ad978a3da482c',
  generalHeldBack: '375c9cba64c7c5326054283c534fad47b7d6272779059d5cb33d1001576c671e',
}

const getFindingsPrompt = () =>
  systemPrompt({ answerFormat: 'plain-text', context: SNIPPET_CONTEXT })

describe('the "Ask Claude" prompts at their pinned versions', () => {
  it('pins the versions the hashes were measured at', () => {
    expect(PROMPT_VERSIONS['plain-text']).toBe(PINNED_VERSIONS.findings)
    expect(PROMPT_VERSIONS['general-review']).toBe(PINNED_VERSIONS.general)
  })

  it(`keeps the findings prompt (${PINNED_VERSIONS.findings}) byte for byte`, () => {
    expect(getSha256(getFindingsPrompt())).toBe(PROMPT_SHA256.findings)
  })

  it.each([
    ['nothing was flagged', false, PROMPT_SHA256.generalNothing],
    ['every finding was held back', true, PROMPT_SHA256.generalHeldBack],
  ])(
    `keeps the general review prompt (${PINNED_VERSIONS.general}) byte for byte when %s`,
    (_, heldBack, sha256) => {
      expect(getSha256(generalReviewMessage(EMPTY_REQUEST, heldBack))).toBe(sha256)
    },
  )
})

// The file list was dropped: it gave only line counts, and the patches already name the files.
describe('the prompts without a file list', () => {
  it.each([
    ['the findings prompt', getFindingsPrompt],
    ['the eval prompt', () => systemPrompt({ answerFormat: 'json', context: SNIPPET_CONTEXT })],
    ['the general review', () => generalReviewMessage(EMPTY_REQUEST, false)],
    ['the held-back general review', () => generalReviewMessage(EMPTY_REQUEST, true)],
  ])('%s never mentions changedFiles', (_, getPrompt) => {
    expect(getPrompt()).not.toContain('changedFiles')
  })

  // A file with no patch and no finding was named only in the file list.
  it('leaves a file with no patch and no finding out of the findings request', () => {
    const flagged = file('src/redirect.ts', added(['window.location.href = next']))
    const request = requestOf(
      ask([flagged, file('src/huge.ts')], [finding('R07', flagged.filename, 1)]),
    )

    expect(request).not.toHaveProperty('changedFiles')
    expect(JSON.stringify(request)).toContain('src/redirect.ts')
    expect(JSON.stringify(request)).not.toContain('src/huge.ts')
  })
})

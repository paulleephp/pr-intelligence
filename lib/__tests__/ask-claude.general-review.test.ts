/**
 * "Ask Claude" with no finding that can be sent (S8-C18; the user, 2026-12-30): a general review
 * of the PR's JS/TS patches, whole, without tests, config or anything that may hold a secret. The
 * size limit: ask-claude.general-review-limit.test.ts. Code: lib/llm/general-review.ts.
 */
import { describe, expect, it } from 'vitest'
import { promptVersionOf, toPreview } from '@/lib/llm/ask-claude'
import { added, ask, file, finding, plain, promptOf, SECRET_LINE } from './fixtures/ask-claude'
import { getGeneralRequest, getNotIncluded, getPatchedFiles } from './fixtures/general-review'

const API = file('src/api.ts', added(plain('api', 3)))
const VIEW = file('src/view.tsx', added(plain('view', 2)))
const TEST = file('src/api.test.ts', added(plain('testOnly', 2)))
const CONFIG = file('vite.config.ts', added(plain('configOnly', 2)))
const NO_PATCH = file('src/huge.ts')
const SECRET = file('src/keys.ts', added([SECRET_LINE]))
const HASH = file('src/hash.ts', added(['const digest = md5(password)']))

describe('the general review, for a PR with no findings', () => {
  const result = ask([API, TEST, VIEW, CONFIG], [])
  const prompt = promptOf(result)

  it('sends every JS/TS patch, whole, in the PR order', () => {
    expect(result).toMatchObject({ mode: 'general-review', findings: [] })
    expect(getPatchedFiles(result)).toEqual(['src/api.ts', 'src/view.tsx'])
    expect(getGeneralRequest(result).patches[0]).toEqual({ file: 'src/api.ts', text: API.patch })
  })

  it('sends no test or config file, and lists none of them as left out', () => {
    expect(prompt).not.toContain('testOnly')
    expect(prompt).not.toContain('configOnly')
    expect(prompt).not.toContain('api.test.ts')
    expect(getNotIncluded(result)).toEqual([])
  })

  it(`opens with "flagged no lines", and names no rule or severity`, () => {
    expect(prompt).toContain('flagged no lines in it for a closer look.')
    expect(prompt).toContain(`That doesn't mean the changes are safe`)
    expect(prompt).not.toMatch(/\bR\d\d\b|critical|high|medium/)
  })

  it('holds the PR text and file list, and no findings', () => {
    const request = getGeneralRequest(result)

    expect(Object.keys(request)).toEqual(['pr', 'changedFiles', 'patches'])
    expect(request.pr.title).toBe('Tidy up redirects')
    expect(request.changedFiles.map(({ file }) => file)).toEqual(['src/api.ts', 'src/view.tsx'])
  })

  it('has its own prompt version, 1', () => {
    expect(promptVersionOf('general-review')).toBe('1')
    expect(promptVersionOf('findings')).toBe('7')
  })

  it('shows the browser the mode, but no code', () => {
    const preview = toPreview(result)

    expect(preview).toMatchObject({ available: true, mode: 'general-review' })
    expect(JSON.stringify(preview)).not.toContain('api0')
  })
})

describe('the general review, when every finding is held back', () => {
  // A finding in a test file can't be sent.
  const result = ask([TEST, API], [finding('R09', 'src/api.test.ts', 1)])

  it('says lines were flagged, but none could be sent here', () => {
    expect(result).toMatchObject({ mode: 'general-review' })
    expect(promptOf(result)).toContain('flagged lines in it for a closer look, but none could')
    expect(result.findings).toEqual([expect.objectContaining({ outcome: 'excluded-test' })])
  })
})

describe('what decides the mode', () => {
  it('builds the findings prompt, as before, when a finding can be sent', () => {
    expect(ask([HASH, API], [finding('R06', 'src/hash.ts', 1)])).toMatchObject({
      mode: 'findings',
    })
  })

  it('still refuses a private repository', () => {
    expect(ask([API], [], { isPrivate: true })).toEqual({ reason: 'private-repo', findings: [] })
  })

  it('says nothing-eligible when no JS/TS patch can be sent', () => {
    expect(ask([TEST, CONFIG, NO_PATCH], [])).toEqual({
      reason: 'nothing-eligible',
      findings: [],
    })
  })
})

describe('the files a general review leaves out', () => {
  it('never sends a patch that may hold a secret, and lists it by name', () => {
    const result = ask([SECRET, API], [])

    expect(promptOf(result)).not.toContain(SECRET_LINE)
    expect(getNotIncluded(result)).toEqual([{ file: 'src/keys.ts', reason: 'may hold a secret' }])
    expect(getGeneralRequest(result).notIncluded).toEqual(getNotIncluded(result))
  })

  it('lists a file with a held-back secret finding by name only', () => {
    const result = ask([SECRET, API], [finding('R03', 'src/keys.ts', 1)])
    const request = getGeneralRequest(result)

    expect(getNotIncluded(result)).toEqual([{ file: 'src/keys.ts', reason: 'may hold a secret' }])
    expect(request.changedFiles.map(({ file }) => file)).toEqual(['src/api.ts'])
    expect(promptOf(result)).not.toContain(SECRET_LINE)
  })

  it('lists a JS/TS file GitHub sent no patch for', () => {
    const result = ask([NO_PATCH, API], [])

    expect(getNotIncluded(result)).toEqual([
      { file: 'src/huge.ts', reason: 'no patch from GitHub' },
    ])
  })

  it('leaves the list out of the preview when nothing was left out', () => {
    expect(toPreview(ask([API], []))).not.toHaveProperty('notIncluded')
  })
})

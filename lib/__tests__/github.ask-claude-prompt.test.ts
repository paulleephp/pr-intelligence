/**
 * getAskClaudePrompt (lib/github/pr-metadata/ask-claude.ts, S7-T3): the prompt the route sends,
 * built from GitHub's data on our server. A private repository and a PR over the file limit are
 * refused before any file is fetched. Only @octokit/rest is mocked (./mocks/octokit.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HTTP_STATUS } from '@/lib/constants'
import { GITHUB_ERROR_MESSAGES, MAX_CHANGED_FILES } from '@/lib/github/constants'
import { getAskClaudePrompt } from '@/lib/github/pr-metadata/ask-claude'
import { MAX_PROMPT_BYTES, SNIPPET_CONTEXT } from '@/lib/llm/constants'
import { systemPrompt } from '@/lib/llm/prompt'
import type { RawFile } from './mocks/octokit'

const { mockOctokit, mockPullsGet, mockListFiles, rawFile, serveFiles } = await vi.hoisted(
  () => import('./mocks/octokit'),
)

vi.mock('@octokit/rest', () => ({ Octokit: mockOctokit }))

/** A file with one finding "Ask Claude" sends: a weak hash. */
const hashFile = (filename = 'src/hash.ts'): RawFile => ({
  filename,
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -0,0 +1 @@\n+const digest = md5(password)',
})

/** `count` files with no findings, so nothing can be sent. */
const plainFiles = (count: number): RawFile[] => Array.from({ length: count }, (_, i) => rawFile(i))

const getPrompt = () => getAskClaudePrompt('owner', 'repo', 123)

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  mockPullsGet.mockReset()
  mockListFiles.mockReset()
  vi.restoreAllMocks()
})

describe('getAskClaudePrompt', () => {
  it('gives the prompt, its sizes and version 8, and nothing else', async () => {
    serveFiles([hashFile()])

    const result = await getPrompt()
    if (!('prompt' in result)) throw new Error(`no prompt: ${JSON.stringify(result)}`)

    expect(Object.keys(result).sort()).toEqual([
      'prompt',
      'promptBytes',
      'promptChars',
      'promptVersion',
    ])
    expect(result.promptVersion).toBe('8')
    expect(result.promptChars).toBe(result.prompt.length)
    expect(result.promptBytes).toBe(new TextEncoder().encode(result.prompt).length)
  })

  it('builds the plain-text prompt from the changed code', async () => {
    serveFiles([hashFile()])

    const result = await getPrompt()
    const prompt = 'prompt' in result ? result.prompt : ''

    expect(
      prompt.startsWith(systemPrompt({ answerFormat: 'plain-text', context: SNIPPET_CONTEXT })),
    ).toBe(true)
    expect(prompt).toContain('md5(password)')
  })

  it('refuses a private repository without fetching a single file', async () => {
    serveFiles([hashFile()], { isPrivate: true })

    expect(await getPrompt()).toEqual({ reason: 'private-repo' })
    expect(mockPullsGet).toHaveBeenCalledTimes(1)
    expect(mockListFiles).not.toHaveBeenCalled()
  })

  // The private check comes first, so its own reason wins.
  it('refuses a private repository even over the file limit', async () => {
    serveFiles(plainFiles(MAX_CHANGED_FILES + 1), { isPrivate: true })

    expect(await getPrompt()).toEqual({ reason: 'private-repo' })
  })

  it(`answers 400 over ${MAX_CHANGED_FILES} files, without fetching them`, async () => {
    serveFiles(plainFiles(MAX_CHANGED_FILES + 1))

    expect(await getPrompt()).toEqual({
      error: GITHUB_ERROR_MESSAGES.TOO_MANY_FILES,
      status: HTTP_STATUS.BAD_REQUEST,
    })
    expect(mockListFiles).not.toHaveBeenCalled()
  })

  it(`fetches a PR of exactly ${MAX_CHANGED_FILES} files`, async () => {
    serveFiles(plainFiles(MAX_CHANGED_FILES))

    expect(await getPrompt()).toMatchObject({ promptVersion: '2' })
    expect(mockListFiles).toHaveBeenCalled()
  })

  // S8-C18: no findings, but JS/TS code to send.
  it('gives a general review, prompt version 2, for a PR with no findings', async () => {
    serveFiles(plainFiles(2))

    expect(await getPrompt()).toMatchObject({ promptVersion: '2' })
  })

  it('refuses a PR with no findings and only tests to send', async () => {
    serveFiles([{ ...rawFile(0), filename: 'src/a.test.ts' }])

    expect(await getPrompt()).toEqual({ reason: 'nothing-eligible' })
  })

  // The file's path goes in the prompt more than once, so this one alone is over the limit.
  it(`refuses a prompt over ${MAX_PROMPT_BYTES} bytes`, async () => {
    const longPath = `src/${'deep/'.repeat(MAX_PROMPT_BYTES / 5)}hash.ts`
    serveFiles([hashFile(longPath)])

    expect(await getPrompt()).toEqual({ reason: 'too-large' })
  })

  it("passes GitHub's errors on", async () => {
    mockPullsGet.mockRejectedValue({ status: HTTP_STATUS.NOT_FOUND })

    expect(await getPrompt()).toEqual({
      error: GITHUB_ERROR_MESSAGES.PR_NOT_FOUND,
      status: HTTP_STATUS.NOT_FOUND,
    })
  })
})

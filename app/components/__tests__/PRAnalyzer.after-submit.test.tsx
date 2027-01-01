/**
 * After a submit (S7-T6, D13): the form gives way to a line that names the PR, "Analyze another PR"
 * brings it back once the analysis is complete, errors keep the form, and the page scrolls to the
 * line. The form itself, focus and leaving the page: PRAnalyzer.form.test.tsx.
 */
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockPRMetadataSuccess } from '@/lib/__tests__/fixtures/api-response'
import type { PRMetadata } from '@/types/pr/metadata'
import type { ApiResult } from '@/types/ui/api'
import { REDUCED_MOTION_QUERY } from '../_lib/loading'
import { PRAnalyzer } from '../PRAnalyzer'
import { buildAnalysis, FILES } from './report-fixtures'

const { mockFetchPrMetadata, mockFetchPrAnalysis } = vi.hoisted(() => ({
  mockFetchPrMetadata: vi.fn(),
  mockFetchPrAnalysis: vi.fn(),
}))

vi.mock('@/app/components/_lib/api', () => ({
  fetchPrMetadata: mockFetchPrMetadata,
  fetchPrAnalysis: mockFetchPrAnalysis,
}))

const PR_URL = 'https://github.com/owner/repo/pull/123'
const OTHER_URL = 'https://github.com/other/thing/pull/7'
const SUCCESS: ApiResult<PRMetadata> = { ok: true, error: null, data: mockPRMetadataSuccess }
const failure = (error: string) => ({ ok: false, error, data: null })

const input = () => screen.queryByRole('textbox', { name: 'GitHub pull request URL' })
const another = () => screen.queryByRole('button', { name: 'Analyze another PR' })
const report = () => screen.queryByRole('heading', { name: 'Test PR' })
const line = () => document.getElementById('analysis')

/** Types the URL and submits. The metadata request waits until the returned function is called. */
const submit = async (url = PR_URL) => {
  let resolve!: (result: ApiResult<PRMetadata>) => void
  mockFetchPrMetadata.mockReturnValueOnce(
    new Promise<ApiResult<PRMetadata>>((r) => {
      resolve = r
    }),
  )
  const user = userEvent.setup()
  await user.type(input() as HTMLElement, url)
  await user.click(screen.getByRole('button', { name: 'Analyze PR' }))
  return (result: ApiResult<PRMetadata> = SUCCESS) => act(async () => resolve(result))
}

/** Ends the 3-second pause after a result or an error (S6-T8). */
const endPause = () => act(() => vi.advanceTimersByTime(3000))

const analyzeAnother = () => userEvent.setup().click(another() as HTMLElement)

let scrollIntoView: ReturnType<typeof vi.fn>
let reducedMotion: boolean
let lineTop: number

beforeEach(() => {
  // Time still passes by itself, so user-event works as usual.
  vi.useFakeTimers({ shouldAdvanceTime: true })
  mockFetchPrAnalysis.mockResolvedValue({
    ok: true,
    error: null,
    data: buildAnalysis([FILES.high]),
  })
  reducedMotion = false
  lineTop = 600
  scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView']
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: query === REDUCED_MOTION_QUERY && reducedMotion }) as MediaQueryList,
  )
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ top: lineTop }) as DOMRect,
  )
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 1000 })
})

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
  vi.restoreAllMocks()
})

describe('after a submit', () => {
  it('hides the input while loading, and names the PR instead', async () => {
    render(<PRAnalyzer />)
    await submit()

    expect(input()).not.toBeInTheDocument()
    expect(line()).toHaveTextContent('Analyzing owner/repo #123')
    expect(another()).not.toBeInTheDocument()
  })

  it.each([
    ['findings', [FILES.high]],
    ['no findings', []],
  ])('keeps the input hidden after a result with %s, and offers another PR', async (_, files) => {
    mockFetchPrAnalysis.mockResolvedValue({ ok: true, error: null, data: buildAnalysis(files) })
    render(<PRAnalyzer />)
    const finish = await submit()

    await finish()

    expect(report()).toBeInTheDocument()
    expect(input()).not.toBeInTheDocument()
    expect(line()).toHaveTextContent('Results for owner/repo #123')
    expect(another()).toBeInTheDocument()
  })

  it('brings back an empty, focused input with "Analyze another PR", keeping the results', async () => {
    render(<PRAnalyzer />)
    await (await submit())()

    await analyzeAnother()

    expect(input()).toHaveValue('')
    expect(input()).toHaveFocus()
    expect(line()).not.toBeInTheDocument()
    expect(report()).toBeInTheDocument()
  })

  it('replaces the results when the next analysis starts', async () => {
    render(<PRAnalyzer />)
    await (await submit())()
    await analyzeAnother()
    endPause()

    const finish = await submit(OTHER_URL)

    expect(report()).not.toBeInTheDocument()
    expect(line()).toHaveTextContent('Analyzing other/thing #7')
    await finish()
    expect(line()).toHaveTextContent('Results for other/thing #7')
  })
})

describe('after an error', () => {
  it.each([
    ['an invalid URL', 'Please enter a valid GitHub pull request URL.'],
    ['a missing PR', 'PR not found'],
    ['a rate limit', 'PR Intelligence is busy right now. Try again in a few minutes.'],
    ['a timeout', 'The request took too long. Please try again.'],
    ['a network error', 'Network error. Please check your connection.'],
  ])('brings the input back with the URL and the message, for %s', async (_, message) => {
    render(<PRAnalyzer />)
    const finish = await submit()

    await finish(failure(message))

    expect(input()).toHaveValue(PR_URL)
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(line()).not.toBeInTheDocument()
    expect(another()).not.toBeInTheDocument()
  })

  it('brings the input back when only the analysis is refused (too many files)', async () => {
    const message = 'This PR has more than 300 changed files, which is too many to analyze.'
    mockFetchPrAnalysis.mockResolvedValue(failure(message))
    render(<PRAnalyzer />)
    const finish = await submit()

    await finish()

    expect(input()).toHaveValue(PR_URL)
    expect(screen.getByRole('alert')).toHaveTextContent(message)
  })
})

describe('scroll on submit', () => {
  it.each([
    [false, 'smooth'],
    [true, 'instant'],
  ])('scrolls the line to the top, with reduced motion %s: %s', async (reduced, behavior) => {
    reducedMotion = reduced
    render(<PRAnalyzer />)

    await submit()

    expect(scrollIntoView).toHaveBeenCalledOnce()
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior, block: 'start' })
    expect(scrollIntoView.mock.contexts[0]).toBe(line())
  })

  // Between 80 px (just below the header) and 40% of the screen height (400 px here).
  it.each([
    [80, false],
    [250, false],
    [400, false],
    [79, true],
    [0, true],
    [401, true],
  ])('with the line at %i px, scrolls: %s', async (top, scrolls) => {
    lineTop = top
    render(<PRAnalyzer />)

    await submit()

    expect(scrollIntoView).toHaveBeenCalledTimes(scrolls ? 1 : 0)
  })

  it('scrolls once per submit, not when the results arrive', async () => {
    render(<PRAnalyzer />)
    await (await submit())()
    expect(scrollIntoView).toHaveBeenCalledOnce()

    await analyzeAnother()
    endPause()
    await submit(OTHER_URL)

    expect(scrollIntoView).toHaveBeenCalledTimes(2)
  })
})

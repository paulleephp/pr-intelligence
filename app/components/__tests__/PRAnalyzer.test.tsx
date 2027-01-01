/**
 * Integration test: real PRAnalyzer -> PRForm -> usePRReport -> _lib/api -> PRResults.
 * Only the network (global fetch) is stubbed; it returns what the API routes would return,
 * with the analysis produced by the real deterministic engine.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockErrorResponses, mockPRMetadataSuccess } from '@/lib/__tests__/fixtures/api-response'
import { PRAnalyzer } from '../PRAnalyzer'
import { buildAnalysis, FILES } from './report-fixtures'

const PR_URL = 'https://github.com/owner/repo/pull/123'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const mockFetch = vi.fn<typeof fetch>()

const routeTo = (responses: { metadata: () => Response; analysis: () => Response }) =>
  mockFetch.mockImplementation(async (input) => {
    const path = String(input).split('?')[0]
    return path === '/api/pr/analysis' ? responses.analysis() : responses.metadata()
  })

/** Like routeTo, but every request waits until the returned function is called. */
const holdRequests = (responses: Parameters<typeof routeTo>[0]) => {
  let release = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  routeTo(responses)
  const respond = mockFetch.getMockImplementation() as typeof fetch
  mockFetch.mockImplementation(async (...args) => {
    await released
    return respond(...args)
  })
  return () => release()
}

const submit = async (url = PR_URL) => {
  const user = userEvent.setup()
  await user.type(screen.getByRole('textbox', { name: 'GitHub pull request URL' }), url)
  await user.click(screen.getByRole('button', { name: 'Analyze PR' }))
}

const button = () => screen.getByRole('button', { name: 'Analyze PR' })

/** Ends the 3-second pause after a result or an error (S6-T8). */
const endPause = () => act(() => vi.advanceTimersByTime(3000))

beforeEach(() => {
  // Time still passes by itself, so findBy and user-event work as usual.
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.stubGlobal('fetch', mockFetch)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  mockFetch.mockReset()
})

describe('PRAnalyzer (integration)', () => {
  it('analyzes a PR and renders the full report', async () => {
    routeTo({
      metadata: () => json(mockPRMetadataSuccess),
      analysis: () => json(buildAnalysis([FILES.high, FILES.clean])),
    })
    render(<PRAnalyzer />)

    await submit()

    expect(await screen.findByRole('heading', { name: 'Test PR' })).toBeInTheDocument()
    expect(screen.getByText('Overall risk').nextElementSibling).toHaveTextContent('High')
    expect(screen.getByRole('heading', { name: 'Changed files (2)' })).toBeInTheDocument()
    const firstRow = screen.getAllByRole('row')[1]
    expect(within(firstRow).getAllByRole('cell')[0]).toHaveTextContent('src/hash.ts')
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it("shows the API's error message and no report when the PR is not found", async () => {
    routeTo({
      metadata: () => json({ error: 'PR not found. Please verify the PR number is correct.' }, 404),
      analysis: () => json({ error: 'PR not found. Please verify the PR number is correct.' }, 404),
    })
    render(<PRAnalyzer />)

    await submit()

    expect(await screen.findByRole('alert')).toHaveTextContent('PR not found')
    expect(screen.queryByRole('heading', { name: 'Test PR' })).not.toBeInTheDocument()
    expect(button()).toBeDisabled()
    expect(screen.getByRole('textbox')).toBeEnabled()

    endPause()
    expect(button()).toBeEnabled()
    expect(screen.getByRole('alert')).toHaveTextContent('PR not found')
  })

  it('sends one pair of requests for ten quick submits, and none during the pause', async () => {
    routeTo({
      metadata: () => json(mockPRMetadataSuccess),
      analysis: () => json(buildAnalysis([FILES.high])),
    })
    render(<PRAnalyzer />)
    const form = () => screen.getByRole('textbox').closest('form') as HTMLFormElement
    const submitTenTimes = () =>
      act(() => {
        const current = form()
        for (let i = 0; i < 10; i++) fireEvent.submit(current)
      })
    fireEvent.change(screen.getByRole('textbox'), { target: { value: PR_URL } })

    submitTenTimes()
    await screen.findByRole('heading', { name: 'Test PR' })
    // S7-T6: the form is hidden after a submit; "Analyze another PR" brings it back.
    fireEvent.click(screen.getByRole('button', { name: 'Analyze another PR' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: PR_URL } })
    submitTenTimes()
    expect(mockFetch).toHaveBeenCalledTimes(2)

    endPause()
    submitTenTimes()
    expect(mockFetch).toHaveBeenCalledTimes(4)
    await screen.findByRole('heading', { name: 'Test PR' })
  })

  // S6-T13: only the analysis is refused; the PR's details still load.
  it("shows why a PR with too many files isn't analyzed, and no report", async () => {
    const { error, status } = mockErrorResponses.tooManyFiles
    routeTo({
      metadata: () => json(mockPRMetadataSuccess),
      analysis: () => json({ error }, status),
    })
    render(<PRAnalyzer />)

    await submit()

    expect((await screen.findByRole('alert')).textContent).toBe(error)
    expect(screen.queryByRole('heading', { name: 'Test PR' })).not.toBeInTheDocument()
  })

  it('shows a friendly message when the server returns an unexpected shape', async () => {
    routeTo({
      metadata: () => json(mockPRMetadataSuccess),
      analysis: () => json({ something: 'else' }),
    })
    render(<PRAnalyzer />)

    await submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server returned data in an unexpected format.',
    )
  })

  it('clears a previous error after a successful retry', async () => {
    routeTo({
      metadata: () => json({ error: 'GitHub rate limit exceeded' }, 429),
      analysis: () => json(buildAnalysis([])),
    })
    render(<PRAnalyzer />)
    await submit()
    expect(await screen.findByRole('alert')).toHaveTextContent('rate limit')

    routeTo({
      metadata: () => json(mockPRMetadataSuccess),
      analysis: () => json(buildAnalysis([FILES.clean])),
    })
    endPause()
    await userEvent.setup().click(button())

    expect(await screen.findByRole('heading', { name: 'Test PR' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Overall risk').nextElementSibling).toHaveTextContent('No risks')
  })

  // S6-T2b. The status is on the page before it has text: one added together with its text often
  // isn't announced. The visible "Analyzing PR" is aria-hidden, so it is heard once.
  describe('while analyzing', () => {
    const ANALYZING = 'Analyzing PR'
    const heard = () =>
      screen.queryAllByText(ANALYZING).filter((el) => !el.closest('[aria-hidden="true"]'))

    it('says so once to a screen reader, until the results show', async () => {
      const release = holdRequests({
        metadata: () => json(mockPRMetadataSuccess),
        analysis: () => json(buildAnalysis([FILES.high])),
      })
      render(<PRAnalyzer />)
      const status = screen.getByRole('status')
      expect(status).toBeEmptyDOMElement()

      await submit()
      expect(heard()).toEqual([status])
      expect(screen.getAllByText(ANALYZING)).toHaveLength(2) // the status and the visible card

      release()
      expect(await screen.findByRole('heading', { name: 'Test PR' })).toBeInTheDocument()
      // The same region, first on the page; the "Ask Claude" panel adds two of its own (S7-T4).
      expect(screen.getAllByRole('status')[0]).toBe(status)
      expect(status).toBeEmptyDOMElement()
      await waitFor(() => expect(screen.queryByText(ANALYZING)).not.toBeInTheDocument())
    })

    it('removes the loading state when the request fails, and shows the error', async () => {
      const failed = () => json({ error: 'GitHub rate limit exceeded' }, 429)
      const release = holdRequests({ metadata: failed, analysis: failed })
      render(<PRAnalyzer />)
      await submit()
      expect(screen.getAllByText(ANALYZING)).toHaveLength(2)

      release()
      expect(await screen.findByRole('alert')).toHaveTextContent('rate limit')
      expect(screen.queryByText(ANALYZING)).not.toBeInTheDocument()
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
    })
  })
})

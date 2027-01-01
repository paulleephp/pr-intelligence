/**
 * The landing page below the form: the cartoon machines (S6-T9, D6), the sample analysis (S6-T11,
 * D9; the carousel itself: SampleCarousel.test.tsx) and "How it works" on the screen of an old
 * terminal (S6-T10, D8). All three are only there while there's no report to show. What phones
 * leave out is CSS and isn't checked here.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockPRMetadataSuccess } from '@/lib/__tests__/fixtures/api-response'
import type { PRMetadata } from '@/types/pr/metadata'
import type { ApiResult } from '@/types/ui/api'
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

const FOLDER = '/images/illustrations/'
const MACHINES = ['mainframe', 'tape-drive', 'line-printer', 'card-punch', 'terminal'].map(
  (name) => `${FOLDER}${name}.svg`,
)

const illustrations = () =>
  [...document.querySelectorAll('img')].filter((img) => img.getAttribute('src')?.includes(FOLDER))
const machines = () =>
  illustrations()
    .map((img) => img.getAttribute('src') ?? '')
    .filter((src) => MACHINES.includes(src))
const howItWorks = () => screen.queryByRole('heading', { level: 2, name: 'How it works' })
const sample = () => screen.queryByRole('heading', { level: 2, name: 'Sample analysis' })

const expectLanding = () => {
  expect(machines()).toEqual(MACHINES)
  expect(sample()).toBeInTheDocument()
  expect(howItWorks()).toBeInTheDocument()
}
const expectNoLanding = () => {
  expect(machines()).toEqual([])
  expect(sample()).not.toBeInTheDocument()
  expect(howItWorks()).not.toBeInTheDocument()
}

/** Submits a PR whose metadata request waits until the returned function gives its result. */
const submit = () => {
  let resolve!: (result: ApiResult<PRMetadata>) => void
  mockFetchPrMetadata.mockReturnValue(
    new Promise<ApiResult<PRMetadata>>((r) => {
      resolve = r
    }),
  )
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: 'https://github.com/owner/repo/pull/123' } })
  fireEvent.submit(input.closest('form') as HTMLFormElement)
  return (result: ApiResult<PRMetadata>) => act(async () => resolve(result))
}

beforeEach(() => {
  mockFetchPrAnalysis.mockResolvedValue({
    ok: true,
    error: null,
    data: buildAnalysis([FILES.high]),
  })
})

afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe('landing page', () => {
  it('shows the five machines in order, then how it works in three steps', () => {
    render(<PRAnalyzer />)

    expectLanding()
    // The steps list is in the How it works screen; the landing page also has the sample's list.
    const screenEl = screen.getByRole('heading', { name: 'How it works' }).parentElement
    const list = within(screenEl as HTMLElement).getByRole('list')
    const steps = within(list).getAllByRole('listitem')
    expect(list.tagName).toBe('OL')
    expect(steps.map((step) => step.querySelector('strong')?.textContent)).toEqual([
      'Paste a PR link.',
      'The rules check the changes.',
      'See where to look first.',
    ])
  })

  it('uses pictures that exist, are decorative and have their space reserved', () => {
    render(<PRAnalyzer />)

    expect(illustrations()).toHaveLength(MACHINES.length + 2) // and the terminal's panel and keyboard
    for (const img of illustrations()) {
      expect(existsSync(join(process.cwd(), 'public', img.getAttribute('src') ?? ''))).toBe(true)
      expect(img).toHaveAttribute('alt', '')
      expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(img.getAttribute('height'))).toBeGreaterThan(0)
    }
  })

  it('shows the machines, then the sample, then how it works', () => {
    render(<PRAnalyzer />)
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    const lastMachine = illustrations().find((img) => img.getAttribute('src') === MACHINES[4])

    expect(follows(lastMachine as Node, sample() as Node)).toBe(true)
    expect(follows(sample() as Node, howItWorks() as Node)).toBe(true)
  })

  // S6-T19: the printer is the LCP image, so it doesn't wait for lazy loading. S7.2-T11: the four
  // that phones hide are lazy, so phones neither preload nor fetch them.
  it('loads the printer at once and the four drawings phones hide lazily', () => {
    render(<PRAnalyzer />)
    const loading = Object.fromEntries(
      illustrations()
        .filter((img) => MACHINES.includes(img.getAttribute('src') ?? ''))
        .map((img) => [img.getAttribute('src'), img.getAttribute('loading')]),
    )

    expect(loading).toEqual({
      [`${FOLDER}mainframe.svg`]: 'lazy',
      [`${FOLDER}tape-drive.svg`]: 'lazy',
      [`${FOLDER}line-printer.svg`]: 'eager',
      [`${FOLDER}card-punch.svg`]: 'lazy',
      [`${FOLDER}terminal.svg`]: 'lazy',
    })
  })

  // Only the printer shows on phones; the others are hidden below 641 px.
  it('hides on phones exactly the drawings that load lazily', () => {
    render(<PRAnalyzer />)

    for (const img of illustrations().filter((i) =>
      MACHINES.includes(i.getAttribute('src') ?? ''),
    )) {
      expect(img.classList.contains('hidden')).toBe(img.getAttribute('loading') === 'lazy')
    }
  })

  it('makes no request on opening, the sample included', () => {
    const fetchSpy = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchSpy)
    render(<PRAnalyzer />)

    expectLanding()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(mockFetchPrMetadata).not.toHaveBeenCalled()
    expect(mockFetchPrAnalysis).not.toHaveBeenCalled()
  })

  it('is gone while loading and on the results', async () => {
    render(<PRAnalyzer />)

    const finish = submit()
    expectNoLanding()

    await finish({ ok: true, error: null, data: mockPRMetadataSuccess })
    expect(screen.getByRole('heading', { name: 'Test PR' })).toBeInTheDocument()
    expectNoLanding()
  })

  it('shows again after an error', async () => {
    render(<PRAnalyzer />)

    const finish = submit()
    expectNoLanding()

    await finish({ ok: false, error: 'PR not found', data: null })
    expect(screen.getByRole('alert')).toHaveTextContent('PR not found')
    expectLanding()
  })
})

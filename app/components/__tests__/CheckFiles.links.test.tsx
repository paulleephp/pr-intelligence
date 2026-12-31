/**
 * CheckFiles file names (D28): each links to the file in the PR's diff on GitHub, at
 * `${prUrl}/files#diff-<sha256 of the path>`, in a new tab. Plain text without prUrl, before the
 * hash is ready, or without crypto.subtle. The hook itself: use-diff-anchors.test.ts.
 */
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest'
import { CheckFiles } from '../report/CheckFiles'
import { authFinding } from './check-fixtures'

const PR_URL = 'https://github.com/o/r/pull/318'
const FILE = 'src/routes/orgs.ts'
const ANCHOR = 'diff-717ea745530c4901ef95788557c7a8adfcdab4426ae401039da21d2693bace73'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** Waits for every hash `digest` started, and for the render that follows. */
const waitForHashes = async (digest: MockInstance<SubtleCrypto['digest']>): Promise<void> => {
  const hashes = digest.mock.results.map((result) => result.value)
  await act(() => Promise.all(hashes))
}

describe('CheckFiles file links', () => {
  it("links the file name to its diff, in a new tab, once it's hashed", async () => {
    render(<CheckFiles findings={[authFinding(FILE, 'removed', 1)]} prUrl={PR_URL} />)

    const link = await screen.findByRole('link')
    expect(link).toHaveAttribute('href', `${PR_URL}/files#${ANCHOR}`)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    expect(link.textContent).toBe(FILE)
  })

  it('is plain text before the hash is ready', () => {
    render(<CheckFiles findings={[authFinding(FILE, 'removed', 1)]} prUrl={PR_URL} />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(
      screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === FILE),
    ).toBeInTheDocument()
  })

  it('stays plain text without prUrl, once the name is hashed', async () => {
    const digest = vi.spyOn(crypto.subtle, 'digest')
    render(<CheckFiles findings={[authFinding(FILE, 'removed', 1)]} />)

    expect(digest).toHaveBeenCalledTimes(1)
    await waitForHashes(digest)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  // Without crypto.subtle no hash starts, so there is nothing to wait for.
  it('stays plain text without crypto.subtle', () => {
    vi.stubGlobal('crypto', {})
    render(<CheckFiles findings={[authFinding(FILE, 'removed', 1)]} prUrl={PR_URL} />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('links each file to its own anchor', async () => {
    render(
      <CheckFiles
        findings={[authFinding(FILE, 'removed', 1), authFinding('a.ts', 'removed', 1)]}
        prUrl={PR_URL}
      />,
    )

    const links = await screen.findAllByRole('link')
    const hrefs = links.map((link) => link.getAttribute('href'))
    expect(hrefs).toHaveLength(2)
    expect(new Set(hrefs).size).toBe(2)
    expect(hrefs).toContain(`${PR_URL}/files#${ANCHOR}`)
  })
})

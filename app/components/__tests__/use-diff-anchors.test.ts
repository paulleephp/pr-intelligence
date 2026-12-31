/**
 * useDiffAnchors (D28): each file's GitHub diff anchor, `diff-` and the SHA-256 hex of its path.
 * Empty until hashed, and empty without crypto.subtle.
 */
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDiffAnchors } from '../_lib/use-diff-anchors'

const ANCHOR = 'diff-717ea745530c4901ef95788557c7a8adfcdab4426ae401039da21d2693bace73'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useDiffAnchors', () => {
  it('starts empty, then maps each name to diff-<sha256 hex>', async () => {
    const { result } = renderHook(() => useDiffAnchors(['src/routes/orgs.ts', 'a.ts']))

    expect(result.current.size).toBe(0)
    await waitFor(() => expect(result.current.size).toBe(2))
    expect(result.current.get('src/routes/orgs.ts')).toBe(ANCHOR)
    expect(result.current.get('a.ts')).toMatch(/^diff-[0-9a-f]{64}$/)
  })

  // The effect hashes as soon as it runs, and renderHook runs it: a hash that never started is
  // checked right after the render, with no wait.
  it('hashes nothing for no names', () => {
    const digest = vi.spyOn(crypto.subtle, 'digest')
    const { result } = renderHook(() => useDiffAnchors([]))

    expect(digest).not.toHaveBeenCalled()
    expect(result.current.size).toBe(0)
  })

  it('stays empty without crypto.subtle', () => {
    vi.stubGlobal('crypto', {})
    const { result } = renderHook(() => useDiffAnchors(['a.ts']))

    expect(result.current.size).toBe(0)
  })

  it('does not hash again for a new array with the same names', async () => {
    const digest = vi.spyOn(crypto.subtle, 'digest')
    const { result, rerender } = renderHook(({ names }) => useDiffAnchors(names), {
      initialProps: { names: ['a.ts'] },
    })
    await waitFor(() => expect(result.current.size).toBe(1))

    rerender({ names: ['a.ts'] })
    expect(digest).toHaveBeenCalledTimes(1)
  })
})

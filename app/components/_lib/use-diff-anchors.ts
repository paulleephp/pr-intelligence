import { useEffect, useState } from 'react'

// GitHub's anchor for a file in a PR's "Files changed" tab: "diff-" and the SHA-256 hex of
// its path, e.g. /pull/318/files#diff-717ea745… for src/routes/orgs.ts (D28).
async function diffAnchor(filename: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(filename))
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0'))
  return `diff-${hex.join('')}`
}

/**
 * Each file's GitHub diff anchor, by file name. Hashing is async, so the map starts empty and
 * fills a moment after the first render. It stays empty where the browser has no
 * crypto.subtle (a page not served over HTTPS or localhost), and the names stay plain text.
 */
export function useDiffAnchors(filenames: readonly string[]): ReadonlyMap<string, string> {
  const [anchors, setAnchors] = useState<ReadonlyMap<string, string>>(new Map())
  // One string, so a new array with the same names doesn't hash them again.
  const key = filenames.join('\n')

  useEffect(() => {
    if (!key || !globalThis.crypto?.subtle) return
    let current = true
    const names = key.split('\n')
    Promise.all(names.map(diffAnchor))
      .then((hashes) => {
        if (current) setAnchors(new Map(names.map((name, i) => [name, hashes[i]])))
      })
      .catch(() => {})
    return () => {
      current = false
    }
  }, [key])

  return anchors
}

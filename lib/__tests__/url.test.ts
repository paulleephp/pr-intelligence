/** parsePRUrl and PR_URL_REGEX (lib/url.ts). */
import { describe, expect, it } from 'vitest'
import { PR_URL_REGEX, parsePRUrl } from '@/lib/url'

describe('parsePRUrl', () => {
  describe('valid URLs', () => {
    it('should parse valid GitHub PR URL', () => {
      const url = 'https://github.com/vercel/next.js/pull/12345'
      const result = parsePRUrl(url)

      expect(result).not.toBeNull()
      expect(result?.owner).toBe('vercel')
      expect(result?.repo).toBe('next.js')
      expect(result?.prNumber).toBe(12345)
    })

    it('should handle URLs with query parameters', () => {
      const url = 'https://github.com/owner/repo/pull/999?files=1&sort=modified'
      const result = parsePRUrl(url)

      expect(result).not.toBeNull()
      expect(result?.owner).toBe('owner')
      expect(result?.repo).toBe('repo')
      expect(result?.prNumber).toBe(999)
    })

    it('should handle numeric PR numbers correctly', () => {
      const url = 'https://github.com/a/b/pull/1'
      const result = parsePRUrl(url)

      expect(result?.prNumber).toBe(1)
    })

    it('should handle large PR numbers', () => {
      const url = 'https://github.com/a/b/pull/999999'
      const result = parsePRUrl(url)

      expect(result?.prNumber).toBe(999999)
    })
  })

  // S6-T14 (user, 2026-12-04): people copy the address of whichever tab they're on. Anything after
  // the number is accepted, so a tab that GitHub adds or renames works too.
  describe("links to a PR's subpages", () => {
    it.each([
      '/changes',
      '/commits',
      '/checks',
      '/files',
      '/commits/4ed4c3a0c1b2d3e4f5061728394a5b6c7d8e9f00',
      '/a-tab-github-adds-later',
      '/',
      '#issuecomment-1',
      '?w=1#diff-1',
      '/changes?w=1#diff-1',
    ])('reads the same PR from a link ending in %s', (ending) => {
      expect(parsePRUrl(`https://github.com/nodejs/node/pull/68016${ending}`)).toEqual({
        owner: 'nodejs',
        repo: 'node',
        prNumber: 68016,
      })
    })

    it.each([
      'https://github.com/owner/repo/pull/123abc',
      'https://github.com/owner/repo/pull/123abc/changes',
      'https://github.com/owner/repo/pull/',
      'https://github.com/owner/repo/pull//changes',
      'https://github.com/owner/repo/issues/123#issuecomment-1',
      'https://gitlab.com/owner/repo/pull/123/changes',
      'https://github.com.example.com/owner/repo/pull/123/changes',
      'https://example.com/https://github.com/owner/repo/pull/123/changes',
    ])('still refuses %s', (url) => {
      expect(parsePRUrl(url)).toBeNull()
    })
  })

  describe('invalid URLs', () => {
    it('should return null for non-GitHub URLs', () => {
      const url = 'https://gitlab.com/owner/repo/pull/123'
      const result = parsePRUrl(url)

      expect(result).toBeNull()
    })

    it('should return null for missing PR number', () => {
      const url = 'https://github.com/owner/repo'
      const result = parsePRUrl(url)

      expect(result).toBeNull()
    })

    it('should return null for malformed URLs', () => {
      const url = 'not a url'
      const result = parsePRUrl(url)

      expect(result).toBeNull()
    })

    it('should return null for empty string', () => {
      const url = ''
      const result = parsePRUrl(url)

      expect(result).toBeNull()
    })

    it('should return null for GitHub URL without pull', () => {
      const url = 'https://github.com/owner/repo/issues/123'
      const result = parsePRUrl(url)

      expect(result).toBeNull()
    })

    it('should return null for non-numeric PR number', () => {
      const url = 'https://github.com/owner/repo/pull/abc'
      const result = parsePRUrl(url)

      expect(result).toBeNull()
    })
  })

  describe('edge cases', () => {
    it('should handle hyphens in owner and repo names', () => {
      const url = 'https://github.com/owner-name/repo-name/pull/123'
      const result = parsePRUrl(url)

      expect(result?.owner).toBe('owner-name')
      expect(result?.repo).toBe('repo-name')
    })

    it('should handle underscores in owner and repo names', () => {
      const url = 'https://github.com/owner_name/repo_name/pull/456'
      const result = parsePRUrl(url)

      expect(result?.owner).toBe('owner_name')
      expect(result?.repo).toBe('repo_name')
    })

    it('should handle dots in repo names', () => {
      const url = 'https://github.com/owner/repo.js/pull/789'
      const result = parsePRUrl(url)

      expect(result?.repo).toBe('repo.js')
    })
  })

  // #136: PR_URL_REGEX is case-sensitive and the dot in github.com is escaped.
  describe('PR_URL_REGEX', () => {
    it('accepts a plain PR link', () => {
      expect(PR_URL_REGEX.test('https://github.com/o/r/pull/1')).toBe(true)
      expect(parsePRUrl('https://github.com/o/r/pull/1')).toEqual({
        owner: 'o',
        repo: 'r',
        prNumber: 1,
      })
    })

    it.each([
      ['upper case', 'HTTPS://GITHUB.COM/o/r/pull/1'],
      ['any character in place of the dot', 'https://githubXcom/o/r/pull/1'],
    ])('refuses %s: %s', (_, url) => {
      expect(PR_URL_REGEX.test(url)).toBe(false)
      expect(parsePRUrl(url)).toBeNull()
    })
  })
})

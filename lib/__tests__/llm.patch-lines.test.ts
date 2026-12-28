/**
 * lib/llm/patch-lines.ts and the regexes "Ask Claude" adds (S7-T1): hunk headers go with their
 * line numbers only, since GitHub follows them with a line of unscanned code; a marked line says
 * which side it's on; any tool's config file stays out.
 */
import { describe, expect, it } from 'vitest'
import { HUNK_RANGE } from '@/lib/diff/regex/patch'
import { ANY_CONFIG_FILE } from '@/lib/diff/regex/paths'
import { HUNK_HEADER, hunkHeaders, markedLine, withBareHeaders } from '@/lib/llm/patch-lines'

const PATCH = [
  "@@ -10,7 +10,8 @@ const KEY = 'not-scanned'",
  ' a',
  '+b',
  '@@ -40 +41 @@',
  '-c',
  '@@ -60,2 +62,0 @@ function login() {',
  ' d',
].join('\n')

describe('HUNK_RANGE', () => {
  it.each([
    ["@@ -10,7 +10,8 @@ const KEY = 'x'", '@@ -10,7 +10,8 @@'],
    ['@@ -1 +1 @@', '@@ -1 +1 @@'],
    ['@@ -0,0 +1,3 @@', '@@ -0,0 +1,3 @@'],
  ])('matches the line numbers of %j', (header, range) => {
    expect(HUNK_RANGE.exec(header)?.[0]).toBe(range)
  })

  it.each(['@@@ -1 +1 @@', ' @@ -1 +1 @@', '@@ -a +1 @@', '@@ -1 +1', '+@@ -1 +1 @@'])(
    "doesn't match %j",
    (text) => {
      expect(HUNK_RANGE.test(text)).toBe(false)
    },
  )
})

describe('hunkHeaders', () => {
  it("gives each hunk's header, line numbers only, in order", () => {
    expect(hunkHeaders(PATCH)).toEqual(['@@ -10,7 +10,8 @@', '@@ -40 +41 @@', '@@ -60,2 +62,0 @@'])
  })

  it('gives a bare @@ for a header without line numbers', () => {
    expect(hunkHeaders('@@ something odd\n+a')).toEqual([HUNK_HEADER])
  })

  it('gives none for a patch with no hunk', () => {
    expect(hunkHeaders('')).toEqual([])
  })
})

describe('withBareHeaders', () => {
  it('cuts each hunk header to its line numbers and keeps every other line', () => {
    expect(withBareHeaders(PATCH)).toBe(
      ['@@ -10,7 +10,8 @@', ' a', '+b', '@@ -40 +41 @@', '-c', '@@ -60,2 +62,0 @@', ' d'].join(
        '\n',
      ),
    )
  })

  it('leaves a line that only contains @@ alone', () => {
    expect(withBareHeaders("+const s = '@@ -1 +1 @@ x'")).toBe("+const s = '@@ -1 +1 @@ x'")
  })
})

describe('markedLine', () => {
  it('counts an added line in the new file', () => {
    expect(markedLine({ text: '+b', marker: '+', newLine: 12, hunk: 0 })).toEqual({
      side: 'added',
      number: 12,
    })
  })

  it('counts a removed line in the old file', () => {
    expect(markedLine({ text: '-c', marker: '-', newLine: 41, oldLine: 40, hunk: 1 })).toEqual({
      side: 'removed',
      number: 40,
    })
  })

  it('counts a context line in the new file', () => {
    expect(markedLine({ text: ' a', marker: ' ', newLine: 10, oldLine: 10, hunk: 0 })).toEqual({
      side: 'added',
      number: 10,
    })
  })
})

describe('ANY_CONFIG_FILE', () => {
  it.each([
    'vite.config.ts',
    'apps/web/next.config.mjs',
    'tailwind.config.js',
    '.eslintrc.js',
    'packages/ui/.babelrc',
    '.prettierrc.cjs',
  ])('matches %s', (path) => {
    expect(ANY_CONFIG_FILE.test(path)).toBe(true)
  })

  it.each([
    'src/config.ts',
    'src/config/index.ts',
    'src/rc-slider.tsx',
    'src/source.ts',
    'src/app.configure.ts',
    'config.ts',
  ])("doesn't match %s", (path) => {
    expect(ANY_CONFIG_FILE.test(path)).toBe(false)
  })
})

/**
 * lib/llm/other-files.ts (S7.2-T19): the PR's file list, and context from files
 * without a sent finding: added lines matching our auth patterns, 3 lines either side, capped.
 */
import { describe, expect, it } from 'vitest'
import { MAX_LISTED_FILES, MAX_OTHER_FILE_LINES, MAX_OTHER_FILES } from '@/lib/llm/constants'
import { changedFileList, otherFileContext } from '@/lib/llm/other-files'
import type { PrFile } from '@/lib/types/llm/message'

const file = (filename: string, patch?: string): PrFile => ({
  filename,
  status: 'modified',
  additions: 2,
  deletions: 1,
  ...(patch && { patch }),
})

/** One hunk of `before` plain added lines, a check, then `after` plain lines. */
const withCheck = (before: number, after: number, check = '  @Authorize(globalClaim(Edit))') =>
  [
    `@@ -0,0 +1,${before + after + 1} @@`,
    ...Array.from({ length: before }, (_, i) => `+a${i}`),
    `+${check}`,
    ...Array.from({ length: after }, (_, i) => `+b${i}`),
  ].join('\n')

const contextText = (patch: string) => otherFileContext([file('p.ts', patch)], new Set())[0]?.text

describe('changedFileList', () => {
  it('keeps non-test JS/TS files, without config or migration paths, in order', () => {
    const files = [
      'src/b.ts',
      'src/a.tsx',
      'src/a.test.ts',
      '__tests__/c.js',
      'vite.config.ts',
      'migrations/001.js',
      'README.md',
      'package.json',
    ].map((name) => file(name))

    expect(changedFileList(files).map((f) => f.file)).toEqual(['src/b.ts', 'src/a.tsx'])
  })

  it.each([
    ['vite.config.ts', false],
    ['packages/web/.eslintrc.js', false],
    ['src/config.ts', true],
    ['src/rc-slider.tsx', true],
  ])('lists %s: %s', (name, listed) => {
    expect(changedFileList([file(name)]).length).toBe(listed ? 1 : 0)
  })

  it('gives each file its counts', () => {
    expect(changedFileList([file('a.ts')])).toEqual([{ file: 'a.ts', additions: 2, deletions: 1 }])
  })

  it(`lists at most ${MAX_LISTED_FILES} files`, () => {
    const files = Array.from({ length: MAX_LISTED_FILES + 5 }, (_, i) => file(`f${i}.ts`))

    expect(changedFileList(files)).toHaveLength(MAX_LISTED_FILES)
  })
})

describe('otherFileContext', () => {
  it('shows a matching added line with 3 lines either side, and its @@ header', () => {
    expect(contextText(withCheck(5, 5))?.split('\n')).toEqual([
      '@@ -0,0 +1,11 @@',
      '+a2',
      '+a3',
      '+a4',
      '+  @Authorize(globalClaim(Edit))',
      '+b0',
      '+b1',
      '+b2',
    ])
  })

  it.each([
    ['a plain pattern', 'if (!user.hasPermission("x")) return'],
    ['an access call', 'await requireAdmin(req)'],
    ['a route-opening decorator', '@Public()'],
  ])('matches %s', (_, check) => {
    expect(contextText(withCheck(0, 0, check))).toContain(check)
  })

  it('ignores removed and unchanged lines, and added lines that match nothing', () => {
    const patch = '@@ -1,3 +1,2 @@\n-  @Authorize(x)\n   @Authorize(y)\n+const z = 1'

    expect(otherFileContext([file('p.ts', patch)], new Set())).toEqual([])
  })

  it('skips the files with a sent finding, and non-JS/TS or test files', () => {
    const patch = withCheck(0, 0)
    const files = [file('a.ts', patch), file('b.md', patch), file('b.test.ts', patch)]

    expect(otherFileContext(files, new Set(['a.ts']))).toEqual([])
  })

  it('starts a new @@ header where the next kept line is in another hunk', () => {
    const patch = `${withCheck(0, 0)}\n@@ -0,0 +9,1 @@\n+  @Authorize(globalClaim(Other))`

    expect(
      contextText(patch)
        ?.split('\n')
        .filter((line) => line.startsWith('@@')),
    ).toHaveLength(2)
  })

  it(`keeps at most ${MAX_OTHER_FILE_LINES} lines of one file`, () => {
    const checks = Array.from({ length: 20 }, (_, i) => withCheck(3, 3).replace('Edit', `E${i}`))
    const kept = contextText(checks.join('\n'))?.split('\n') ?? []

    expect(kept.filter((line) => !line.startsWith('@@'))).toHaveLength(MAX_OTHER_FILE_LINES)
  })

  it(`shows at most ${MAX_OTHER_FILES} files`, () => {
    const files = Array.from({ length: MAX_OTHER_FILES + 3 }, (_, i) =>
      file(`p${i}.ts`, withCheck(0, 0)),
    )

    expect(otherFileContext(files, new Set())).toHaveLength(MAX_OTHER_FILES)
  })

  it('leaves out a file whose context may hold a secret', () => {
    const patch = withCheck(0, 1).replace('+b0', '+password = "hunter2hunter2X"')

    expect(otherFileContext([file('p.ts', patch)], new Set())).toEqual([])
  })
})

/**
 * The counted lines behind review size and the largest file (lib/diff/review-size.ts, S7-T26):
 * JS/TS lines added plus deleted, leaving out generated files, tests, fixtures, mocks, locale
 * files, tool config files, stories and formatting-only changes (user, 2026-12-12). The size
 * bands: review-size.bands.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { countPatchLines, countReviewLines } from '@/lib/diff/review-size'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { replaced, sized } from './fixtures/review-size'

const counted = (file: ChangedFile) => countReviewLines([file]).get(file.filename)

describe('countPatchLines: formatting-only changes', () => {
  it.each([
    ['whitespace', ['if(x){'], ['if (x) {']],
    ['quote style', ['const a = "x"'], ["const a = 'x'"]],
    ['a semicolon', ['const a = 1;'], ['const a = 1']],
    ['a trailing comma', ['  a: 1'], ['  a: 1,']],
    ['a trailing comma before a bracket', ['foo(a, b)'], ['foo(a, b,)']],
    ['all at once', ['call( "a",b );'], ["call('a', b,)"]],
  ])("doesn't count a pair that differs only in %s", (_, removed, added) => {
    expect(countPatchLines(replaced(removed, added))).toBe(0)
  })

  it.each([
    ['a changed value', ['const a = 1'], ['const a = 2']],
    ['a comma between values', ['foo(ab)'], ['foo(a,b)']],
    ['a new word', ['return x'], ['return await x']],
  ])('counts both lines of a real change: %s', (_, removed, added) => {
    expect(countPatchLines(replaced(removed, added))).toBe(2)
  })

  it('counts only the lines a formatting pair leaves over', () => {
    const patch = replaced(
      ['const a = "x";', 'const b = 1'],
      ["const a = 'x'", 'const b = 2', 'c()'],
    )

    expect(countPatchLines(patch)).toBe(3)
  })

  it("doesn't pair lines across hunks", () => {
    const patch = ['@@ -1,1 +1,0 @@', '-const a = "x";', '@@ -9,0 +9,1 @@', "+const a = 'x'"].join(
      '\n',
    )

    expect(countPatchLines(patch)).toBe(2)
  })

  it('counts added and deleted lines, not context lines', () => {
    const patch = ['@@ -1,3 +1,3 @@', ' keep()', '-old()', '+fresh()', '+more()', ' keep()'].join(
      '\n',
    )

    expect(countPatchLines(patch)).toBe(3)
  })
})

describe('countReviewLines: which files count', () => {
  it.each([
    'src/a.ts',
    'src/a.jsx',
    'lib/util.mjs',
    // Near misses of the exclusions below (FIXTURE_OR_MOCK_FOLDER, LOCALE_FOLDER, CONFIG_FILE and
    // STORIES_FILE in lib/diff/regex/review-size.ts).
    'src/mockup.ts',
    'src/locale.ts',
    'src/config.ts',
    'src/stories/list.ts',
    'src/fixtures-util.ts',
  ])('counts %s', (filename) => {
    expect(counted(sized(filename, 3))).toBe(3)
  })

  it.each([
    ['a lockfile', 'package-lock.json'],
    ['a lockfile', 'yarn.lock'],
    ['a fixture folder', 'test/fixtures/users.ts'],
    ['a fixture folder', 'src/fixture/data.js'],
    ['a fixture folder', 'src/__fixtures__/pr.ts'],
    ['a mock folder', 'src/mock/api.ts'],
    ['a mock folder', 'src/mocks/api.ts'],
    ['a mock folder', 'src/__mocks__/api.ts'],
    ['a config file', 'eslint.config.js'],
    ['a config file', 'web/tailwind.config.ts'],
    ['a config file', 'vite.config.mts'],
    ['a stories file', 'src/Button.stories.tsx'],
    ['a locale file', 'src/locales/en.ts'],
    ['a locale file', 'i18n/de.js'],
    ['a locale file', 'app/translations/fr.ts'],
    ['a test file', 'src/a.test.ts'],
    ['a test file', 'src/__tests__/a.ts'],
    ['a file that is not JS or TS', 'README.md'],
    ['a snapshot', 'src/__snapshots__/a.test.ts.snap'],
  ])('leaves out %s: %s', (_, filename) => {
    expect(counted(sized(filename, 3))).toBeUndefined()
  })

  it.each(['SRC/__MOCKS__/Api.ts', 'Src/Locales/En.ts', 'Tailwind.Config.TS'])(
    'leaves out %s in any case',
    (filename) => {
      expect(counted(sized(filename, 3))).toBeUndefined()
    },
  )

  it("leaves out a file without a patch, such as one GitHub didn't send a diff for", () => {
    const file: ChangedFile = { ...sized('src/huge.ts', 3), additions: 900, patch: '' }

    expect(counted(file)).toBeUndefined()
  })

  it('keeps a file whose only change is formatting, with 0 lines', () => {
    const file: ChangedFile = {
      ...sized('src/a.ts', 0),
      additions: 1,
      deletions: 1,
      patch: replaced(['const a = "x";'], ["const a = 'x'"]),
    }

    expect(counted(file)).toBe(0)
  })
})

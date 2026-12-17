/**
 * Script entries on analysis.filesToReview (lib/diff/files-to-review.ts, S7-T22). They replace
 * R018: a non-JS/TS script is listed when changed, and marked likelyPermissionChange when it is
 * modified with no content change (GitHub sends no file modes, so that's likely a `chmod`). The
 * other kinds: files-to-review.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { getFilesToReview } from '@/lib/diff/files-to-review'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { file } from './fixtures/rules'

const scriptEntries = (changed: ChangedFile) =>
  getFilesToReview([changed])
    .filter((e) => e.kind === 'script')
    .map(({ filename: _, ...rest }) => rest)

/** Changed content: one added line. */
const edited = (filename: string, overrides: Partial<ChangedFile> = {}) =>
  file({ filename, ...overrides })

/** How GitHub lists a file whose only change is its mode (`chmod +x`). */
const modeOnly = (filename: string, overrides: Partial<ChangedFile> = {}) =>
  file({ filename, additions: 0, deletions: 0, patch: '', ...overrides })

const SCRIPT = [{ kind: 'script' }]
const PERMISSION = [{ kind: 'script', likelyPermissionChange: true }]

describe('filesToReview: scripts', () => {
  describe('lists a changed script', () => {
    it.each(['sh', 'bash', 'zsh', 'ksh', 'fish', 'command'])('a .%s file anywhere', (ext) => {
      expect(scriptEntries(edited(`tools/setup.${ext}`))).toEqual(SCRIPT)
    })

    it.each(['bin/run', 'scripts/release', '.husky/pre-commit', '.githooks/commit-msg'])(
      '%s, a file with no extension in a runnable folder',
      (filename) => {
        expect(scriptEntries(edited(filename))).toEqual(SCRIPT)
      },
    )

    it.each(['packages/cli/bin/run', 'Scripts/deploy', 'BIN/run', 'tools/deploy.SH'])(
      '%s, nested or in any case',
      (filename) => {
        expect(scriptEntries(edited(filename))).toEqual(SCRIPT)
      },
    )

    it.each(['added', 'renamed', 'changed', 'removed', 'deleted'] as const)(
      'with status %s',
      (status) => {
        expect(scriptEntries(edited('scripts/deploy.sh', { status }))).toEqual(SCRIPT)
      },
    )
  })

  describe("doesn't list", () => {
    it.each(['copied', 'unchanged'] as const)('a script with status %s', (status) => {
      expect(scriptEntries(edited('scripts/deploy.sh', { status }))).toEqual([])
    })

    it.each(['scripts/build.py', 'bin/protoc.exe', '.husky/README.md'])(
      '%s, an edited file with an extension in a runnable folder',
      (filename) => {
        expect(scriptEntries(edited(filename))).toEqual([])
      },
    )

    it.each(['tools/mybin/run', 'scripts-old/run', 'src/subscripts/a', 'tools/sh', 'Makefile'])(
      "%s, which doesn't look runnable",
      (filename) => {
        expect(scriptEntries(edited(filename))).toEqual([])
      },
    )

    it.each(['scripts/build.ts', 'bin/cli.js', '.husky/pre-commit.mjs'])(
      '%s, a JS/TS file, edited or with only a mode change',
      (filename) => {
        expect(scriptEntries(edited(filename))).toEqual([])
        expect(scriptEntries(modeOnly(filename))).toEqual([])
      },
    )
  })

  describe('marks a likely permission change', () => {
    it.each(['scripts/deploy.sh', '.husky/pre-commit', 'tools/setup.Bash', 'bin/run'])(
      'on a mode-only change to %s',
      (filename) => {
        expect(scriptEntries(modeOnly(filename))).toEqual(PERMISSION)
      },
    )

    // Any extension counts in a runnable folder, as with R018.
    it.each(['scripts/build.py', 'bin/protoc'])('on %s in a runnable folder', (filename) => {
      expect(scriptEntries(modeOnly(filename))).toEqual(PERMISSION)
    })

    it('only once, with no plain script entry as well', () => {
      expect(getFilesToReview([modeOnly('scripts/deploy.sh')])).toEqual([
        { filename: 'scripts/deploy.sh', kind: 'script', likelyPermissionChange: true },
      ])
    })
  })

  describe("doesn't mark a likely permission change", () => {
    // A too-large diff has no patch but still reports its line counts.
    it('on a script with no patch whose lines changed', () => {
      expect(scriptEntries(modeOnly('scripts/deploy.sh', { additions: 900 }))).toEqual(SCRIPT)
    })

    it.each(['added', 'renamed', 'changed', 'removed'] as const)(
      'on a %s script with no content',
      (status) => {
        expect(scriptEntries(modeOnly('scripts/deploy.sh', { status }))).toEqual(SCRIPT)
      },
    )

    it.each(['LICENSE', 'Makefile', 'tools/run.py', 'README.md'])(
      'on %s, which no folder or extension makes runnable',
      (filename) => {
        expect(scriptEntries(modeOnly(filename))).toEqual([])
      },
    )
  })

  it('gives a script its other kinds too', () => {
    expect(getFilesToReview([modeOnly('scripts/auth/rotate-keys.sh')]).map((e) => e.kind)).toEqual([
      'auth',
      'script',
    ])
  })
})

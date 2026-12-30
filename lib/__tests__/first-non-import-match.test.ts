/**
 * firstNonImportMatch (lib/diff/util/first-non-import-match.ts; the user, 2026-12-24): the added line a one-finding-per-file
 * rule reports is the first match that isn't an import line, else the first matching import.
 * Through the rules: rules.first-non-import-match.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { firstNonImportMatch } from '@/lib/diff/util/first-non-import-match'

/** Matches lines containing `md5`, quoting `md5(` when the line calls it. */
const md5 = (line: string): string | null => {
  if (line.includes('md5(')) return 'md5('

  return line.includes('md5') ? 'md5' : null
}

describe('firstNonImportMatch', () => {
  it('skips a matching import for a later matching use', () => {
    const added = [`import md5 from "md5";`, 'const x = 1;', 'const d = md5(pw);']

    expect(firstNonImportMatch(added, md5)).toEqual({ index: 2, match: 'md5(' })
  })

  it('reports the first of several uses', () => {
    const added = ['md5(a);', 'md5(b);']

    expect(firstNonImportMatch(added, md5)).toEqual({ index: 0, match: 'md5(' })
  })

  it('reports a use before the import as it is', () => {
    const added = ['md5(a);', `import md5 from "md5";`]

    expect(firstNonImportMatch(added, md5)?.index).toBe(0)
  })

  it('falls back to the first matching import when nothing else matches', () => {
    const added = ['const x = 1;', `import md5 from "md5";`, `export * from "md5";`]

    expect(firstNonImportMatch(added, md5)).toEqual({ index: 1, match: 'md5' })
  })

  it('skips import lines that do not match', () => {
    const added = [`import fs from "fs";`, 'const d = md5(pw);']

    expect(firstNonImportMatch(added, md5)).toEqual({ index: 1, match: 'md5(' })
  })

  it('is null when no line matches', () => {
    expect(firstNonImportMatch([`import fs from "fs";`, 'const x = 1;'], md5)).toBeNull()
  })

  it('is null for no added lines', () => {
    expect(firstNonImportMatch([], md5)).toBeNull()
  })

  it('skips a type-only import, even as the only match', () => {
    expect(firstNonImportMatch([`import type { Md5 } from "md5";`], md5)).toBeNull()
  })

  it('skips every line of a type-only import over several lines, up to its `}`', () => {
    expect(
      firstNonImportMatch(['import type {', '  md5,', `} from "md5";`], md5, [1, 2, 3]),
    ).toBeNull()
  })

  it('matches again after the type block closes', () => {
    const added = ['import type {', '  Md5,', `} from "md5";`, `import md5 from "md5";`]

    expect(firstNonImportMatch(added, md5, [1, 2, 3, 4])).toEqual({ index: 3, match: 'md5' })
  })

  it('stops the skip at a gap in the line numbers, as when the `}` is unchanged', () => {
    const added = ['import type {', 'const d = md5(pw);']

    expect(firstNonImportMatch(added, md5, [1, 41])).toEqual({ index: 1, match: 'md5(' })
  })

  it('stops the skip at a gap inside the block', () => {
    const added = ['import type {', '  Md5,', 'md5(pw);']

    expect(firstNonImportMatch(added, md5, [1, 2, 40])?.index).toBe(2)
  })

  it('skips only the first line of a type block without line numbers', () => {
    const added = ['import type {', '  md5,', `} from "md5";`]

    expect(firstNonImportMatch(added, md5)?.index).toBe(1)
  })

  it('skips only one line for a type-only import closed on its line', () => {
    const added = [`import type { Md5 } from "md5";`, '  md5,']

    expect(firstNonImportMatch(added, md5)?.index).toBe(1)
  })

  it('skips an inline-type import over several lines, joined by its line numbers', () => {
    const added = ['import {', '  type Md5,', `} from "md5";`]

    expect(firstNonImportMatch(added, md5, [1, 2, 3])).toBeNull()
    expect(firstNonImportMatch(added, md5)?.index).toBe(2)
  })

  it('tests each line of a mixed import over several lines', () => {
    const added = ['import {', '  type Md5,', '  md5,', `} from "md5";`]

    expect(firstNonImportMatch(added, md5, [1, 2, 3, 4])?.index).toBe(2)
  })
})

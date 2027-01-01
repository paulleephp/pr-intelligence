/**
 * buildFileTypeRows (S6-T16, D11): changed files and lines per file type, for "Files by type".
 * Most files first, ties in FILE_TYPE_LABELS order (Frontend, Backend, Tests, Docs, Config), types
 * with no files left out. Unchanged files don't count; unscanned ones do.
 */
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { countChangedFiles } from '../_lib/change-summary'
import { buildFileTypeRows } from '../_lib/file-types'
import { buildAnalysis, FILES, UNSCANNED } from './report-fixtures'

const file = (
  filename: string,
  additions = 1,
  deletions = 0,
  overrides: Partial<ChangedFile> = {},
): ChangedFile => ({
  filename,
  status: 'modified',
  additions,
  deletions,
  patch: '@@ -1 +1 @@\n+x',
  ...overrides,
})

// One file of each type, as getFileType sorts them.
const ONE_OF_EACH = {
  frontend: file('app/page.tsx'),
  backend: file('server/app.ts'),
  tests: file('server/app.test.ts'),
  docs: file('docs/guide.md'),
  config: file('tsconfig.json'),
}

const rowsFor = (files: ChangedFile[]) => buildFileTypeRows(buildAnalysis(files))
const types = (files: ChangedFile[]) => rowsFor(files).map((row) => row.type)

describe('buildFileTypeRows', () => {
  it('counts the files and adds up the lines of each type', () => {
    const rows = rowsFor([
      file('server/a.ts', 10, 2),
      file('server/b.ts', 5, 1),
      file('app/page.tsx', 3, 4),
    ])

    expect(rows).toEqual([
      { type: 'backend', files: 2, additions: 15, deletions: 3 },
      { type: 'frontend', files: 1, additions: 3, deletions: 4 },
    ])
  })

  it('puts the type with the most files first', () => {
    const docs = [file('docs/a.md'), file('docs/b.md'), file('docs/c.md')]
    const config = [file('tsconfig.json'), file('.npmrc')]

    expect(types([ONE_OF_EACH.frontend, ...config, ...docs])).toEqual([
      'docs',
      'config',
      'frontend',
    ])
  })

  it('breaks ties in the order Frontend, Backend, Tests, Docs, Config', () => {
    const reversed = Object.values(ONE_OF_EACH).reverse()

    expect(types(reversed)).toEqual(['frontend', 'backend', 'tests', 'docs', 'config'])
  })

  it('ranks by files, not lines', () => {
    const rows = rowsFor([file('docs/a.md', 1), file('docs/b.md', 1), file('server/a.ts', 900)])

    expect(rows.map((row) => row.type)).toEqual(['docs', 'backend'])
  })

  it('leaves out types with no files', () => {
    expect(types([ONE_OF_EACH.tests])).toEqual(['tests'])
  })

  it('leaves out unchanged files, and a type that has only those', () => {
    const rows = rowsFor([ONE_OF_EACH.frontend, UNSCANNED.unchanged])

    expect(rows).toEqual([{ type: 'frontend', files: 1, additions: 1, deletions: 0 }])
  })

  it('counts unscanned files with their lines', () => {
    // Binary (0/0) and a removed file with no patch (0/40), both Backend.
    const rows = rowsFor([UNSCANNED.binary, UNSCANNED.noPatch])

    expect(rows).toEqual([{ type: 'backend', files: 2, additions: 0, deletions: 40 }])
  })

  it('counts a file with no type as Backend (FALLBACK_FILE_TYPE)', () => {
    const analysis = buildAnalysis([ONE_OF_EACH.docs])
    delete analysis.analysis.fileTypes['docs/guide.md']

    expect(buildFileTypeRows(analysis)).toEqual([
      { type: 'backend', files: 1, additions: 1, deletions: 0 },
    ])
  })

  it("adds up to the summary's changed files, with unchanged and unscanned files in the PR", () => {
    const analysis = buildAnalysis([
      ...Object.values(FILES),
      ...Object.values(UNSCANNED),
      ...Object.values(ONE_OF_EACH),
    ])
    const total = buildFileTypeRows(analysis).reduce((sum, row) => sum + row.files, 0)

    expect(total).toBe(countChangedFiles(analysis.prChangeSummary))
    // Every UNSCANNED file but the unchanged one.
    expect(total).toBe(Object.keys(FILES).length + 4 + 5)
  })

  it('returns no rows for a PR with no changed files', () => {
    expect(rowsFor([])).toEqual([])
    expect(rowsFor([UNSCANNED.unchanged])).toEqual([])
  })
})

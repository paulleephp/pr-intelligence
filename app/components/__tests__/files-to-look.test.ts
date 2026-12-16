/**
 * The "Files to look at" helpers (S7-T24, D19, app/components/_lib/files-to-look.ts): one row per
 * file with its kinds in a fixed order, groups for long lists, and the tags beside each path.
 * The card: FilesToLookAt.test.tsx. The Not scanned reasons: unscanned-reasons.test.ts.
 */
import { describe, expect, it } from 'vitest'
import type { FileToReview } from '@/lib/types/diff/files-to-review'
import {
  allKindTags,
  buildLookRows,
  groupLookRows,
  groupTags,
  LOOK_KIND_ORDER,
  lookKindLabel,
} from '../_lib/files-to-look'

const entry = (filename: string, kind: FileToReview['kind'], more: Partial<FileToReview> = {}) => ({
  filename,
  kind,
  ...more,
})

describe('buildLookRows', () => {
  it('merges the entries of one file into one row, kinds in the fixed order', () => {
    const rows = buildLookRows([
      entry('scripts/auth/rotate.sh', 'auth'),
      entry('scripts/auth/rotate.sh', 'script'),
    ])

    expect(rows).toEqual([
      {
        filename: 'scripts/auth/rotate.sh',
        entries: [
          entry('scripts/auth/rotate.sh', 'script'),
          entry('scripts/auth/rotate.sh', 'auth'),
        ],
      },
    ])
  })

  it('orders rows by their first kind, then by path', () => {
    const rows = buildLookRows([
      entry('src/auth/a.ts', 'auth'),
      entry('package.json', 'dependencies'),
      entry('db/migrations/2.sql', 'migration', { change: 'added' }),
      entry('.env.example', 'env'),
      entry('db/migrations/1.sql', 'migration', { change: 'modified' }),
    ])

    expect(rows.map((row) => row.filename)).toEqual([
      'db/migrations/1.sql',
      'db/migrations/2.sql',
      '.env.example',
      'package.json',
      'src/auth/a.ts',
    ])
  })

  it('gives no rows for an empty list', () => {
    expect(buildLookRows([])).toEqual([])
  })
})

describe('groupLookRows', () => {
  it('puts each row under its first kind, groups in the fixed order, none empty', () => {
    const rows = buildLookRows([
      entry('src/security/csp.ts', 'security'),
      entry('.github/workflows/ci.yml', 'ci'),
      entry('db/migrations/1.sql', 'migration', { change: 'deleted' }),
      entry('db/migrations/1.sql', 'tests'),
    ])

    expect(
      groupLookRows(rows).map(({ kind, label, rows }) => [
        kind,
        label,
        rows.map((r) => r.filename),
      ]),
    ).toEqual([
      ['migration', 'Migrations', ['db/migrations/1.sql']],
      ['ci', 'CI', ['.github/workflows/ci.yml']],
      ['security', 'Security', ['src/security/csp.ts']],
    ])
  })

  it('has the order Migrations, Env files, Config, Dependencies, CI, Infrastructure, Scripts, Auth, Security, Tests removed', () => {
    const rows = buildLookRows(
      [...LOOK_KIND_ORDER].reverse().map((kind) => entry(`${kind}.x`, kind)),
    )

    expect(groupLookRows(rows).map((group) => group.label)).toEqual([
      'Migrations',
      'Env files',
      'Config',
      'Dependencies',
      'CI',
      'Infrastructure',
      'Scripts',
      'Auth',
      'Security',
      'Tests removed',
    ])
  })
})

describe('tags', () => {
  it.each([
    [entry('a', 'migration', { change: 'added' }), 'Migration added'],
    [entry('a', 'migration', { change: 'deleted' }), 'Migration deleted'],
    [entry('a', 'script', { likelyPermissionChange: true }), 'Script, likely a permission change'],
    [entry('a', 'script'), 'Script'],
    [entry('a', 'env'), 'Env file'],
    [entry('a', 'config'), 'Config'],
    [entry('a', 'dependencies'), 'Dependencies'],
    [entry('a', 'ci'), 'CI'],
    [entry('a', 'infrastructure'), 'Infrastructure'],
    [entry('a', 'auth'), 'Auth'],
    [entry('a', 'security'), 'Security'],
    [entry('a', 'tests'), 'Tests removed'],
  ])('labels %o as %s', (given, label) => {
    expect(lookKindLabel(given)).toBe(label)
  })

  const [row] = buildLookRows([
    entry('scripts/auth/rotate.sh', 'auth'),
    entry('scripts/auth/rotate.sh', 'script', { likelyPermissionChange: true }),
  ])

  it('lists every kind as a tag when the list is short', () => {
    expect(allKindTags(row)).toEqual(['Script, likely a permission change', 'Auth'])
  })

  it("in a group, gives the first kind's detail, then the other kinds", () => {
    expect(groupTags(row)).toEqual(['Likely a permission change', 'also Auth'])
  })

  it.each([
    [[entry('m.sql', 'migration', { change: 'modified' })], ['Modified']],
    [
      [entry('m.sql', 'migration', { change: 'added' }), entry('m.sql', 'tests')],
      ['Added', 'also Tests removed'],
    ],
    [[entry('.env', 'env')], []],
    [[entry('.env', 'env'), entry('.env', 'config')], ['also Config']],
  ])('in a group, tags %# as %o', (entries, tags) => {
    expect(groupTags(buildLookRows(entries)[0])).toEqual(tags)
  })
})

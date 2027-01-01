/**
 * analysis.filesToReview (lib/diff/files-to-review.ts, S7-T22): changed files a reviewer may want
 * to open, found by path alone, with no severity. JS/TS files are listed only as config or
 * migration; their other risks are findings. Script entries: files-to-review.scripts.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { getFilesToReview } from '@/lib/diff/files-to-review'
import type { PRFileStatus } from '@/lib/types/diff/file'
import { file } from './fixtures/rules'

/** The entries for one file, without its filename. */
const entriesFor = (filename: string, status: PRFileStatus = 'modified') =>
  getFilesToReview([file({ filename, status })]).map(({ filename: _, ...rest }) => rest)

const kindsOf = (filename: string, status?: PRFileStatus) =>
  entriesFor(filename, status).map((e) => e.kind)

describe('filesToReview: migrations', () => {
  it.each([
    ['added', 'added'],
    ['modified', 'modified'],
    ['renamed', 'modified'],
    ['changed', 'modified'],
    ['removed', 'deleted'],
    ['deleted', 'deleted'],
  ] as const)('lists a %s migration with change %s', (status, change) => {
    expect(entriesFor('db/migrations/001_init.sql', status)).toEqual([
      { kind: 'migration', change },
    ])
  })

  it.each(['copied', 'unchanged'] as const)("doesn't list a %s migration", (status) => {
    expect(entriesFor('db/migrations/001_init.sql', status)).toEqual([])
  })

  it.each([
    'migrations/20240101_add_users.sql',
    'prisma/migration/0001/migration.sql',
    'DB/Migrations/001.sql',
    'src/db/migrations/001_users.ts', // JS/TS migrations are listed too
  ])('lists %s', (filename) => {
    expect(kindsOf(filename)).toEqual(['migration'])
  })

  it.each([
    'src/migrationUtils.ts', // no directory segment
    'docs/migrations.md', // file, not a directory
    'src/data-migrations/x.ts', // segment must match exactly
  ])("doesn't list %s", (filename) => {
    expect(kindsOf(filename)).toEqual([])
  })
})

describe('filesToReview: kinds by path', () => {
  it.each([
    ['package.json', 'dependencies'],
    ['apps/web/package.json', 'dependencies'],
    ['go.mod', 'dependencies'],
    ['Cargo.toml', 'dependencies'],
    ['requirements.txt', 'dependencies'],
    ['requirements-dev.txt', 'dependencies'],
    ['requirements/base.in', null],
    ['yarn.lock', 'dependencies'],
    ['package-lock.json', 'dependencies'],
    ['pnpm-lock.yaml', 'dependencies'],
    ['.env', 'env'],
    ['.env.production', 'env'],
    ['apps/api/.env.local', 'env'],
    ['tsconfig.json', 'config'],
    ['tsconfig.build.json', 'config'],
    ['Dockerfile', 'config'],
    ['Dockerfile.dev', 'config'],
    ['.npmrc', 'config'],
    ['.envrc', 'config'], // an rc file, not a .env name (S8-C25)
    ['.github/workflows/ci.yml', 'ci'],
    ['deploy/k8s/deployment.yaml', 'infrastructure'],
    ['kubernetes/service.yaml', 'infrastructure'],
    ['terraform/main.tf', 'infrastructure'],
    ['infra/prod.tfvars', 'infrastructure'],
    ['infra/main.tf.json', 'infrastructure'],
    ['docker-compose.yml', 'infrastructure'],
    ['docker-compose.prod.yaml', 'infrastructure'],
    ['charts/api/Chart.yaml', 'infrastructure'],
    ['charts/api/values-prod.yaml', 'infrastructure'],
    ['charts/api/templates/_helpers.tpl', 'infrastructure'],
    ['config/auth.yaml', 'auth'],
    ['templates/login.html', 'auth'],
    ['config/security.yaml', 'security'],
    ['docs/Encryption.md', 'security'],
  ])('lists %s as %s', (filename, kind) => {
    expect(kindsOf(filename)).toEqual(kind ? [kind] : [])
  })

  it.each([
    ['.env.example.md', 'a Markdown file'],
    ['.github/dependabot.yml', 'not in .github/workflows/'],
    ['docker-compose.json', 'not YAML'],
    ['notes/main.tf.md', 'a Markdown file'],
    ['charts/values.yaml', 'not in a chart folder'],
    ['src/k8s.ts.md', 'not a k8s folder'],
    ['README.md', 'an ordinary file'],
    ['app/models.py', 'an ordinary file'],
    ['tsconfig.json.bak', 'not a config name'],
  ])("doesn't list %s (%s)", (filename) => {
    expect(kindsOf(filename)).toEqual([])
  })

  it('gives a file one entry per kind it matches', () => {
    expect(kindsOf('infra/k8s/auth/secrets.yaml')).toEqual(['infrastructure', 'auth'])
  })

  it.each(['added', 'modified', 'renamed', 'changed', 'removed', 'deleted'] as const)(
    'lists a %s file',
    (status) => {
      expect(kindsOf('.env', status)).toEqual(['env'])
    },
  )

  it.each(['copied', 'unchanged'] as const)("doesn't list a %s file", (status) => {
    expect(kindsOf('.env', status)).toEqual([])
    expect(kindsOf('Dockerfile', status)).toEqual([])
  })

  it.each([
    ['tests/test_login.py', 'removed', ['tests']],
    ['src/fixtures/github.json', 'deleted', ['tests']],
    ['spec/billing.spec.rb', 'removed', ['tests']],
    ['tests/test_login.py', 'modified', []],
    ['src/__tests__/a.test.ts', 'removed', ['tests']],
    ['src/__tests__/a.test.ts', 'modified', []],
  ] as const)('lists %s (%s) as %j', (filename, status, kinds) => {
    expect(kindsOf(filename, status)).toEqual(kinds)
  })
})

describe('filesToReview: JS/TS files only as config, migration or removed tests', () => {
  it.each([
    ['next.config.mjs', ['config']],
    ['webpack.config.ts', ['config']],
    ['db/migrations/001.ts', ['migration']],
    ['scripts/build.ts', []],
    ['bin/cli.js', []],
    ['src/auth/a.ts', []],
    ['src/security/keys.ts', []],
    ['deploy/k8s/manifest.ts', []],
    ['.github/workflows/build.js', []],
    ['next.config.helper.ts', []],
  ] as const)('lists %s as %j', (filename, kinds) => {
    expect(kindsOf(filename)).toEqual(kinds)
  })

  it('leaves JS/TS auth and security paths to R01 and R08', () => {
    const { filesToReview, aggregate } = analyzeDiff([file({ filename: 'src/auth/a.ts' })])

    expect(filesToReview).toEqual([])
    expect(aggregate.findings.map((f) => f.ruleId)).toEqual(['R01'])
  })
})

describe('filesToReview through analyzeDiff', () => {
  it('lists the files in changed-file order, with their filenames, and gives them no finding', () => {
    const analysis = analyzeDiff([
      file({ filename: 'src/a.ts' }),
      file({ filename: 'package.json' }),
      file({ filename: 'db/migrations/1.sql', status: 'added' }),
      file({ filename: '.env' }),
    ])

    expect(analysis.filesToReview).toEqual([
      { filename: 'package.json', kind: 'dependencies' },
      { filename: 'db/migrations/1.sql', kind: 'migration', change: 'added' },
      { filename: '.env', kind: 'env' },
    ])
    expect(analysis.aggregate.findings).toEqual([])
  })

  it('lists a file with no patch or a binary patch too', () => {
    const { filesToReview } = analyzeDiff([
      file({ filename: 'db/migrations/1.sql', status: 'removed', patch: '', additions: 0 }),
    ])

    expect(filesToReview).toEqual([
      { filename: 'db/migrations/1.sql', kind: 'migration', change: 'deleted' },
    ])
  })

  it('returns an empty list for a PR with no changed files', () => {
    expect(analyzeDiff([]).filesToReview).toEqual([])
  })
})

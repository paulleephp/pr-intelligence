/**
 * lib/llm/paths.ts (S7-T1): which files "Ask Claude" may send. JS/TS code only, never tests or
 * fixtures, `.env*`, tool config or migration files. Schema files may go (user, 2026-12-28).
 * Which files are test code or tool config: file-kind.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { isEnvConfigOrMigration, isSendableFile } from '@/lib/llm/paths'

describe('isSendableFile', () => {
  it.each([
    ['src/routes/login.ts', true],
    ['src/App.tsx', true],
    ['lib/a.mjs', true],
    ['src/config.ts', true],
    ['src/app.config.ts', true], // no known tool's config (S8-C25)
    ['src/rc-slider.tsx', true],
    ['src/db/schema.ts', true],
    ['README.md', false],
    ['package.json', false],
    ['src/a.test.ts', false],
    ['__tests__/a.ts', false],
    ['db/migrations/001.ts', false],
    ['vite.config.ts', false],
    ['.eslintrc.cjs', false],
    ['next.config.mjs', false],
    ['src/__fixtures__/users.ts', false],
  ])('%s: %s', (filename, sendable) => {
    expect(isSendableFile(filename)).toBe(sendable)
  })
})

describe('isEnvConfigOrMigration', () => {
  it.each([
    '.env',
    '.env.production',
    'apps/web/.env.local',
    'migrations/1.js',
    'db/migrations/002.ts',
    '.npmrc',
    'tailwind.config.ts',
    '.prettierrc.js',
    '.envrc.ts', // an rc file with an extension (S8-C25)
  ])('matches %s', (filename) => {
    expect(isEnvConfigOrMigration(filename)).toBe(true)
  })

  it.each([
    'src/env.ts',
    'src/db/schema.ts',
    'src/migrate-users.ts',
    'src/config.ts',
    'src/app.config.ts',
    'src/server.ts',
  ])("doesn't match %s", (filename) => {
    expect(isEnvConfigOrMigration(filename)).toBe(false)
  })
})

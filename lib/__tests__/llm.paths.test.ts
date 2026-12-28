/**
 * lib/llm/paths.ts (S7-T1): which files "Ask Claude" may send. JS/TS code only, never tests or
 * fixtures, `.env*`, config or migration files. Schema files may go (user, 2026-12-28).
 */
import { describe, expect, it } from 'vitest'
import {
  isEnvConfigOrMigration,
  isNeverSentPath,
  isSendableFile,
  isTestCode,
} from '@/lib/llm/paths'

describe('isSendableFile', () => {
  it.each([
    ['src/routes/login.ts', true],
    ['src/App.tsx', true],
    ['lib/a.mjs', true],
    ['src/config.ts', true],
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
  ])('%s: %s', (filename, sendable) => {
    expect(isSendableFile(filename)).toBe(sendable)
  })
})

describe('isEnvConfigOrMigration', () => {
  it.each(['.env', '.env.production', 'apps/web/.env.local', 'migrations/1.js', '.npmrc'])(
    'matches %s',
    (filename) => {
      expect(isEnvConfigOrMigration(filename)).toBe(true)
    },
  )

  it.each(['src/env.ts', '.envrc.ts', 'src/db/schema.ts', 'src/migrate-users.ts'])(
    "doesn't match %s",
    (filename) => {
      expect(isEnvConfigOrMigration(filename)).toBe(false)
    },
  )
})

describe('isNeverSentPath', () => {
  // The named paths above, and any tool's `*.config.*` or `.*rc` file too.
  it.each([
    ['.env.local', true],
    ['db/migrations/002.ts', true],
    ['tailwind.config.ts', true],
    ['.prettierrc.js', true],
    ['src/config.ts', false],
    ['src/server.ts', false],
  ])('%s: %s', (filename, neverSent) => {
    expect(isNeverSentPath(filename)).toBe(neverSent)
  })
})

describe('isTestCode', () => {
  it.each([
    ['src/a.test.ts', true],
    ['src/a.spec.js', true],
    ['test/helpers.ts', true],
    ['src/fixtures/user.ts', true],
    ['src/testimonials.tsx', false],
    ['src/contest/entry.ts', false],
  ])('%s: %s', (filename, isTest) => {
    expect(isTestCode(filename)).toBe(isTest)
  })
})

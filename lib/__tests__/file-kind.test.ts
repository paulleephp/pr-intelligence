/**
 * lib/diff/util/file-kind.ts and its regexes (S8-C25): the one definition of test, fixture and
 * tool-config files that every feature skips. Config is known tools only (the user, 2026-12-31).
 */
import { describe, expect, it } from 'vitest'
import {
  FIXTURE_FOLDER,
  TEST_FILE_NAME,
  TEST_FOLDER,
  TOOL_CONFIG_FILE,
} from '@/lib/diff/regex/file-kind'
import {
  isFixture,
  isSkipped,
  isTest,
  isTestOrFixture,
  isToolConfig,
} from '@/lib/diff/util/file-kind'

describe('TEST_FOLDER', () => {
  it.each([
    'src/__tests__/a.ts',
    'packages/api/test/a.ts',
    'tests/a.ts',
    'Tests/a.ts',
    'e2e/a.ts',
    'apps/web/E2E/login.spec.ts',
  ])('matches %s', (path) => {
    expect(TEST_FOLDER.test(path)).toBe(true)
  })

  it.each(['src/contest/entry.ts', 'src/testing.ts', 'src/latest/a.ts', 'src/test.ts'])(
    "doesn't match %s",
    (path) => {
      expect(TEST_FOLDER.test(path)).toBe(false)
    },
  )
})

describe('TEST_FILE_NAME', () => {
  it.each(['src/auth/login.spec.tsx', 'src/A.Test.ts', 'a.test.js'])('matches %s', (path) => {
    expect(TEST_FILE_NAME.test(path)).toBe(true)
  })

  it.each(['src/protest.ts', 'src/test-utils.ts', 'src/a.test/index.ts', 'src/spec.ts'])(
    "doesn't match %s",
    (path) => {
      expect(TEST_FILE_NAME.test(path)).toBe(false)
    },
  )
})

describe('FIXTURE_FOLDER', () => {
  it.each(['src/fixture/keys.ts', 'src/fixtures/a.ts', 'src/__fixtures__/a.ts', 'Fixtures/a.ts'])(
    'matches %s',
    (path) => {
      expect(FIXTURE_FOLDER.test(path)).toBe(true)
    },
  )

  it.each(['src/fixtures.ts', 'src/my-fixtures/a.ts', 'src/__mocks__/a.ts'])(
    "doesn't match %s",
    (path) => {
      expect(FIXTURE_FOLDER.test(path)).toBe(false)
    },
  )
})

describe('TOOL_CONFIG_FILE', () => {
  it.each([
    'vite.config.ts',
    'apps/web/next.config.mjs',
    'tailwind.config.js',
    'eslint.config.mjs',
    'Vitest.Config.mts',
    '.eslintrc.js',
    '.prettierrc.cjs',
    'packages/ui/.babelrc',
    '.npmrc',
    'tsconfig.json',
    'tsconfig.build.json',
    'Dockerfile',
    'docker/Dockerfile.dev',
  ])('matches %s', (path) => {
    expect(TOOL_CONFIG_FILE.test(path)).toBe(true)
  })

  it.each([
    'src/app.config.ts',
    'auth.config.ts',
    'src/config.ts',
    'src/config/index.ts',
    'config.ts',
    'src/rc-slider.tsx',
    'src/source.ts',
    'src/app.configure.ts',
    'src/myvite.config.ts',
    'tsconfig.json.bak',
    'next.config.helper.ts',
    'eslint.config.utils.js',
  ])("doesn't match %s", (path) => {
    expect(TOOL_CONFIG_FILE.test(path)).toBe(false)
  })
})

// Each path with what it is: [isTest, isFixture, isToolConfig].
const KINDS: [string, boolean, boolean, boolean][] = [
  ['src/a.test.ts', true, false, false],
  ['src/__tests__/a.ts', true, false, false],
  ['e2e/login.ts', true, false, false],
  ['src/__fixtures__/keys.ts', false, true, false],
  ['test/fixtures/users.ts', true, true, false],
  ['vite.config.ts', false, false, true],
  ['.eslintrc.js', false, false, true],
  ['src/app.config.ts', false, false, false],
  ['src/routes/login.ts', false, false, false],
]

describe('the kinds', () => {
  it.each(KINDS)('%s: test %s, fixture %s, tool config %s', (path, test, fixture, config) => {
    expect(isTest(path)).toBe(test)
    expect(isFixture(path)).toBe(fixture)
    expect(isTestOrFixture(path)).toBe(test || fixture)
    expect(isToolConfig(path)).toBe(config)
    expect(isSkipped(path)).toBe(test || fixture || config)
  })
})

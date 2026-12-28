/**
 * lib/llm/exclusions.ts and hasAnySecret (lib/diff/secret.ts), S7-T1: which paths may be sent, and
 * the secret scan over text as it will be sent: removed and context lines count, comments too,
 * and a line too long to scan whole counts as a possible secret.
 */
import { describe, expect, it } from 'vitest'
import { SECRET_SCAN_LINE_LIMIT } from '@/lib/diff/constants/secret/line-filters'
import { detectSecrets, hasAnySecret } from '@/lib/diff/secret'
import {
  hasLongLine,
  hasSecret,
  isExcludedPath,
  isListed,
  isTestCode,
  textHasSecret,
} from '@/lib/llm/exclusions'
import type { PatchLine } from '@/lib/types/llm/message'
import { FAKE } from './fixtures/rules'

const line = (text: string): PatchLine => ({ text, marker: text[0], newLine: 1, hunk: 0 })
const hunks = (added: string[]) => ({ added, removed: [], context: [] })

describe('isListed', () => {
  it.each([
    ['src/routes/login.ts', true],
    ['src/App.tsx', true],
    ['lib/a.mjs', true],
    ['src/config.ts', true],
    ['src/rc-slider.tsx', true],
    ['README.md', false],
    ['package.json', false],
    ['src/a.test.ts', false],
    ['__tests__/a.ts', false],
    ['db/migrations/001.ts', false],
    ['vite.config.ts', false],
    ['.eslintrc.cjs', false],
    ['next.config.mjs', false],
  ])('%s: %s', (filename, listed) => {
    expect(isListed({ filename })).toBe(listed)
  })
})

describe('isExcludedPath', () => {
  it.each(['.env', '.env.production', 'apps/web/.env.local', 'migrations/1.js', '.npmrc'])(
    'excludes %s',
    (filename) => {
      expect(isExcludedPath(filename)).toBe(true)
    },
  )

  it.each(['src/env.ts', '.envrc.ts', 'src/db/schema.ts', 'src/migrate-users.ts'])(
    "doesn't exclude %s",
    (filename) => {
      expect(isExcludedPath(filename)).toBe(false)
    },
  )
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

describe('hasLongLine', () => {
  // A line's text starts with its diff marker, which the scan doesn't read.
  it(`allows ${SECRET_SCAN_LINE_LIMIT} characters after the marker, not one more`, () => {
    const code = 'x'.repeat(SECRET_SCAN_LINE_LIMIT)

    expect(hasLongLine([line(`+${code}`)])).toBe(false)
    expect(hasLongLine([line(`+${code}x`)])).toBe(true)
    expect(hasLongLine([line(` ${code}x`)])).toBe(true)
  })
})

describe('hasSecret', () => {
  it.each([
    ['an added line', `+const id = '${FAKE.awsAccessKey}'`],
    ['a removed line', `-const token = '${FAKE.ghp}'`],
    ['a context line', ` const key = '${FAKE.stripeLive}'`],
    ['a line comment', `+// old key ${FAKE.ghp}`],
    ['a block comment line', `+ * ${FAKE.slackBot}`],
    [
      'a key past the scan limit',
      `+const pad = '${'x'.repeat(SECRET_SCAN_LINE_LIMIT)}${FAKE.ghp}'`,
    ],
  ])('finds a possible secret in %s', (_, text) => {
    expect(hasSecret([line(' const a = 1'), line(text)], 'src/a.ts')).toBe(true)
  })

  it('finds nothing in ordinary code', () => {
    expect(hasSecret([line('+const a = 1'), line('-// tidy up')], 'src/a.ts')).toBe(false)
  })
})

describe('textHasSecret', () => {
  it('scans every line of a text', () => {
    expect(textHasSecret(`Fixes the login\n\nUses ${FAKE.ghp} now`, 'pr.txt')).toBe(true)
    expect(textHasSecret('Fixes the login\n\nNo keys here', 'pr.txt')).toBe(false)
  })
})

describe('hasAnySecret', () => {
  it('matches a secret in a comment, which the rules skip on purpose', () => {
    const comment = hunks([`// ${FAKE.ghp}`])

    expect(detectSecrets(comment, 'src/a.ts')).toBeNull()
    expect(hasAnySecret(comment, 'src/a.ts')).toBe(true)
  })

  it.each([
    ['a token', `const t = '${FAKE.ghp}'`],
    ['a password', `const password = 'hunter2-is-not-safe'`],
    ['a private key', FAKE.privateKey('RSA ')],
  ])('matches %s, as the rules do', (_, code) => {
    expect(hasAnySecret(hunks([code]), 'src/a.ts')).toBe(true)
  })

  it('reads only added lines', () => {
    const removed = { added: [], removed: [`const t = '${FAKE.ghp}'`], context: [] }

    expect(hasAnySecret(removed, 'src/a.ts')).toBe(false)
  })

  it('finds nothing in ordinary code', () => {
    expect(hasAnySecret(hunks(['const a = 1', '// a comment']), 'src/a.ts')).toBe(false)
  })
})

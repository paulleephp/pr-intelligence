/**
 * lib/llm/secret-scan.ts and hasAnySecret (lib/diff/secret.ts), S7-T1: which text may hold a
 * secret, scanned as it will be sent. Removed and context lines count, comments too, and a line
 * too long for the detectors to read whole is held back as well.
 */
import { describe, expect, it } from 'vitest'
import { SECRET_SCAN_LINE_LIMIT } from '@/lib/diff/constants/secret/line-filters'
import { detectSecrets, hasAnySecret } from '@/lib/diff/secret'
import {
  codeOf,
  detectorsMatch,
  hasLongLine,
  mayHoldSecret,
  patchMayHoldSecret,
  textMayHoldSecret,
} from '@/lib/llm/secret-scan'
import type { PatchLine } from '@/lib/types/llm/message'
import { FAKE, secretFindings } from './fixtures/rules'

const patchLine = (text: string): PatchLine => ({ text, marker: text[0], newLine: 1, hunk: 0 })

/** One line exactly as long as the detectors read, and one a character longer. */
const LONGEST_SCANNED = 'x'.repeat(SECRET_SCAN_LINE_LIMIT)
const TOO_LONG = `${LONGEST_SCANNED}x`

describe('hasLongLine', () => {
  it(`allows ${SECRET_SCAN_LINE_LIMIT} characters, not one more`, () => {
    expect(hasLongLine(['a', LONGEST_SCANNED])).toBe(false)
    expect(hasLongLine(['a', TOO_LONG])).toBe(true)
  })
})

describe('codeOf', () => {
  it('cuts the diff marker off added, removed and context lines', () => {
    const lines = ['+added', '-removed', ' context'].map(patchLine)

    expect(codeOf(lines)).toEqual(['added', 'removed', 'context'])
  })
})

describe('detectorsMatch', () => {
  it.each([
    ['a token', `const id = '${FAKE.awsAccessKey}'`],
    ['a line comment', `// old key ${FAKE.ghp}`],
    ['a block comment line', ` * ${FAKE.slackBot}`],
  ])('matches %s', (_, code) => {
    expect(detectorsMatch(['const a = 1', code], 'src/a.ts')).toBe(true)
  })

  // The detectors read 300 characters: past them, only the length check catches a key.
  it('misses a key past the scan limit, which mayHoldSecret still holds back', () => {
    const lines = [`const pad = '${LONGEST_SCANNED}${FAKE.ghp}'`]

    expect(detectorsMatch(lines, 'src/a.ts')).toBe(false)
    expect(mayHoldSecret(lines, 'src/a.ts')).toBe(true)
  })

  it('finds nothing in ordinary code', () => {
    expect(detectorsMatch(['const a = 1', '// tidy up'], 'src/a.ts')).toBe(false)
  })
})

describe('mayHoldSecret', () => {
  it('holds back a line a detector matches, or one too long to check', () => {
    expect(mayHoldSecret([`const t = '${FAKE.ghp}'`], 'src/a.ts')).toBe(true)
    expect(mayHoldSecret([TOO_LONG], 'src/a.ts')).toBe(true)
    expect(mayHoldSecret(['const a = 1', LONGEST_SCANNED], 'src/a.ts')).toBe(false)
  })
})

describe('patchMayHoldSecret', () => {
  it.each([
    ['an added line', `+const id = '${FAKE.awsAccessKey}'`],
    ['a removed line', `-const token = '${FAKE.ghp}'`],
    ['a context line', ` const key = '${FAKE.stripeLive}'`],
    ['a 301-character line', `+${TOO_LONG}`],
  ])('holds back %s', (_, text) => {
    expect(patchMayHoldSecret([patchLine(' const a = 1'), patchLine(text)], 'src/a.ts')).toBe(true)
  })

  // The marker isn't code: a line of 300 characters after it is read whole.
  it('reads the 300 characters after the marker', () => {
    expect(patchMayHoldSecret([patchLine(`+${LONGEST_SCANNED}`)], 'src/a.ts')).toBe(false)
  })
})

describe('textMayHoldSecret', () => {
  it('scans every line of a text', () => {
    expect(textMayHoldSecret(`Fixes the login\n\nUses ${FAKE.ghp} now`, 'pr.txt')).toBe(true)
    expect(textMayHoldSecret('Fixes the login\n\nNo keys here', 'pr.txt')).toBe(false)
  })

  it('holds back a text with a line too long to check', () => {
    expect(textMayHoldSecret(`Short line\n${TOO_LONG}`, 'pr.txt')).toBe(true)
  })
})

describe('hasAnySecret', () => {
  const added = (lines: string[]) => ({ added: lines, removed: [], context: [] })

  it('matches a secret in a comment, which the rules skip on purpose', () => {
    const comment = added([`// ${FAKE.ghp}`])

    expect(detectSecrets(comment, 'src/a.ts')).toBeNull()
    expect(hasAnySecret(comment, 'src/a.ts')).toBe(true)
  })

  it.each([
    ['a token', `const t = '${FAKE.ghp}'`],
    ['a password', `const password = 'hunter2-is-not-safe'`],
    ['a private key', FAKE.privateKey('RSA ')],
  ])('matches %s, as the rules do', (_, code) => {
    expect(hasAnySecret(added([code]), 'src/a.ts')).toBe(true)
  })

  // R03 skips UI text under a secret-sounding name (S8-C9); "Ask Claude" still holds it back.
  it.each([
    ['a sentence', "PASSWORD_TOO_SHORT = 'Password must be at least 8 characters'"],
    ['a UI name and a sentence', "passwordLabel: 'Your password'"],
    ['a UI name', "api_key_hint = 'abcd1234'"],
  ])('matches UI text that R03 skips: %s', (_, code) => {
    expect(secretFindings(code)).toEqual([])
    expect(hasAnySecret(added([code]), 'src/a.ts')).toBe(true)
  })

  it('reads only added lines', () => {
    const removed = { added: [], removed: [`const t = '${FAKE.ghp}'`], context: [] }

    expect(hasAnySecret(removed, 'src/a.ts')).toBe(false)
  })

  it('finds nothing in ordinary code', () => {
    expect(hasAnySecret(added(['const a = 1', '// a comment']), 'src/a.ts')).toBe(false)
  })
})

/**
 * lib/shared/verbose-regex.ts (S8-C6): a regex written over several lines with # comments, the
 * whitespace and comments stripped. Shared by the engine's regexes and lib/url.ts, which the
 * frontend loads. lib/diff/regex/verbose.ts passes the same function on to the engine.
 */
import { describe, expect, it } from 'vitest'
import { verboseRegex as engineVerboseRegex } from '@/lib/diff/regex/verbose'
import { verboseRegex } from '@/lib/shared/verbose-regex'

describe('verboseRegex', () => {
  it('is the function the engine imports', () => {
    expect(engineVerboseRegex).toBe(verboseRegex)
  })

  it('strips whitespace, line breaks and # comments', () => {
    const regex = verboseRegex`
      # a comment line
      ^ foo   # a comment after code
      \d+ $
    `

    expect(regex.source).toBe('^foo\\d+$')
  })

  it('keeps an escaped space and an escaped #', () => {
    const regex = verboseRegex`a \x20 b \# c`

    expect(regex.test('a b#c')).toBe(true)
    expect(regex.test('ab#c')).toBe(false)
  })

  it('takes flags, and none by default', () => {
    expect(verboseRegex('gi')`abc`.flags).toBe('gi')
    expect(verboseRegex`abc`.flags).toBe('')
  })

  it('pastes in a string piece as it is and a RegExp piece as its pattern', () => {
    const digits = /\d+/
    const separator = '[-.]'
    const regex = verboseRegex`^ ${digits} ${separator} ${digits} $`

    expect(regex.source).toBe('^\\d+[-.]\\d+$')
    expect(regex.test('12-34')).toBe(true)
  })

  // A piece that would change the pattern without a word throws when the regex is built.
  it('throws for a RegExp piece with flags, which would be dropped', () => {
    const caseless = /abc/i

    expect(() => verboseRegex`${caseless}`).toThrow(/piece \/abc\/ has flags "i"/)
  })

  it.each([
    ['a string with a space', 'a b'],
    ['a string starting with #', '#abc'],
    ['a RegExp with a space', /a b/],
  ])('throws for %s, which the cleanup would strip', (_, piece) => {
    expect(() => verboseRegex`x ${piece}`).toThrow(/has whitespace or starts with #/)
  })
})

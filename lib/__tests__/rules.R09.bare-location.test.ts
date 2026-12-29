/**
 * R09 - unsafe navigation: a bare `location = …` (S8-C10). It counts only when its value comes
 * from a source an attacker controls, on the same line or one step back: the value is an
 * identifier that an earlier line of the patch assigns from a source. Code: lib/diff/navigation.ts,
 * ATTACKER_SOURCES in lib/diff/constants/navigation.ts and the patterns in
 * lib/diff/regex/navigation.ts. Prefixed writes: rules.R09.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { ATTACKER_SOURCES } from '@/lib/diff/constants/navigation'
import { findUnsafeNavigation } from '@/lib/diff/navigation'
import { IDENTIFIER_ASSIGNMENT } from '@/lib/diff/regex/navigation'
import { code, codeRuleIds } from './fixtures/rules'

const MESSAGE_START = 'Unsafe navigation: window.location assigned from a dynamic value in src/a.ts'

/** The text R09 quotes in its message for a patch, or null when it finds nothing. */
const quoted = (patch: string) => {
  const message = code(patch).unsafeNavigation?.message
  return message === undefined ? null : message.slice(`${MESSAGE_START}: "`.length, -1)
}

const joinNewLines = (...lines: string[]) => lines.join('\n')

describe('R09 - a bare location write from a source, on the same line', () => {
  // Each plain source, inside a call so it sits in a longer value.
  it.each(ATTACKER_SOURCES)('flags a value with %s', (source) => {
    const patch = `+location = wrap(${source}x);`

    expect(code(patch).unsafeNavigation).toMatchObject({ ruleId: 'R09', severity: 'high' })
  })

  it.each([
    ['location.hash', '+location = location.hash.slice(1);'],
    ['location.search', '+location = location.search;'],
    ['location.href', '+location = location.href + "#x";'],
    ['window.location.hash', '+location = window.location.hash.slice(1);'],
    ['document.location.search', '+location = document.location.search;'],
    [
      'new URLSearchParams(…).get(',
      "+location = new URLSearchParams(location.search).get('next');",
    ],
    ['an indented line', '+    location = document.referrer;'],
    ['no spaces around =', '+location=document.referrer;'],
    ['a javascript: URL built from a source', '+location = "javascript:" + window.name;'],
  ])('flags %s', (_, patch) => {
    expect(codeRuleIds(patch)).toContain('R09')
  })

  it('quotes the write and keeps the whole line as evidence', () => {
    const finding = code(
      '+  location = decodeURIComponent(location.hash.slice(1));',
    ).unsafeNavigation

    expect(finding?.message).toBe(
      `${MESSAGE_START}: "location = decodeURIComponent(location.hash.slice(1))"`,
    )
    expect(finding?.evidence).toBe('location = decodeURIComponent(location.hash.slice(1));')
  })

  // Sources are matched as written.
  it.each([
    ["another object's location", '+location = store.location.search;'],
    ['a part not from the URL', '+location = location.pathname;'],
    ['URLSearchParams without .get(', '+location = new URLSearchParams(params).toString();'],
    ['other letter case', '+location = Document.Referrer;'],
    ['a function call that is not a source', '+location = nearestStore(city);'],
  ])('does not flag %s', (_, patch) => {
    expect(codeRuleIds(patch)).not.toContain('R09')
  })
})

describe('R09 - a bare location write, one step back', () => {
  it.each([
    [
      'an added line',
      joinNewLines('+const target = decodeURIComponent(hash.slice(1));', '+location = target;'),
    ],
    ['a context line', joinNewLines(' const target = document.referrer;', '+location = target;')],
    [
      'a typed declaration',
      joinNewLines('+const target: string = decodeURI(h);', '+location = target;'),
    ],
    ['a plain assignment', joinNewLines('+target = window.name;', '+location = target;')],
    [
      'a write with a comment after it',
      joinNewLines('+const t = window.name;', '+location = t; // go'),
    ],
  ])('flags a value assigned from a source on %s', (_, patch) => {
    expect(quoted(patch)).toMatch(/^location = t/)
  })

  // banh-mi's review of #289 (f01eae8).
  it('flags a write inside braces and quotes only the write', () => {
    const patch = joinNewLines('+const target = window.name;', '+if (x) { location = target }')

    expect(quoted(patch)).toBe('location = target')
  })

  it.each([
    [
      'a source assigned after the write',
      joinNewLines('+location = target;', '+const target = window.name;'),
    ],
    [
      'a context line after the write',
      joinNewLines('+location = target;', ' const target = window.name;'),
    ],
    ['a removed line', joinNewLines('-const target = window.name;', '+location = target;')],
    [
      'an arrow parameter',
      joinNewLines('+const f = target => decodeURI(x);', '+location = target;'),
    ],
    ['a comparison', joinNewLines('+if (target == document.referrer) {}', '+location = target;')],
    ['a property', joinNewLines('+obj.target = document.referrer;', '+location = target;')],
    ['another name', joinNewLines('+const other = window.name;', '+location = target;')],
    ['a function call', joinNewLines('+const target = getTarget();', '+location = target;')],
    [
      'two steps back',
      joinNewLines('+const a = document.referrer;', '+const b = a;', '+location = b;'),
    ],
  ])('does not flag %s', (_, patch) => {
    expect(codeRuleIds(patch)).not.toContain('R09')
  })

  it('does not trace a value that is more than one identifier', () => {
    const patch = joinNewLines('+const target = window.name;', '+location = target.url;')

    expect(codeRuleIds(patch)).not.toContain('R09')
  })

  it("doesn't flag the brief's local variable named location", () => {
    const patch = joinNewLines('+let location = getCity();', '+location = nearestStore(location);')

    expect(codeRuleIds(patch)).not.toContain('R09')
  })

  // Without line numbers, every context line and the added lines before the write count.
  it('reads earlier added lines when the hunks have no line numbers', () => {
    const hunks = { added: ['const t = window.name;', 'location = t;'], removed: [], context: [] }
    const reversed = { ...hunks, added: [...hunks.added].reverse() }

    expect(findUnsafeNavigation(hunks, 'src/a.ts')?.ruleId).toBe('R09')
    expect(findUnsafeNavigation(reversed, 'src/a.ts')).toBeNull()
  })
})

// The one-step check reads the file once, not once per write (banh-mi's review of #289): before
// the fix, 2,000 short lines and 2,000 bare writes took 2.4 s in one file.
describe('R09 - one step back in a long file', () => {
  const COUNT = 2_000
  const repeated = (line: (i: number) => string) => Array.from({ length: COUNT }, (_, i) => line(i))

  it(`checks ${COUNT} bare writes after ${COUNT} lines in under 250 ms`, () => {
    const patch = joinNewLines(
      ...repeated((i) => `+const v${i} = f(a);`),
      ...repeated(() => '+location = t;'),
    )
    const start = performance.now()

    expect(codeRuleIds(patch)).not.toContain('R09')
    expect(performance.now() - start).toBeLessThan(250)
  })

  it('still finds a source at the top of a long file', () => {
    const patch = joinNewLines(
      '+const t = window.name;',
      ...repeated(() => '+other = t;'),
      '+location = t;',
    )

    expect(codeRuleIds(patch)).toContain('R09')
  })
})

describe('R09 - what a bare location write is not', () => {
  it.each([
    ['a comparison', '+if (location == document.referrer) {}'],
    ['a strict comparison', '+if (location === document.referrer) {}'],
    ["another object's location", '+x.location = document.referrer;'],
    ['a property of location', '+location.x = document.referrer;'],
    ['an object key', '+const o = { location: document.referrer };'],
    ['a let declaration', '+let location = decodeURI(x);'],
    ['a var declaration', '+var location = decodeURI(x);'],
    ['a const declaration', '+const location = decodeURI(x);'],
    ['+=', '+location += document.referrer;'],
    ['a safe target', '+location = "/home";'],
    ['a removed line', '-location = document.referrer;'],
  ])('does not flag %s', (_, patch) => {
    expect(codeRuleIds(patch)).not.toContain('R09')
  })

  // Decided 2026-11-23 and kept by S8-C10: without a source, a bare location is a local variable.
  it.each(['+location = next;', '+location = "/home" + path;'])(
    'does not flag a bare write without a source: %s',
    (patch) => {
      expect(codeRuleIds(patch)).not.toContain('R09')
    },
  )
})

describe('IDENTIFIER_ASSIGNMENT', () => {
  const names = (line: string) =>
    Array.from(line.matchAll(IDENTIFIER_ASSIGNMENT), ({ groups }) => groups?.name)

  it.each([
    ['const target = decodeURI(h)', ['target']],
    ['const target: string = decodeURI(h)', ['target']],
    ['let a = b', ['a']],
  ])('finds the name in %s', (line, expected) => {
    expect(names(line)).toEqual(expected)
  })

  it.each(['target == x', 'target === x', 'obj.target = x', 'target => decodeURI(x)', 'a.$b = c'])(
    'finds no assignment in %s',
    (line) => {
      expect(names(line)).toEqual([])
    },
  )

  // The type piece stops at the next `:`, so a long line is read once (f01eae8).
  it.each([
    ['one colon, then words', `a: ${'b '.repeat(25_000)}`],
    ['many colons', 'a:b '.repeat(12_500)],
  ])('reads a 50,000-character line quickly: %s', (_, line) => {
    const patch = joinNewLines(`+${line}`, '+location = a;')
    const start = performance.now()

    expect(codeRuleIds(patch)).not.toContain('R09')
    expect(performance.now() - start).toBeLessThan(250)
  })
})

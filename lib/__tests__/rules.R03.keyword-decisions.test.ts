/**
 * R03 - keyword names (KEYWORD_RULES in lib/diff/constants/secret/rules.ts): the cases decided in
 * P1 (PR #34, planning/POLISH-TASKS.md) and the documented limits (docs/KNOWN-LIMITATIONS.md,
 * "Passwords, API keys and SSH keys found by name"). The main cases:
 * rules.R03.keyword-names.test.ts. Since S8-C12 a name gives no R03 finding: these checks serve
 * only "Ask Claude"'s scan, so the tests here run them through findFirstTokenOrNameSecret
 * (getSecretsOutsideComments). "flags" means that scan finds it.
 */
import { describe, expect, it } from 'vitest'
import { getSecretsOutsideComments } from './fixtures/rules'

/** [ruleId, severity, message] of each R03 finding for one added line. */
const found = (line: string, filename = 'src/a.ts') =>
  getSecretsOutsideComments(line, filename).map((p) => [p.ruleId, p.severity, p.message])

const PASSWORD_FINDING = ['R03', 'critical', 'Potential password detected: password']

describe('R03 - keyword names: decided in P1', () => {
  // A name right after `type ` is a type alias, not a secret.
  it.each([
    `type PasswordMode = "plain" | "hashed";`,
    `type PasswordMode = "hashed";`,
    `export type ApiKeyHeader = "x-api-key";`,
  ])(`doesn't flag the type alias %s`, (line) => {
    expect(found(line)).toEqual([])
  })

  // A value followed by `|` is a union of literal types (NOT_UNION). A member typed as one literal
  // (`passwordMode: "hashed";`) is still flagged: a known false alarm.
  it(`doesn't flag the interface member passwordMode: "plain" | "hashed";`, () => {
    expect(found(`  passwordMode: "plain" | "hashed";`, 'src/types.ts')).toEqual([])
  })

  // Fixed during the #34 review: typed declarations, ["key"] and ??= / ||= weren't flagged in the
  // first version of the PR. Other languages' syntax (e.g. Go's :=) isn't tested: JS/TS focus.
  it.each([
    ['a typed declaration', 'src/a.ts', `const password: string = "hunter2xyz";`],
    ['a typed class field', 'src/a.ts', `private readonly password: string = "hunter2xyz";`],
    ['an optional typed field', 'src/a.ts', `password?: string = "hunter2xyz";`],
    ['a computed key', 'src/a.ts', `const opts = { ["password"]: "hunter2xyz" };`],
    ['a bracket assignment', 'src/a.ts', `config['password'] = 'hunter2xyz';`],
    ['??=', 'src/a.ts', `opts.password ??= "hunter2xyz";`],
    ['||=', 'src/a.ts', `opts.password ||= "hunter2xyz";`],
    ['&&=', 'src/a.ts', `opts.password &&= "hunter2xyz";`],
  ])('flags %s: %s: %s', (_label, filename, line) => {
    expect(found(line, filename)).toEqual([PASSWORD_FINDING])
  })

  // Values under 4 characters are skipped, as the generic *_secret rule already did.
  it.each([
    ['src/a.ts', `const password = "abc";`],
    ['src/a.ts', `const password = "";`],
  ])(`doesn't flag %s: %s, a value under 4 characters`, (filename, line) => {
    expect(found(line, filename)).toEqual([])
  })

  it(`flags const password = "abcd";, a 4-character value`, () => {
    expect(found(`const password = "abcd";`)).toEqual([PASSWORD_FINDING])
  })

  // In code a value must be quoted, so an unquoted number isn't a literal.
  it(`doesn't flag an unquoted number in code`, () => {
    expect(found('password = 12345678')).toEqual([])
  })

  // A public key isn't a secret. Private key blocks are caught by their header (value rule).
  it(`doesn't flag a public key in a string`, () => {
    const line = `const deployKey = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKq8 deploy@host";`

    expect(found(line)).toEqual([])
  })
})

describe('R03 - keyword names: known limitations (KNOWN-LIMITATIONS.md)', () => {
  it.each([
    [
      'a union type in the annotation',
      'src/a.ts',
      `const password: string | undefined = "hunter2xyz";`,
    ],
  ])('misses %s: %s: %s', (_label, filename, line) => {
    expect(found(line, filename)).toEqual([])
  })

  // `"password": label =` reads like a typed declaration (`password: string =`).
  it(`flags case "password": label = "Password"; (known false alarm)`, () => {
    expect(found(`case "password": label = "Password";`)).toEqual([PASSWORD_FINDING])
  })
})

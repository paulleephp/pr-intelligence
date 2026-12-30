/**
 * R03 - the token formats added in S8-C12 (the user, 2026-12-29): OpenAI, Anthropic, Google API,
 * GitLab, npm and SendGrid keys, each known by its prefix and its fixed or minimum length, and a
 * look-alike that must not match. Code: SECRET_VALUE_RULES in lib/diff/constants/secret/rules.ts.
 * The values are built here at run time, so secret scanners don't see whole keys in this file.
 */
import { describe, expect, it } from 'vitest'
import { hasAnySecret } from '@/lib/diff/secret'
import { getSecretFindings } from './fixtures/rules'

/** `length` letters and digits, never a word boundary inside. */
const generateChars = (length: number) =>
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.repeat(4).slice(0, length)

// Both OpenAI and Anthropic keys start with sk-; an Anthropic key goes on with ant-.
const SK_PREFIX = 'sk-'
const ANTHROPIC_PREFIX = `${SK_PREFIX}ant-`

/** The rule names R03 reports for one line, in a source file or a test file. */
const getReportedRuleNames = (line: string, filename = 'src/client.ts') =>
  getSecretFindings(line, filename).map((finding) => finding.message.split(': ').at(-1))

const KEYS: [string, string, string][] = [
  ['OPENAI_API_KEY', 'a project key', `${SK_PREFIX}proj-${generateChars(40)}`],
  [
    'OPENAI_API_KEY',
    'a long project key with _ and -',
    `${SK_PREFIX}proj-${generateChars(80)}_x-y`,
  ],
  ['OPENAI_API_KEY', 'a service-account key', `${SK_PREFIX}svcacct-${generateChars(48)}`],
  ['OPENAI_API_KEY', 'an admin key', `${SK_PREFIX}admin-${generateChars(48)}`],
  ['OPENAI_API_KEY', 'a legacy key of 48', `${SK_PREFIX}${generateChars(48)}`],
  ['ANTHROPIC_API_KEY', 'an API key', `${ANTHROPIC_PREFIX}api03-${generateChars(80)}`],
  ['ANTHROPIC_API_KEY', 'an admin key', `${ANTHROPIC_PREFIX}admin01-${generateChars(95)}`],
  ['GOOGLE_API_KEY', 'a key of 35 after AIza', `AIza${generateChars(35)}`],
  ['GITLAB_TOKEN', 'a token of 20', `glpat-${generateChars(20)}`],
  ['GITLAB_TOKEN', 'a longer token', `glpat-${generateChars(40)}`],
  ['NPM_TOKEN', 'a token of 36', `npm_${generateChars(36)}`],
  ['SENDGRID_API_KEY', 'a key of 22 and 43', `SG.${generateChars(22)}.${generateChars(43)}`],
]

const LOOK_ALIKES: [string, string][] = [
  ['skeleton classes', 'sk-button sk-card sk-avatar'],
  ['an OpenAI project key one short', `${SK_PREFIX}proj-${generateChars(39)}`],
  ['a legacy OpenAI key one short', `${SK_PREFIX}${generateChars(47)}`],
  ['a legacy OpenAI key one long', `${SK_PREFIX}${generateChars(49)}`],
  ['the Anthropic prefix alone', `${ANTHROPIC_PREFIX}api03-`],
  ['an Anthropic key one short', `${ANTHROPIC_PREFIX}api03-${generateChars(79)}`],
  ['a cut-off Google key hint', 'AIzaSy…'],
  ['a Google key one short', `AIza${generateChars(34)}`],
  ['a Google key one long', `AIza${generateChars(36)}`],
  ['the GitLab prefix alone', 'glpat-'],
  ['a GitLab token one short', `glpat-${generateChars(19)}`],
  ['an npm config variable', 'npm_config_registry'],
  ['an npm token one short', `npm_${generateChars(35)}`],
  ['an npm token one long', `npm_${generateChars(37)}`],
  ['a place name', 'SG.Central'],
  ['a SendGrid key with a short first part', `SG.${generateChars(21)}.${generateChars(43)}`],
  ['a SendGrid key one long', `SG.${generateChars(22)}.${generateChars(44)}`],
]

describe('R03 - new token formats (S8-C12)', () => {
  it.each(KEYS)('reports %s for %s', (name, _, key) => {
    const findings = getSecretFindings(`const key = '${key}'`)

    expect(getReportedRuleNames(`const key = '${key}'`)).toEqual([name])
    expect(findings[0]).toMatchObject({ ruleId: 'R03', severity: 'critical', line: 1 })
  })

  // A format is reported whatever the name or the file (S8-C12: test files are no different).
  it.each(KEYS)('reports %s for %s under any name, in a test file too', (name, _, key) => {
    expect(getReportedRuleNames(`const value = { label: '${key}' }`)).toEqual([name])
    expect(getReportedRuleNames(`const fake = '${key}'`, 'src/__tests__/client.test.ts')).toEqual([
      name,
    ])
  })

  it.each(LOOK_ALIKES)(`doesn't report %s: %s`, (_, value) => {
    expect(getSecretFindings(`const value = '${value}'`)).toEqual([])
  })

  it('reports an Anthropic key as Anthropic, never as OpenAI', () => {
    expect(
      getReportedRuleNames(`const key = '${ANTHROPIC_PREFIX}api03-${generateChars(80)}'`),
    ).toEqual(['ANTHROPIC_API_KEY'])
  })

  // R03 skips comments; "Ask Claude" scans them, so a key in a comment still isn't sent.
  it.each(KEYS)(`leaves %s (%s) in a comment to "Ask Claude"`, (_, __, key) => {
    const comment = `// old key: ${key}`
    const hunks = { added: [comment], removed: [], context: [] }

    expect(getSecretFindings(comment)).toEqual([])
    expect(hasAnySecret(hunks, 'src/client.ts')).toBe(true)
  })
})

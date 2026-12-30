/**
 * R03 - token formats only (S8-C12; the user, 2026-12-29; DESIGN-DECISIONS "R03 findings come
 * from token formats only"). The secret-sounding-name checks gave most of R03's false alarms, so
 * they no longer give a finding, in any file. "Ask Claude" keeps them: hasAnySecret still holds
 * such a line back, so nothing more reaches Claude.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { getSecretsReport, hasAnySecret } from '@/lib/diff/secret'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import {
  file,
  getSecretFindings,
  getSecretsOutsideComments,
  FAKE as MOCK_SECRETS,
} from './fixtures/rules'

const { awsSecret, ghp } = MOCK_SECRETS

const FILES = ['src/config.ts', 'src/__tests__/client.test.ts', 'src/fixtures/keys.ts']

// One line for each kind of name check, with a value that is no known token format.
const NAME_ONLY: [string, string][] = [
  ['a named rule', `const github_token = "abcd1234efgh";`],
  ['a named rule in camelCase', `const stripeSecretKey = "abcd1234efgh";`],
  ['the *_secret catch-all', `client_secret = "abcd1234"`],
  ['the password keyword', `password: 'pr0d-Db-Winter2026!'`],
  ['the API key keyword', `const apiKey = "a1b2c3d4e5f6";`],
  ['the SSH keyword', `const ssh_private_key = "abcd1234efgh5678";`],
  ['a 40-character AWS secret value', `AWS_SECRET_ACCESS_KEY = "${awsSecret}"`],
]

const added = (line: string) => ({ added: [line], removed: [], context: [] })

describe('R03 - no finding from a name check (S8-C12)', () => {
  describe.each(FILES)('in %s', (filename) => {
    it.each(NAME_ONLY)('gives no R03 finding for %s: %s', (_, line) => {
      expect(getSecretFindings(line, filename)).toEqual([])
    })

    it.each(NAME_ONLY)(`still holds back %s from "Ask Claude"`, (_, line) => {
      expect(getSecretsOutsideComments(line, filename)).toHaveLength(1)
      expect(hasAnySecret(added(line), filename)).toBe(true)
    })
  })

  // The brief's example, through the whole analysis.
  it(`gives a PR whose only secret is password: 'pr0d-Db-Winter2026!' no finding at all`, () => {
    const patch = `@@ -0,0 +1 @@\n+const db = { password: 'pr0d-Db-Winter2026!' }`
    const { aggregate } = analyzeDiff([file({ filename: 'src/db.ts', patch })])

    expect(aggregate.findings).toEqual([])
    expect(hasAnySecret(added(`password: 'pr0d-Db-Winter2026!'`), 'src/db.ts')).toBe(true)
  })

  it('leaves the name-check fields of the report empty', () => {
    const header = `@@ -0,0 +1,${NAME_ONLY.length} @@`
    const addedLines = NAME_ONLY.map(([, line]) => `+${line}`)
    const hunks = parsePatch([header, ...addedLines].join('\n'))

    expect(getSecretsReport({ hunks, filename: 'src/config.ts' })).toEqual({
      filename: 'src/config.ts',
      secret: null,
      apiKey: null,
      password: null,
      ssh: null,
    })
  })

  it('still reports a token under a secret-sounding name', () => {
    expect(getSecretFindings(`const github_token = "${ghp}";`)).toHaveLength(1)
  })
})

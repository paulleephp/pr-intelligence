/**
 * No code rule (R02, R06, R07, R09, R10, R11–R17) runs on test or fixture files (S7.2-T24,
 * the user, 2026-12-25): their code doesn't run in production, and their strings quote the code
 * the rules look for. The same lines in src/ still fire.
 */
import { describe, expect, it } from 'vitest'
import { codeRuleIds, FIXTURE_PATHS } from './fixtures/rules'

const TEST_PATHS = [
  'src/__tests__/a.test.ts',
  'src/a.spec.tsx',
  'test/helpers.ts',
  'e2e/login.ts',
  ...FIXTURE_PATHS.filter((path) => path.endsWith('.ts')),
]

const LINES: [string, string][] = [
  ['R10', '+eval(x);'],
  ['R06', "+const h = crypto.createHash('md5');"],
  ['R07', '+const hash = await bcrypt.hash(pw, 4);'],
  ['R09', '+window.location.href = next;'],
  ['R02', '+@Public()'],
  ['R02', '-@UseGuards(AuthGuard)'],
  ['R11', "+const url = '/a?client_id=x&state=one';"],
  ['R12', "+db.query('DELETE FROM t WHERE id = ' + id);"],
  ['R13', '+opts.rejectUnauthorized = false;'],
  ['R14', '+const claims = jwt.decode(token);'],
  ['R15', '+const token = Math.random().toString(36);'],
  ['R16', "+if (!user.hasPermission('admin')) return deny();\n+} catch (e) { return true }"],
  ['R17', '+app.use(cors({ origin: true, credentials: true }));'],
]

describe('code rules in test paths', () => {
  it.each(TEST_PATHS)('give nothing in %s', (filename) => {
    for (const [, patch] of LINES) expect(codeRuleIds(patch, filename)).toEqual([])
  })

  it.each(LINES)('%s still fires in src/: %s', (ruleId, patch) => {
    expect(codeRuleIds(patch, 'src/a.ts')).toContain(ruleId)
  })
})

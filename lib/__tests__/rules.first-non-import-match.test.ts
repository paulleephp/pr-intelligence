/**
 * R06, R07 and R10 report the line that uses a module, not its import (firstNonImportMatch in
 * lib/diff/util/first-non-import-match.ts; the user, 2026-12-24). A file whose only matches are imports keeps
 * its finding, at the first import. R09 goes through the same code and is unchanged.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { patchLines } from './fixtures/diff'
import { file, getCodeReportForPatch } from './fixtures/rules'

/** The added lines as one patch, numbered from line 1. */
const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')

describe('R06, R07 and R10 report the first use', () => {
  it.each([
    [
      'R07',
      'passwordHashingPatterns',
      [
        `import bcrypt from "bcrypt";`,
        'const x = 1;',
        'const hash = await bcrypt.hash(password, 4);',
      ],
    ],
    [
      'R06',
      'cryptoAlgoPatterns',
      [`import md5 from "md5";`, 'const x = 1;', 'const digest = md5(password);'],
    ],
    [
      'R10',
      'dangerousCodeCalls',
      [`import { exec } from "child_process";`, 'const x = 1;', `exec("rm -rf " + userInput);`],
    ],
  ] as const)('%s points at line 3, the use', (ruleId, key, lines) => {
    const finding = getCodeReportForPatch(added(...lines))[key]

    expect(finding).toMatchObject({ ruleId, line: 3, evidence: lines[2] })
  })

  it(`quotes the used line's match in the message`, () => {
    const lines = [`import { exec } from "child_process";`, 'exec(cmd);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls?.message).toBe(
      `Dangerous code execution or DOM sink introduced in src/a.ts: "exec("`,
    )
  })

  it('skips a require declaration (R10)', () => {
    const lines = [`const { execSync } = require("child_process");`, 'execSync(cmd);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls).toMatchObject({
      line: 2,
      evidence: lines[1],
    })
  })

  it('skips a re-export (R06)', () => {
    const lines = [`export { default as md5 } from "md5";`, 'return md5(x)']

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns).toMatchObject({
      line: 2,
      evidence: lines[1],
    })
  })

  it('counts a require and a call on one line as a use', () => {
    const lines = ['const x = 1;', `require("child_process").exec(cmd);`]

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls?.line).toBe(2)
  })
})

describe('imports over several lines', () => {
  it('skips the names inside the braces for the use on line 4', () => {
    const lines = ['import {', '  md5,', `} from "md5";`, 'const d = md5(pw);']

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns?.line).toBe(4)
  })

  it('skips a destructuring require over several lines for the use on line 4 (R10)', () => {
    const lines = ['const {', '  exec,', `} = require("child_process");`, 'exec(cmd + input);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls).toMatchObject({
      line: 4,
      evidence: lines[3],
    })
  })

  it('skips a require of a property for the call on line 2 (R10)', () => {
    const lines = [`const run = require("child_process").execSync;`, 'execSync(cmd);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls?.line).toBe(2)
  })

  it('keeps the finding, on the name in the braces, when nothing else matches', () => {
    const lines = ['import {', '  type Options,', '  default as md5,', `} from "md5";`]

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns?.line).toBe(3)
  })

  it('also passes over a lone `name,` line outside an import, like an array item', () => {
    const lines = ['const hashers = [', '  md5,', '];', 'md5(pw);']

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns?.line).toBe(4)
  })
})

describe('a file whose only matches are imports keeps its finding', () => {
  it('R10: a child_process require, its call unmatched, stays on line 1', () => {
    const lines = [`const cp = require("child_process");`, 'cp.exec(cmd);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls).toMatchObject({
      ruleId: 'R10',
      line: 1,
      evidence: lines[0],
      message: `Dangerous code execution or DOM sink introduced in src/a.ts: "child_process"`,
    })
  })

  it('R07: an import alone is line 1', () => {
    expect(
      getCodeReportForPatch(added(`import bcrypt from "bcryptjs";`)).passwordHashingPatterns,
    ).toMatchObject({
      ruleId: 'R07',
      line: 1,
    })
  })

  it('takes the first of several imports', () => {
    const lines = ['const x = 1;', `import md5 from "md5";`, `export * from "md5";`]

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns?.line).toBe(2)
  })
})

describe('R09 is unchanged', () => {
  it('reports its first match', () => {
    const lines = ['const x = 1;', 'window.location.href = next;', 'location.assign(url);']

    expect(getCodeReportForPatch(added(...lines)).unsafeNavigation).toMatchObject({
      ruleId: 'R09',
      line: 2,
    })
  })
})

describe('through analyzeDiff', () => {
  it(`gives the use's line in the new file and in the id`, () => {
    const patch = patchLines(
      '@@ -10,2 +10,4 @@',
      ' a',
      `+import bcrypt from "bcrypt";`,
      '-b',
      '+const c = 1;',
      '+const hash = await bcrypt.hash(pw, 4);',
      ' d',
    )
    const [finding] = analyzeDiff([file({ filename: 'src/a.ts', patch })]).aggregate.findings

    expect(finding).toMatchObject({ ruleId: 'R07', line: 13, id: 'R07:src/a.ts:13' })
  })
})

/**
 * R06, R07 and R10 ignore type-only imports (TYPE_ONLY_IMPORT, firstNonImportMatch; the user, 2026-12-24):
 * they never run, so they aren't even a file's fallback finding. A value named `type` still counts.
 */
import { describe, expect, it } from 'vitest'
import { getCodeReport } from '@/lib/diff/code'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { patchLines } from './fixtures/diff'
import { codeRuleIds, getCodeReportForPatch } from './fixtures/rules'

/** The added lines as one patch, numbered from line 1. */
const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')

const TYPE_BLOCK = ['import type {', '  ChildProcess,', `} from "child_process";`]

describe('type-only imports', () => {
  it.each([
    ['a type import', [`import type { ChildProcess } from 'child_process'`]],
    ['a type import over several lines', TYPE_BLOCK],
    ['a type re-export', [`export type { ChildProcess } from "child_process";`]],
    ['a type namespace import', [`import type * as cp from "child_process";`]],
  ])('give no R10 for %s alone', (_, lines) => {
    expect(codeRuleIds(added(...lines))).not.toContain('R10')
  })

  it.each([
    ['R07', `import type { Options } from "bcrypt";`],
    ['R06', `import type { Md5 } from "md5";`],
  ])('give no %s for a type import alone', (ruleId, line) => {
    expect(codeRuleIds(added(line))).not.toContain(ruleId)
  })

  it('leave a value import after them as the fallback, on line 2', () => {
    const lines = [
      `import type { ChildProcess } from 'child_process'`,
      `import { exec } from "child_process";`,
    ]

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls).toMatchObject({
      ruleId: 'R10',
      line: 2,
    })
  })

  it('leave a use after them, on line 2', () => {
    const lines = [`import type { ChildProcess } from 'child_process'`, 'exec(cmd);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls).toMatchObject({
      line: 2,
      evidence: 'exec(cmd);',
    })
  })

  it('skip the whole block over several lines for the use on line 5', () => {
    const lines = [...TYPE_BLOCK, 'const x = 1;', 'execSync(cmd);']

    expect(getCodeReportForPatch(added(...lines)).dangerousCodeCalls).toMatchObject({
      line: 5,
      evidence: 'execSync(cmd);',
    })
  })

  it('still flag a value named type, on line 1', () => {
    expect(
      getCodeReportForPatch(added(`import type from "child_process";`)).dangerousCodeCalls?.line,
    ).toBe(1)
  })

  it('still flag an import with an inline type beside a value, on line 1', () => {
    const line = `import { type ChildProcess, exec } from "child_process";`

    expect(getCodeReportForPatch(added(line)).dangerousCodeCalls?.line).toBe(1)
  })

  it('still scan a type alias: its lines are no type import (R06 on line 2)', () => {
    const lines = [
      'export type Opts = {',
      `  algo: { name: 'md5' }`,
      '  rounds: number',
      '}',
      `export type Algo = 'md5' | 'sha1'`,
    ]

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns).toMatchObject({
      ruleId: 'R06',
      line: 2,
    })
  })

  it('stop skipping where the added lines stop, when only `import type {` changed', () => {
    const patch = patchLines(
      '@@ -1,4 +1,4 @@',
      '-import {',
      '+import type {',
      '   ChildProcess,',
      ` } from "child_process";`,
      ' const a = 1;',
      '@@ -40,1 +40,2 @@',
      ' const b = 2;',
      '+exec(userInput);',
    )
    const finding = getCodeReport({
      hunks: parsePatch(patch),
      filename: 'src/a.ts',
    }).dangerousCodeCalls

    expect(finding).toMatchObject({ ruleId: 'R10', line: 41, evidence: 'exec(userInput);' })
  })
})

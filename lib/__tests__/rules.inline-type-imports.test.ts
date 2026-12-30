/**
 * Inline `type` imports (the user, 2026-12-25): an import whose every name has `type` is
 * type-only, so R10 ignores it, even over several lines (OPEN_BRACES_IMPORT joins them). One
 * value name, or a default name, makes it a value import, the fallback.
 */
import { describe, expect, it } from 'vitest'
import { getCodeReport } from '@/lib/diff/code'
import { parsePatch } from '@/lib/diff/util/parse-patch'
import { patchLines } from './fixtures/diff'
import { getCodeReportForPatch } from './fixtures/rules'

/** The added lines as one patch, numbered from line 1. */
const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const r016 = (...lines: string[]) => getCodeReportForPatch(added(...lines)).dangerousCodeCalls

const TYPE_BLOCK = [
  'import {',
  '  type ChildProcess,',
  '  type SpawnOptions,',
  `} from "child_process";`,
]

describe('inline type imports', () => {
  it.each([
    ['one inline type', [`import { type ChildProcess } from 'child_process'`]],
    ['inline types, one renamed', [`import { type A, type B as C } from "child_process";`]],
    ['inline types over several lines', TYPE_BLOCK],
    ['an inline type re-export', [`export { type ChildProcess } from "child_process";`]],
    [
      'an inline type re-export over several lines',
      ['export {', '  type ChildProcess,', `} from "child_process";`],
    ],
  ])('give no R10 for %s', (_, lines) => {
    expect(r016(...lines)).toBeNull()
  })

  it.each([
    ['a value beside a type', [`import { type ChildProcess, exec } from 'child_process'`], 1],
    ['a default name beside a type', [`import cp, { type ChildProcess } from "child_process";`], 1],
    [
      'a value beside a type over several lines',
      ['import {', '  type ChildProcess,', '  exec,', `} from "child_process";`],
      4,
    ],
    [
      'a value re-export beside a type',
      [`export { type ChildProcess, exec } from "child_process";`],
      1,
    ],
    ['a value re-export over several lines', ['export {', '  exec,', `} from "child_process";`], 3],
    ['a value named type', [`import { type } from "child_process";`], 1],
  ])('flag %s as the fallback, on line %i', (_, lines, line) => {
    expect(r016(...lines)).toMatchObject({ ruleId: 'R10', line })
  })

  it('skip the whole inline block for the use after it, on line 5', () => {
    expect(r016(...TYPE_BLOCK, 'execSync(cmd);')).toMatchObject({
      line: 5,
      evidence: 'execSync(cmd);',
    })
  })

  it('test the first line alone when the block has a gap', () => {
    const patch = patchLines(
      '@@ -1,4 +1,4 @@',
      `-import { type ChildProcess } from "child_process";`,
      '+import {',
      '+  type ChildProcess,',
      '   type SpawnOptions,',
      `+} from "child_process";`,
    )
    const finding = getCodeReport({ hunks: parsePatch(patch), filename: 'src/a.ts' })

    expect(finding.dangerousCodeCalls).toMatchObject({ line: 4 })
  })

  it('still scan an exported object, whose `{` opens like an import (R06 on line 2)', () => {
    const lines = ['export const opts = {', `  algo: 'md5',`, '}']

    expect(getCodeReportForPatch(added(...lines)).cryptoAlgoPatterns).toMatchObject({
      ruleId: 'R06',
      line: 2,
    })
  })

  it('skip only the first line of `import type {` when its `}` is unchanged', () => {
    const patch = patchLines(
      '@@ -1,3 +1,3 @@',
      '-import {',
      '-  OldName,',
      '+import type {',
      '+  ChildProcess,',
      ` } from "child_process";`,
      '@@ -40,1 +40,2 @@',
      ' const b = 2;',
      '+exec(userInput);',
    )
    const finding = getCodeReport({ hunks: parsePatch(patch), filename: 'src/a.ts' })

    expect(finding.dangerousCodeCalls).toMatchObject({ line: 41 })
  })
})
